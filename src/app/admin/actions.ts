"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AiEntry } from "@/lib/ai-visibility";
import { saveAiEntry } from "@/server/admin/ai-visibility";
import { type AdminType, adminType, COMPONENT_DEFS } from "@/server/admin/catalog";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/server/admin/session";
import { withComponentIds } from "@/server/content/components";
import { contentType, create, type Doc, idOf, remove, update } from "@/server/content/repo";
import type { FieldDef } from "@/server/content/types";
import { db } from "@/server/db";
import { hashPassword } from "@/server/members";
import { forgetPdf } from "@/server/printable-pdf/cache";

/** A form field as text; a file or a missing field counts as empty. */
function formText(form: FormData, name: string) {
	const value = form.get(name);
	return typeof value === "string" ? value : "";
}

export async function signIn(_state: { error: string } | null, form: FormData) {
	const password = formText(form, "password");
	if (!passwordMatches(password)) {
		// A little delay makes guessing slower.
		await new Promise((resolve) => setTimeout(resolve, 600));
		return { error: "Şifre yanlış." };
	}
	await startSession();
	const next = formText(form, "next");
	redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function signOut() {
	await endSession();
	redirect("/admin/giris");
}

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

const NUMERIC = new Set(["integer", "biginteger", "decimal", "float"]);

type Prepared = { skip: true } | { error: string } | { value: Doc[string] };

/** One form value as the content layer stores it; `skip` leaves the stored value as it is. */
async function prepareValue(field: FieldDef, raw: Doc[string]): Promise<Prepared> {
	if (field.type === "relation") {
		if (field.storage === "inverse") return { skip: true };
		if (field.storage === "column") return { value: raw ? Number(raw) : null };
		return { value: ((raw ?? []) as string[]).map(Number) };
	}
	if (field.type === "password") {
		if (!raw) return { skip: true };
		if (String(raw).length < 6) return { error: "Şifre en az 6 karakter olmalı" };
		return { value: await hashPassword(String(raw)) };
	}
	if (field.type === "component" && field.component)
		return { value: withComponentIds(raw, COMPONENT_DEFS[field.component]?.fields ?? []) };
	if (NUMERIC.has(field.type)) return { value: raw === "" || raw == null ? null : Number(raw) };
	if ((field.type === "datetime" || field.type === "date") && raw === "") return { value: null };
	return { value: raw };
}

/** The form's values as a document, or the first problem in the order of the type's fields. */
async function documentFrom(
	type: AdminType,
	values: Doc,
): Promise<{ data: Doc } | { error: string }> {
	const fields = type.fields.filter((field) => field.name in values);
	const prepared = await Promise.all(
		fields.map((field) => prepareValue(field, values[field.name])),
	);
	const data: Doc = {};
	for (const [index, field] of fields.entries()) {
		const result = prepared[index];
		if ("skip" in result) continue;
		if ("error" in result) return { error: result.error };
		const missing = result.value == null || result.value === "";
		if (field.required && missing && field.type !== "boolean")
			return { error: `"${field.name}" alanı zorunlu` };
		data[field.name] = result.value;
	}
	return { data };
}

/** A published document keeps its first publication date; a newly published one gets now. */
async function publicationDate(type: AdminType, id: number | null): Promise<Date> {
	if (!id) return new Date();
	const sql = db();
	const [row] =
		await sql`select published_at from ${sql(contentType(type.uid).table)} where id = ${id}`;
	return row?.published_at ?? new Date();
}

/** Creates or updates a document from the admin form's values (JSON). */
export async function saveDocument(
	key: string,
	id: number | null,
	payload: string,
	published: boolean | null,
): Promise<SaveResult> {
	await requireAdmin();
	const type = adminType(key);
	if (!type) return { ok: false, error: "Bilinmeyen içerik türü" };
	let values: Doc;
	try {
		values = JSON.parse(payload);
	} catch {
		return { ok: false, error: "Form verisi okunamadı" };
	}

	const document = await documentFrom(type, values);
	if ("error" in document) return { ok: false, error: document.error };
	const { data } = document;
	if (type.draftAndPublish && published !== null)
		data.publishedAt = published ? await publicationDate(type, id) : null;

	try {
		let savedId = id;
		if (id) await update(type.uid, id, data);
		else savedId = (await create(type.uid, data)).id;
		await afterChange(type.key, savedId as number);
		return { ok: true, id: savedId as number };
	} catch (error) {
		const message = (error as Error).message;
		if (/unique/i.test(message))
			return { ok: false, error: "Bu değer başka bir kayıtta kullanılıyor (benzersiz olmalı)." };
		return { ok: false, error: message };
	}
}

const QUICK_STATUSES = new Set(["Aranacak", "Arandi", "Test"]);

/** The tick on a report request: called, a test entry, or back to waiting. */
export async function setReportRequestStatus(id: number, durum: string) {
	await requireAdmin();
	if (!Number.isInteger(id) || !QUICK_STATUSES.has(durum)) return;
	await update("api::rapor-talebi.rapor-talebi", id, { durum });
	revalidatePath("/admin", "layout");
}

/** One cell of the AI visibility log (Marketing): the result and the source that came first. */
export async function saveAiVisibility(entry: AiEntry) {
	await requireAdmin();
	await saveAiEntry({
		ay: String(entry.ay),
		arac: String(entry.arac),
		soru: Number(entry.soru),
		sonuc: entry.sonuc ?? null,
		ilkKaynak: entry.ilkKaynak == null ? null : String(entry.ilkKaynak),
	});
	revalidatePath("/admin/pazarlama/ai-gorunurluk");
}

export async function deleteDocument(key: string, id: number) {
	await requireAdmin();
	const type = adminType(key);
	if (!type) return;
	await afterChange(type.key, id);
	await remove(type.uid, id);
	revalidatePath("/", "layout");
	redirect(`/admin/${key}`);
}

/** The site shows the change right away; stored PDFs of a changed quiz or exam are rebuilt. */
async function afterChange(key: string, id: number) {
	if (key === "quiz" || key === "deneme") {
		const sql = db();
		const [row] =
			await sql`select document_id from ${sql(key === "quiz" ? "quizzes" : "denemeler")} where id = ${id}`;
		if (row) await forgetPdf(key, row.document_id);
	}
	revalidatePath("/", "layout");
}

export async function documentIdToId(key: string, documentId: string) {
	await requireAdmin();
	const type = adminType(key);
	return type ? idOf(type.uid, documentId) : null;
}

export async function removeFile(id: number) {
	await requireAdmin();
	const { deleteFile } = await import("@/server/admin/files");
	const result = await deleteFile(id);
	if (result.ok) revalidatePath("/admin/dosyalar");
	return result;
}
