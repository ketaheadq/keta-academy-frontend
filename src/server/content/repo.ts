import "server-only";
import { db } from "@/server/db";
import { COMPONENTS, CONTENT_TYPES } from "./model";
import type { ComponentDef, ContentType, FieldDef } from "./types";

/**
 * Generic, model-driven access to the content tables. Reads return the same shape the site
 * have always received (documentId, camelCase field names, populated relations,
 * private fields removed), so pages read the same shape wherever the data lives.
 */

export type Uid = keyof typeof CONTENT_TYPES;
// biome-ignore lint/suspicious/noExplicitAny: documents are loosely typed JSON shaped by the model
export type Doc = Record<string, any>;
export type Populate = true | "*" | { [field: string]: Populate | { populate?: Populate } };
type Row = Record<string, unknown>;

/** Equality on fields (by model field name); arrays mean IN, null means IS NULL. */
export type Where = Record<string, unknown>;

export interface FindOptions {
	where?: Where;
	populate?: Populate;
	orderBy?: string | string[]; // "title" | "createdAt:desc"
	limit?: number;
	offset?: number;
	/** "published" (default) hides drafts; "any" returns drafts too (admin). */
	status?: "published" | "any";
	/** Keep private fields (answer keys etc.): server-side logic and the admin panel only. */
	includePrivate?: boolean;
	/**
	 * Fields not to read, by content type uid, at every level of the query (populated
	 * relations included). For large columns a page never shows, such as an admission
	 * score's table: every byte read from Supabase counts toward its egress quota.
	 * An omitted field comes back as null (or [] when it is a list).
	 */
	omit?: Record<string, string[]>;
}

export function contentType(uid: string): ContentType {
	const type = (CONTENT_TYPES as Record<string, ContentType>)[uid];
	if (!type) throw new Error(`Unknown content type ${uid}`);
	return type;
}

function componentDef(uid: string): ComponentDef | undefined {
	return (COMPONENTS as Record<string, ComponentDef>)[uid];
}

const UID_OF = new Map<ContentType, string>(
	Object.entries(CONTENT_TYPES as Record<string, ContentType>).map(([uid, type]) => [type, uid]),
);

/**
 * The columns to read: `*`, or the model's columns without the omitted fields. The list is
 * built from the model, so it is only used when something is omitted.
 */
function selection(type: ContentType, options: FindOptions) {
	const sql = db();
	const omitted = options.omit?.[UID_OF.get(type) ?? ""];
	if (!omitted?.length) return sql`*`;
	const columns = ["id", "document_id", "created_at", "updated_at"];
	if (type.draftAndPublish) columns.push("published_at");
	for (const field of type.fields) {
		if (omitted.includes(field.name)) continue;
		if (field.type === "relation") {
			if (field.storage === "column" && field.column) columns.push(field.column);
			continue;
		}
		columns.push(field.column ?? field.name);
	}
	return sql([...new Set(columns)]);
}

const SYSTEM: Record<string, string> = {
	id: "id",
	documentId: "document_id",
	createdAt: "created_at",
	updatedAt: "updated_at",
	publishedAt: "published_at",
};

export function columnOf(type: ContentType, name: string): string {
	if (SYSTEM[name]) return SYSTEM[name];
	const field = type.fields.find((f) => f.name === name);
	if (!field) throw new Error(`Unknown field ${name} on ${type.table}`);
	if (field.type === "relation") {
		if (field.storage !== "column" || !field.column)
			throw new Error(`${name} is not a column relation`);
		return field.column;
	}
	return field.column ?? name;
}

const iso = (value: unknown) =>
	value instanceof Date ? value.toISOString() : ((value as string | null | undefined) ?? null);

/** Removes private fields from a component value (recursively, for nested components). */
function stripComponent(value: unknown, def: ComponentDef | undefined): unknown {
	if (!def || value == null) return value;
	if (Array.isArray(value)) return value.map((v) => stripComponent(v, def));
	if (typeof value !== "object") return value;
	const out: Doc = { ...(value as Doc) };
	for (const field of def.fields) {
		if (field.private) delete out[field.name];
		else if (field.type === "component" && field.component)
			out[field.name] = stripComponent(out[field.name], componentDef(field.component));
	}
	return out;
}

