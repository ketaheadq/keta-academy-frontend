import "server-only";
import { cache } from "react";
import { contentType, type Doc, findOne } from "@/server/content/repo";
import type { FieldDef } from "@/server/content/types";
import { containsPattern, db } from "@/server/db";
import { type AdminType, adminTypeByUid, COMPONENT_DEFS } from "./catalog";
import { requireAdmin } from "./session";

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
	if (typeof value === "string" && value) return value;
	if (typeof value === "number" && value) return String(value);
	return `#${row.id as number}`;
}

/** Progress rows have no title of their own: they are named after the member. */
const PROGRESS_TABLES: Record<string, string> = {
	"lesson-progress": "lesson_progresses",
	"quiz-progress": "quiz_progresses",
	"user-course-progress": "user_course_progresses",
};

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
	if (type.key === "ders-kaydi") {
		const rows = await sql`select k.id, k.ders_tarihi::text as tarih, k.belge_no, k.iptal,
			k.kod_kullanim is not null as kullanildi, o.name from ders_kayitlari k
			left join tutoring_profiles o on o.id = k.ogretmen_id where k.id in ${sql(ids)}`;
		return new Map(
			rows.map((r) => [
				r.id as number,
				[
					r.name ?? "?",
					r.tarih,
					r.belge_no,
					r.iptal && "iptal",
					r.kullanildi ? "kod kullanıldı" : "kod bekliyor",
				]
					.filter(Boolean)
					.join(" · "),
			]),
		);
	}
	const table = PROGRESS_TABLES[type.key];
	if (table) {
		const rows =
			await sql`select p.id, u.email from ${sql(table)} p left join users u on u.id = p.learner_id where p.id in ${sql(ids)}`;
		return new Map(rows.map((r) => [r.id as number, `${r.email ?? "?"} #${r.id}`]));
	}
	return new Map();
}

/** A report request's exam, net and phone number on one line. */
function requestDetail(row: Record<string, unknown>) {
	const net =
		row.net == null
			? null
			: `${Number(row.net).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} net`;
	return [row.deneme_baslik, net, row.telefon].filter(Boolean).join(" · ");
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
	await requireAdmin();
	const sql = db();
	const t = contentType(type.uid);
	const searchable = t.fields
		.filter((f) => ["string", "text", "email", "uid"].includes(f.type) && !f.private)
		.map((f) => f.column as string)
		.slice(0, 6);
	const hasStatus = t.fields.some((f) => f.name === "durum");
	const text = q?.trim();
	let matches = sql`true`;
	if (text) {
		const like = containsPattern(text);
		const inColumns = searchable.reduce(
			(acc, column) => sql`${acc} or ${sql(column)}::text ilike ${like}`,
			sql`false`,
		);
		// A phone number is found however it is typed: with or without 0 or +90, spaces or dashes.
		const digits = text.replace(/\D/g, "").replace(/^(90|0)/, "");
		const hasPhone = t.fields.some((f) => f.column === "telefon");
		const byPhone =
			hasPhone && digits.length >= 4
				? sql`or regexp_replace(telefon, '[^0-9]', '', 'g') like ${containsPattern(digits)}`
				: sql``;
		matches = sql`(${inColumns} or document_id = ${text} ${byPhone})`;
	}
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
			detail: type.key === "rapor-talebi" ? requestDetail(r) : undefined,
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

type Choice = { key: string; target: string; by: "id" | "documentId" };

/** The relation lists a form needs: its own relations by id, those inside components by documentId. */
function choicesIn(fields: readonly FieldDef[], inComponent: boolean): Choice[] {
	const choices: Choice[] = [];
	for (const field of fields) {
		if (field.type === "relation" && field.target && (inComponent || field.storage !== "inverse")) {
			const by = inComponent ? "documentId" : "id";
			choices.push({
				key: `${inComponent ? "doc" : "id"}:${field.target}`,
				target: field.target,
				by,
			});
		}
		if (field.type === "component" && field.component)
			choices.push(...choicesIn(COMPONENT_DEFS[field.component]?.fields ?? [], true));
	}
	return choices;
}

/** Relation choices needed by a type's form, including relations inside its components. */
export async function relationOptions(type: AdminType) {
	await requireAdmin();
	const unique = new Map(choicesIn(type.fields, false).map((choice) => [choice.key, choice]));
	const lists = await Promise.all(
		[...unique.values()].map(
			async (choice) => [choice.key, await optionsFor(choice.target, choice.by)] as const,
		),
	);
	return Object.fromEntries(lists) as Record<string, Option[]>;
}

type Related = { id: number; title: string; key: string };

function asList(value: Doc[string]): Doc[] {
	if (Array.isArray(value)) return value;
	return value ? [value] : [];
}

/** The documents that point at this one through an inverse relation (shown, not edited). */
function relatedList(field: FieldDef, value: Doc[string]): Related[] {
	const target = adminTypeByUid(field.target as string);
	return asList(value).map((d) => ({
		id: d.id,
		title: target ? titleOf(target, mapToRow(target, d)) : `#${d.id}`,
		key: target?.key ?? "",
	}));
}

/** A relation as the form holds it: one id, or a list of ids. */
function relationFormValue(field: FieldDef, value: Doc[string]) {
	if (field.storage === "column") return value ? String(value.id) : "";
	return ((value ?? []) as Doc[]).map((d) => String(d.id));
}

/** Gives related documents without a title of their own the title derived from their relations. */
async function nameRelated(type: AdminType, related: Record<string, Related[]>) {
	await Promise.all(
		Object.entries(related).map(async ([name, list]) => {
			const field = type.fields.find((f) => f.name === name);
			const target = field?.target ? adminTypeByUid(field.target) : null;
			if (!target) return;
			const derived = await derivedTitles(
				target,
				list.map((item) => item.id),
			);
			for (const item of list) item.title = derived.get(item.id) ?? item.title;
		}),
	);
}

/** The document as form values: relations as ids, rich text and components as JSON. */
export async function loadForEdit(type: AdminType, id: number) {
	await requireAdmin();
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
	const related: Record<string, Related[]> = {};
	for (const field of type.fields) {
		const value = doc[field.name];
		if (field.type === "relation") {
			if (field.storage === "inverse") related[field.name] = relatedList(field, value);
			else values[field.name] = relationFormValue(field, value);
		} else if (field.type === "password") values[field.name] = "";
		else values[field.name] = value ?? null;
	}
	await nameRelated(type, related);
	return {
		values,
		related,
		published: type.draftAndPublish ? Boolean(doc.publishedAt) : null,
		documentId: doc.documentId as string,
		createdAt: doc.createdAt as string,
		updatedAt: doc.updatedAt as string,
	};
}

/** A document (camelCase field names) back to column names (for titleOf). */
function mapToRow(type: AdminType, doc: Doc) {
	const row: Record<string, unknown> = { id: doc.id };
	for (const f of type.fields) if (f.type !== "relation") row[f.column ?? f.name] = doc[f.name];
	return row;
}
