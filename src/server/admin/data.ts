import "server-only";
import { cache } from "react";
import { contentType, type Doc, findOne } from "@/server/content/repo";
import type { FieldDef } from "@/server/content/types";
import { db } from "@/server/db";
import { type AdminType, adminTypeByUid, COMPONENT_DEFS } from "./catalog";

export type Option = { value: string; label: string };

const PAGE_SIZE = 50;

/** What waits for the teacher: report requests to call and unread contact messages. */
export const pendingCounts = cache(async () => {
	const sql = db();
	const [row] = await sql`select
		(select count(*)::int from rapor_talepleri where durum = 'Aranacak') as aranacak,
		(select count(*)::int from iletisim_mesajlari where durum = 'Yeni') as yeni_mesaj`;
	return { aranacak: row.aranacak as number, yeniMesaj: row.yeni_mesaj as number };
});

/** A document's display title. */
export function titleOf(type: AdminType, row: Record<string, unknown>) {
	const field = type.titleField ? type.fields.find((f) => f.name === type.titleField) : null;
	const value = field ? row[field.column ?? field.name] : null;
	return value ? String(value) : `#${row.id}`;
}

/** Types whose rows have no title of their own get one from their relations. */
async function derivedTitles(type: AdminType, ids: number[]): Promise<Map<number, string>> {
	if (!ids.length) return new Map();
	const sql = db();
	if (type.key === "course-lesson") {
		const rows =
			await sql`select cl.id, c.title as course, l.title as lesson, cl."order" from course_lessons cl
			left join courses c on c.id = cl.course_id left join lessons l on l.id = cl.lesson_id where cl.id in ${sql(ids)}`;
		return new Map(
			rows.map((r) => [
				r.id as number,
				`${r.course ?? "?"} › ${r.lesson ?? "?"} (sıra ${r.order})`,
			]),
		);
	}
	if (
		type.key === "lesson-progress" ||
		type.key === "quiz-progress" ||
		type.key === "user-course-progress"
	) {
		const table =
			type.key === "lesson-progress"
				? "lesson_progresses"
				: type.key === "quiz-progress"
					? "quiz_progresses"
					: "user_course_progresses";
		const rows =
			await sql`select p.id, u.email from ${sql(table)} p left join users u on u.id = p.learner_id where p.id in ${sql(ids)}`;
		return new Map(rows.map((r) => [r.id as number, `${r.email ?? "?"} #${r.id}`]));
	}
	return new Map();
}

type ListOptions = {
	q?: string;
	page?: number;
	/** Only documents with this `durum` (types that have one). */
	status?: string;
	/** Documents with this `durum` come first (what still waits for the teacher). */
	pendingFirst?: string;
};

/** One page of documents for the list view, newest first, optionally filtered by a search text. */
export async function listDocuments(
	type: AdminType,
	{ q, page = 1, status, pendingFirst }: ListOptions,
) {
	const sql = db();
	const t = contentType(type.uid);
	const searchable = t.fields
		.filter((f) => ["string", "text", "email", "uid"].includes(f.type) && !f.private)
		.map((f) => f.column as string)
		.slice(0, 6);
	const hasStatus = t.fields.some((f) => f.name === "durum");
	const matches = q?.trim()
		? sql`(${searchable.reduce(
				(acc, column, i) =>
					i === 0
						? sql`${sql(column)}::text ilike ${`%${q.trim()}%`}`
						: sql`${acc} or ${sql(column)}::text ilike ${`%${q.trim()}%`}`,
				sql`false`,
			)} or document_id = ${q.trim()})`
		: sql`true`;
	const search =
		hasStatus && status ? sql`where ${matches} and durum = ${status}` : sql`where ${matches}`;
	const order = hasStatus && pendingFirst ? sql`(durum = ${pendingFirst}) desc nulls last,` : sql``;
	const rows =
		await sql`select * from ${sql(t.table)} ${search} order by ${order} updated_at desc, id desc
		limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`;
	const [{ n }] = await sql`select count(*)::int as n from ${sql(t.table)} ${search}`;
	const derived = await derivedTitles(
		type,
		rows.map((r) => r.id as number),
	);
	return {
		total: n as number,
		pages: Math.max(1, Math.ceil((n as number) / PAGE_SIZE)),
		rows: rows.map((r) => ({
			id: r.id as number,
			documentId: r.document_id as string,
			title: derived.get(r.id as number) ?? titleOf(type, r),
			published: t.draftAndPublish ? r.published_at != null : null,
			status: hasStatus ? ((r.durum as string | null) ?? null) : undefined,
			detail:
				type.key === "rapor-talebi"
					? [
							r.deneme_baslik,
							r.net == null
								? null
								: `${Number(r.net).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} net`,
							r.telefon,
						]
							.filter(Boolean)
							.join(" · ")
					: undefined,
			updatedAt: new Date(r.updated_at).toISOString(),
		})),
	};
}

