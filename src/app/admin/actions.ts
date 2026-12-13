"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AiEntry } from "@/lib/ai-visibility";
import { saveAiEntry } from "@/server/admin/ai-visibility";
import { type AdminType, adminType, COMPONENT_DEFS, fieldLabel } from "@/server/admin/catalog";
import { loadForEdit } from "@/server/admin/data";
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

/**
 * The first way a document breaks its model's rules, or null. Ranges and choices are always
 * checked. With `complete` (the document is or goes live) nothing may be missing either: a
 * required field inside a component, or a list shorter than its minimum, such as an exam with
 * no questions. A draft may still be unfinished.
 */
function firstProblem(
	fields: readonly FieldDef[],
	values: Doc,
	complete: boolean,
	where = "",
): string | null {
	for (const field of fields) {
		const value = values[field.name];
		const label = `${where}"${fieldLabel(field.name)}"`;
		if (field.type === "component" && field.component) {
			const problem = componentProblem(field, value, complete, where);
			if (problem) return problem;
			continue;
		}
		if (value == null || value === "") {
			const needed = field.required && !["boolean", "password", "relation"].includes(field.type);
			if (complete && needed) return `${label} zorunlu`;
			continue;
		}
		if (field.type === "enumeration" && field.enum && !field.enum.includes(String(value)))
			return `${label}: geçersiz seçenek`;
		if (NUMERIC.has(field.type)) {
			if (field.min != null && Number(value) < field.min)
				return `${label} en az ${field.min} olmalı`;
			if (field.max != null && Number(value) > field.max)
				return `${label} en çok ${field.max} olabilir`;
		}
	}
	return null;
}

/** The rules of one component field: how many items it may hold, then each item's own fields. */
function componentProblem(
	field: FieldDef,
	value: Doc[string],
	complete: boolean,
	where: string,
): string | null {
	const name = fieldLabel(field.name);
	let items: Doc[] = [];
	if (Array.isArray(value)) items = value;
	else if (value) items = [value];
	if (field.repeatable) {
		if (complete && field.min != null && items.length < field.min)
			return `${where}"${name}": en az ${field.min} öğe gerekli`;
		if (field.max != null && items.length > field.max)
			return `${where}"${name}": en çok ${field.max} öğe olabilir`;
	}
	const inner = COMPONENT_DEFS[field.component as string]?.fields ?? [];
	for (const [index, item] of items.entries()) {
		const place = field.repeatable ? `${where}${name} ${index + 1}: ` : `${where}${name}: `;
		const problem = firstProblem(inner, item, complete, place);
		if (problem) return problem;
	}
	return null;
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

	// The form sends only what changed, so the rules are checked on the stored document with
	// the changes laid over it.
	const stored = id ? ((await loadForEdit(type, id))?.values ?? {}) : {};
	const live = !type.draftAndPublish || published === true;
	const problem = firstProblem(type.fields, { ...stored, ...values }, live);
	if (problem) {
		const hint = type.draftAndPublish && live ? " (taslak olarak kaydedilebilir)" : "";
		return { ok: false, error: `${problem}${hint}` };
	}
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
	// Only between these three: a list opened earlier must not pull back a request that has
	// since moved on (a meeting, a sale) or that must not be called.
	const sql = db();
	const [row] = await sql`select durum from rapor_talepleri where id = ${id}`;
	if (row && QUICK_STATUSES.has(row.durum))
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
