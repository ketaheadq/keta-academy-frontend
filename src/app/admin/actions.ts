"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminType, COMPONENT_DEFS } from "@/server/admin/catalog";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/server/admin/session";
import { contentType, create, type Doc, idOf, remove, update } from "@/server/content/repo";
import type { FieldDef } from "@/server/content/types";
import { db } from "@/server/db";
import { hashPassword } from "@/server/members";
import { forgetPdf } from "@/server/printable-pdf/cache";

export async function signIn(_state: { error: string } | null, form: FormData) {
	const password = String(form.get("password") ?? "");
	if (!passwordMatches(password)) {
		// A little delay makes guessing slower.
		await new Promise((resolve) => setTimeout(resolve, 600));
		return { error: "Şifre yanlış." };
	}
	await startSession();
	const next = String(form.get("next") ?? "");
	redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function signOut() {
	await endSession();
	redirect("/admin/giris");
}

/** Component items need a stable numeric id (quiz answers are keyed by question and option id). */
function withIds(value: unknown, fields: readonly FieldDef[]): unknown {
	if (Array.isArray(value)) return value.map((v) => withIds(v, fields));
	if (!value || typeof value !== "object") return value;
	const item = { ...(value as Doc) };
	if (typeof item.id !== "number") item.id = Math.floor(Math.random() * 2_000_000_000) + 1;
	for (const field of fields) {
		if (field.type === "component" && field.component) {
			item[field.name] = withIds(item[field.name], COMPONENT_DEFS[field.component]?.fields ?? []);
		}
	}
	return item;
}

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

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

	const data: Doc = {};
	for (const field of type.fields) {
		if (!(field.name in values)) continue;
		let value = values[field.name];
		if (field.type === "relation") {
			if (field.storage === "inverse") continue;
			if (field.storage === "column") value = value ? Number(value) : null;
			else value = ((value ?? []) as string[]).map(Number);
		} else if (field.type === "password") {
			if (!value) continue;
			if (String(value).length < 6) return { ok: false, error: "Şifre en az 6 karakter olmalı" };
			value = await hashPassword(String(value));
		} else if (field.type === "component" && field.component) {
			value = withIds(value, COMPONENT_DEFS[field.component]?.fields ?? []);
		} else if (["integer", "biginteger", "decimal", "float"].includes(field.type)) {
			value = value === "" || value == null ? null : Number(value);
		} else if ((field.type === "datetime" || field.type === "date") && value === "") {
			value = null;
		}
		if (field.required && (value == null || value === "") && field.type !== "boolean") {
			return { ok: false, error: `"${field.name}" alanı zorunlu` };
		}
		data[field.name] = value;
	}

	if (type.draftAndPublish && published !== null) {
		if (!published) data.publishedAt = null;
		else if (id) {
			const sql = db();
			const [row] =
				await sql`select published_at from ${sql(contentType(type.uid).table)} where id = ${id}`;
			data.publishedAt = row?.published_at ?? new Date();
		} else data.publishedAt = new Date();
	}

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