function toDoc(type: ContentType, row: Row, includePrivate: boolean): Doc {
	const doc: Doc = {
		id: row.id,
		documentId: row.document_id,
		createdAt: iso(row.created_at),
		updatedAt: iso(row.updated_at),
		publishedAt: type.draftAndPublish ? iso(row.published_at) : iso(row.created_at),
	};
	for (const field of type.fields) {
		if (field.type === "relation") continue;
		if (field.private && !includePrivate) continue;
		if (field.type === "password") continue;
		doc[field.name] = fieldValue(field, row, includePrivate);
	}
	return doc;
}

/** A row's value for one field, as the document shows it (dates as ISO, numbers as numbers). */
function fieldValue(field: FieldDef, row: Row, includePrivate: boolean): unknown {
	let value = row[field.column ?? field.name];
	if (value instanceof Date) value = value.toISOString();
	if (field.type === "component" && !includePrivate && field.component)
		value = stripComponent(value, componentDef(field.component));
	if ((field.type === "decimal" || field.type === "float") && typeof value === "string")
		value = Number(value);
	if (field.type === "biginteger" && typeof value === "string") value = Number(value);
	return value ?? (field.repeatable || field.multiple ? [] : null);
}

function orderEntries(orderBy: FindOptions["orderBy"]): string[] {
	if (Array.isArray(orderBy)) return orderBy;
	return orderBy ? [orderBy] : [];
}

function orderClause(type: ContentType, orderBy: FindOptions["orderBy"]) {
	const sql = db();
	const parts = orderEntries(orderBy).map((entry) => {
		const [name, dir] = entry.split(":");
		const column = sql(columnOf(type, name));
		return dir?.toLowerCase() === "desc" ? sql`${column} desc nulls last` : sql`${column} asc`;
	});
	if (!parts.length) return sql`order by id asc`;
	return parts.reduce(
		(acc, part, i) => (i === 0 ? sql`order by ${part}` : sql`${acc}, ${part}`),
		sql``,
	);
}

function whereClause(type: ContentType, where: Where | undefined, published: boolean) {
	const sql = db();
	const conditions = Object.entries(where ?? {}).map(([name, value]) => {
		const column = sql(columnOf(type, name));
		if (value === null) return sql`${column} is null`;
		if (Array.isArray(value))
			return value.length ? sql`${column} in ${sql(value as string[])}` : sql`false`;
		return sql`${column} = ${value as string}`;
	});
	if (published && type.draftAndPublish) conditions.push(sql`published_at is not null`);
	if (!conditions.length) return sql``;
	return conditions.reduce(
		(acc, c, i) => (i === 0 ? sql`where ${c}` : sql`${acc} and ${c}`),
		sql``,
	);
}

async function selectRows(type: ContentType, options: FindOptions): Promise<Row[]> {
	const sql = db();
	const published = (options.status ?? "published") === "published";
	const limit = options.limit ? sql`limit ${options.limit}` : sql``;
	const offset = options.offset ? sql`offset ${options.offset}` : sql``;
	return await sql`select ${selection(type, options)} from ${sql(type.table)} ${whereClause(type, options.where, published)}
		${orderClause(type, options.orderBy)} ${limit} ${offset}`;
}

function normalizePopulate(
	type: ContentType,
	populate: Populate | undefined,
): Record<string, Populate | undefined> {
	if (!populate) return {};
	if (populate === true || populate === "*") {
		return Object.fromEntries(
			type.fields.filter((f) => f.type === "relation").map((f) => [f.name, undefined]),
		);
	}
	const out: Record<string, Populate | undefined> = {};
	for (const [name, value] of Object.entries(populate)) {
		const field = type.fields.find((f) => f.name === name);
		if (field?.type !== "relation") continue; // media and components are always included
		if (value && typeof value === "object" && "populate" in value)
			out[name] = (value as { populate?: Populate }).populate;
		else out[name] = value === true ? undefined : (value as Populate);
	}
	return out;
}

/**
 * Fills relation fields on already-loaded documents. Fields load in parallel, and each costs
 * one query per level (rows of a to-many relation come joined with their link), so a page's
 * round trips to the database stay few even when the database is far away.
 */