/** Choices for a relation field: every document of the target type (id or documentId as value). */
async function optionsFor(targetUid: string, by: "id" | "documentId"): Promise<Option[]> {
	const target = adminTypeByUid(targetUid);
	if (!target) return [];
	const sql = db();
	const t = contentType(targetUid);
	const rows = await sql`select * from ${sql(t.table)} order by id limit 3000`;
	const derived = await derivedTitles(
		target,
		rows.map((r) => r.id as number),
	);
	return rows.map((r) => ({
		value: String(by === "id" ? r.id : r.document_id),
		label: `${derived.get(r.id as number) ?? titleOf(target, r)}${t.draftAndPublish && r.published_at == null ? " (taslak)" : ""}`,
	}));
}

/** Relation choices needed by a type's form, including relations inside its components. */
export async function relationOptions(type: AdminType) {
	const options: Record<string, Option[]> = {};
	const seen = new Set<string>();
	const visit = async (fields: readonly FieldDef[], inComponent: boolean) => {
		for (const field of fields) {
			if (
				field.type === "relation" &&
				field.target &&
				(inComponent || field.storage !== "inverse")
			) {
				const key = `${inComponent ? "doc" : "id"}:${field.target}`;
				if (!seen.has(key)) {
					seen.add(key);
					options[key] = await optionsFor(field.target, inComponent ? "documentId" : "id");
				}
			}
			if (field.type === "component" && field.component) {
				await visit(COMPONENT_DEFS[field.component]?.fields ?? [], true);
			}
		}
	};
	await visit(type.fields, false);
	return options;
}

/** The document as form values: relations as ids, rich text and components as JSON. */
export async function loadForEdit(type: AdminType, id: number) {
	const doc = await findOne(type.uid, {
		where: { id },
		status: "any",
		includePrivate: true,
		populate: Object.fromEntries(
			type.fields.filter((f) => f.type === "relation").map((f) => [f.name, true]),
		),
	});
	if (!doc) return null;
	const values: Doc = {};
	const related: Record<string, { id: number; title: string; key: string }[]> = {};
	for (const field of type.fields) {
		const value = doc[field.name];
		if (field.type === "relation") {
			const target = adminTypeByUid(field.target as string);
			if (field.storage === "inverse") {
				const list = (Array.isArray(value) ? value : value ? [value] : []) as Doc[];
				related[field.name] = list.map((d) => ({
					id: d.id,
					title: target ? titleOf(target, mapToRow(target, d)) : `#${d.id}`,
					key: target?.key ?? "",
				}));
			} else if (field.storage === "column") values[field.name] = value ? String(value.id) : "";
			else values[field.name] = ((value ?? []) as Doc[]).map((d) => String(d.id));
			continue;
		}
		if (field.type === "password") {
			values[field.name] = "";
			continue;
		}
		values[field.name] = value ?? null;
	}
	for (const [name, list] of Object.entries(related)) {
		const field = type.fields.find((f) => f.name === name);
		const target = field?.target ? adminTypeByUid(field.target) : null;
		if (!target) continue;
		const derived = await derivedTitles(
			target,
			list.map((item) => item.id),
		);
		for (const item of list) item.title = derived.get(item.id) ?? item.title;
	}
	return {
		values,
		related,
		published: type.draftAndPublish ? Boolean(doc.publishedAt) : null,
		documentId: doc.documentId as string,
		createdAt: doc.createdAt as string,
		updatedAt: doc.updatedAt as string,
	};
}

/** A Strapi-shaped document back to column names (for titleOf). */
function mapToRow(type: AdminType, doc: Doc) {
	const row: Record<string, unknown> = { id: doc.id };
	for (const f of type.fields) if (f.type !== "relation") row[f.column ?? f.name] = doc[f.name];
	return row;
}