async function populateDocs(type: ContentType, docs: Doc[], rows: Row[], options: FindOptions) {
	const sql = db();
	const wanted = normalizePopulate(type, options.populate);
	const ids = rows.map((r) => r.id as number);
	if (!ids.length) return;
	const published = (options.status ?? "published") === "published";
	// Named here, so the fields keep one order whichever query answers first: a page built again
	// from the same data is then the same to the letter, and Vercel charges no cache write for it.
	for (const doc of docs) for (const name of Object.keys(wanted)) doc[name] = null;
	await Promise.all(
		Object.entries(wanted).map(async ([name, nested]) => {
			const field = type.fields.find((f) => f.name === name) as FieldDef;
			const target = contentType(field.target as string);
			const sub: FindOptions = {
				...options,
				populate: nested,
				where: undefined,
				orderBy: undefined,
				limit: undefined,
				offset: undefined,
			};
			const toMany = field.relation === "oneToMany" || field.relation === "manyToMany";
			const onlyPublished =
				published && target.draftAndPublish ? sql`and t.published_at is not null` : sql``;

			if (field.storage === "column") {
				const fk = [
					...new Set(rows.map((r) => r[field.column as string]).filter((v) => v != null)),
				] as number[];
				const related = await findByIds(target, fk, sub);
				rows.forEach((r, i) => {
					docs[i][name] = related.get(r[field.column as string] as number) ?? null;
				});
				return;
			}

			// Target rows together with the id of the document each belongs to (`_source`).
			// Columns stay unqualified when some are omitted: the join tables have only
			// source_id, target_id and position, so the names cannot clash.
			const omitsTarget = Boolean(options.omit?.[field.target as string]?.length);
			const targetColumns = omitsTarget ? selection(target, options) : sql`t.*`;
			let targetRows: Row[];
			if (field.storage === "join") {
				targetRows =
					await sql`select ${targetColumns}, j.source_id as _source from ${sql(field.joinTable as string)} j
					join ${sql(target.table)} t on t.id = j.target_id
					where j.source_id in ${sql(ids)} ${onlyPublished} order by j.position, j.target_id`;
			} else {
				const owner = target.fields.find((f) => f.name === field.mappedBy) as FieldDef;
				targetRows =
					owner.storage === "join"
						? await sql`select ${targetColumns}, j.target_id as _source from ${sql(owner.joinTable as string)} j
							join ${sql(target.table)} t on t.id = j.source_id
							where j.target_id in ${sql(ids)} ${onlyPublished} order by j.source_id`
						: await sql`select ${targetColumns}, t.${sql(owner.column as string)} as _source from ${sql(target.table)} t
							where t.${sql(owner.column as string)} in ${sql(ids)} ${onlyPublished} order by t.id`;
			}
			// One document per target row id (a target can belong to several sources).
			const unique = [...new Map(targetRows.map((r) => [r.id as number, r])).values()];
			const targetDocs = unique.map((r) => toDoc(target, r, options.includePrivate ?? false));
			await populateDocs(target, targetDocs, unique, sub);
			const byId = new Map(targetDocs.map((d) => [d.id as number, d]));
			const grouped = new Map<number, Doc[]>();
			for (const r of targetRows) {
				const doc = byId.get(r.id as number);
				if (doc)
					grouped.set(r._source as number, [...(grouped.get(r._source as number) ?? []), doc]);
			}
			rows.forEach((r, i) => {
				const list = grouped.get(r.id as number) ?? [];
				docs[i][name] = toMany ? list : (list[0] ?? null);
			});
		}),
	);
}

async function findByIds(
	type: ContentType,
	ids: number[],
	options: FindOptions,
): Promise<Map<number, Doc>> {
	if (!ids.length) return new Map();
	const sql = db();
	const published = (options.status ?? "published") === "published";
	const onlyPublished =
		published && type.draftAndPublish ? sql`and published_at is not null` : sql``;
	const rows =
		await sql`select ${selection(type, options)} from ${sql(type.table)} where id in ${sql(ids)}
		${onlyPublished}`;
	const docs = rows.map((r) => toDoc(type, r, options.includePrivate ?? false));
	await populateDocs(type, docs, rows, options);
	return new Map(docs.map((d) => [d.id as number, d]));
}

/** Documents of a content type, in the shape described above. */
export async function findMany(uid: string, options: FindOptions = {}): Promise<Doc[]> {
	const type = contentType(uid);
	const rows = await selectRows(type, options);
	const docs = rows.map((r) => toDoc(type, r, options.includePrivate ?? false));
	await populateDocs(type, docs, rows, options);
	return docs;
}

export async function findOne(uid: string, options: FindOptions = {}): Promise<Doc | null> {
	const [doc] = await findMany(uid, { ...options, limit: 1 });
	return doc ?? null;
}

export async function count(
	uid: string,
	where: Where = {},
	status: "published" | "any" = "published",
) {
	const type = contentType(uid);
	const sql = db();
	const [row] =
		await sql`select count(*)::int as n from ${sql(type.table)} ${whereClause(type, where, status === "published")}`;
	return row.n as number;
}

// ─── Writes (admin panel and server routes) ─────────────────────────────────

/** Turns a document-shaped object into column values; relations are written separately. */
function toColumns(type: ContentType, data: Doc): Row {
	const out: Row = {};
	for (const field of type.fields) {
		if (!(field.name in data)) continue;
		// Join and inverse relations have no column on this table.
		if (field.type === "relation" && field.storage !== "column") continue;
		out[field.column as string] = columnValue(field, data[field.name]);
	}
	if ("publishedAt" in data && type.draftAndPublish) out.published_at = data.publishedAt;
	return out;
}

/** What goes into a field's column for a document value. */
// biome-ignore lint/suspicious/noExplicitAny: a document value, loosely typed like Doc
function columnValue(field: FieldDef, value: any): unknown {
	if (field.type === "relation") return value === "" ? null : (value ?? null);
	if (
		field.type === "blocks" ||
		field.type === "json" ||
		field.type === "component" ||
		field.type === "media"
	)
		return value == null || value === "" ? null : db().json(value);
	return value === "" && field.type !== "string" && field.type !== "text" ? null : value;
}

async function writeJoins(type: ContentType, id: number, data: Doc) {
	const joins = type.fields.filter(
		(field) => field.type === "relation" && field.storage === "join" && field.name in data,
	);
	// One relation at a time: these are writes, and a failure must stop the ones after it.
	await joins.reduce(
		(done, field) => done.then(() => writeJoin(field, id, data[field.name])),
		Promise.resolve(),
	);
}

/** Replaces the targets of one join-table relation of document `id`. */
async function writeJoin(field: FieldDef, id: number, value: unknown) {
	const sql = db();
	const targets = ((value ?? []) as number[]).map(Number).filter(Number.isFinite);
	await sql`delete from ${sql(field.joinTable as string)} where source_id = ${id}`;
	if (targets.length) {
		await sql`insert into ${sql(field.joinTable as string)} ${sql(
			targets.map((target, position) => ({ source_id: id, target_id: target, position })),
		)} on conflict do nothing`;
	}
}

export async function create(uid: string, data: Doc): Promise<{ id: number; documentId: string }> {
	const type = contentType(uid);
	const sql = db();
	const columns = toColumns(type, data);
	const [row] = Object.keys(columns).length
		? await sql`insert into ${sql(type.table)} ${sql(columns)} returning id, document_id`
		: await sql`insert into ${sql(type.table)} default values returning id, document_id`;
	await writeJoins(type, row.id, data);
	return { id: row.id, documentId: row.document_id };
}

export async function update(uid: string, id: number, data: Doc) {
	const type = contentType(uid);
	const sql = db();
	const columns = { ...toColumns(type, data), updated_at: new Date() };
	await sql`update ${sql(type.table)} set ${sql(columns)} where id = ${id}`;
	await writeJoins(type, id, data);
}

export async function remove(uid: string, id: number) {
	const type = contentType(uid);
	const sql = db();
	await sql`delete from ${sql(type.table)} where id = ${id}`;
}

/** Id of a document by its documentId (any status). */
export async function idOf(uid: string, documentId: string): Promise<number | null> {
	const type = contentType(uid);
	const sql = db();
	const [row] = await sql`select id from ${sql(type.table)} where document_id = ${documentId}`;
	return (row?.id as number) ?? null;
}
