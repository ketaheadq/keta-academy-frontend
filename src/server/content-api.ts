import "server-only";
import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { componentFields, withComponentIds } from "@/server/content/components";
import {
	contentType,
	create,
	type Doc,
	findMany,
	type Populate,
	remove,
	update,
} from "@/server/content/repo";
import type { ContentType, FieldDef } from "@/server/content/types";
import { db } from "@/server/db";
import { error, json } from "@/server/http";
import { fileJson } from "@/server/media";
import { forgetPdf } from "@/server/printable-pdf/cache";

/**
 * Content API for scripts and skills (playlist-aktar, quiz-yazari): /api/icerik/<collection>.
 * It keeps the REST query syntax those scripts were written for, so they only had to change their
 * address and token:
 *
 * - GET    /api/icerik/lessons?filters[slug][$eq]=…&populate[quiz][populate][questions]=true
 *          &status=draft|published&sort=order:asc&pagination[page]=1&pagination[pageSize]=100
 * - GET    /api/icerik/lessons/<documentId>
 * - POST   /api/icerik/lessons            { data: {…} }   (?status=draft keeps it unpublished)
 * - PUT    /api/icerik/lessons/<documentId> { data: {…} }  (only the fields sent change)
 * - DELETE /api/icerik/lessons/<documentId>
 * - POST   /api/icerik/upload             multipart: files (+ fileInfo JSON)
 * - GET    /api/icerik/upload/files?filters[name][$eq]=…  (or url): uploaded files, newest first
 *
 * Relations take documentIds (or ids), a list of them, or { connect, disconnect, set }.
 * Every request needs `Authorization: Bearer <ICERIK_API_TOKEN>` (at least 32 characters;
 * without it the API is off). Saving refreshes the site and drops stale quiz/exam PDFs.
 */

/** REST collection names → content types. */
export const COLLECTIONS: Record<string, string> = {
	"admission-scores": "api::admission-score.admission-score",
	"anasayfa-slaytlari": "api::anasayfa-slayti.anasayfa-slayti",
	blogs: "api::blog.blog",
	"contact-page": "api::contact-page.contact-page",
	"course-lessons": "api::course-lesson.course-lesson",
	courses: "api::course.course",
	denemeler: "api::deneme.deneme",
	departments: "api::department.department",
	grades: "api::grade.grade",
	konular: "api::konu.konu",
	lessons: "api::lesson.lesson",
	"page-categories": "api::page-category.page-category",
	pages: "api::page.page",
	"privacy-policy": "api::privacy-policy.privacy-policy",
	quizzes: "api::quiz.quiz",
	setting: "api::setting.setting",
	subjects: "api::subject.subject",
	"term-and-condition": "api::term-and-condition.term-and-condition",
	"tutoring-profiles": "api::tutoring-profile.tutoring-profile",
	universities: "api::university.university",
	videos: "api::video.video",
};

const MIN_TOKEN_LENGTH = 32;

/** null when the request may go on, else the 401/403 response. */
export function guard(request: Request) {
	const expected = (process.env.ICERIK_API_TOKEN || "").trim();
	if (expected.length < MIN_TOKEN_LENGTH)
		return error(403, "İçerik API'si kapalı (ICERIK_API_TOKEN)");
	const header = request.headers.get("authorization") ?? "";
	const given = Buffer.from(header.startsWith("Bearer ") ? header.slice(7).trim() : "");
	const wanted = Buffer.from(expected);
	return given.length === wanted.length && timingSafeEqual(given, wanted)
		? null
		: error(401, "Missing or invalid credentials");
}

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

// ─── Query string (qs syntax: a[b][c]=v) ─────────────────────────────────────

// biome-ignore lint/suspicious/noExplicitAny: nested query object
type Q = Record<string, any>;

export function parseQuery(search: URLSearchParams): Q {
	const out: Q = {};
	for (const [key, value] of search) {
		const parts = key.replace(/\]/g, "").split("[");
		let node = out;
		parts.forEach((part, i) => {
			if (i === parts.length - 1) node[part] = value;
			else {
				if (typeof node[part] !== "object" || node[part] === null) node[part] = {};
				node = node[part];
			}
		});
	}
	return out;
}

function asList(v: unknown): unknown[] {
	if (Array.isArray(v)) return v;
	if (v && typeof v === "object") return Object.values(v);
	return v == null ? [] : [v];
}

/** `a,b` or a list of names → each of them, one level deep. */
function namedPopulate(value: unknown): Populate {
	const names = asList(value).flatMap((v) => String(v).split(","));
	return Object.fromEntries(names.map((n) => [n.trim(), true]));
}

/** `[a]=true`, `[0]=a` and `[a][populate]…` → a populate per name. */
function nestedPopulate(value: Q): Populate {
	const out: Record<string, Populate> = {};
	for (const [name, inner] of Object.entries(value)) {
		if (/^\d+$/.test(name)) out[String(inner)] = true;
		else if (inner && typeof inner === "object" && "populate" in inner)
			out[name] = toPopulate(inner.populate) ?? true;
		else out[name] = true;
	}
	return out;
}

/** populate=* / populate[a]=true / populate[a][populate][b]=… / populate[a][fields][0]=x → repo populate. */
function toPopulate(value: unknown): Populate | undefined {
	let populate: Populate | undefined;
	if (value === "*" || value === "true" || value === true) populate = "*";
	else if (Array.isArray(value) || (value != null && typeof value !== "object"))
		populate = namedPopulate(value);
	else if (value) populate = nestedPopulate(value as Q);
	return populate;
}

// ─── Filters → SQL ───────────────────────────────────────────────────────────

const SYSTEM_COLUMNS: Record<string, string> = {
	id: "id",
	documentId: "document_id",
	createdAt: "created_at",
	updatedAt: "updated_at",
	publishedAt: "published_at",
};

function fieldOf(type: ContentType, name: string) {
	return type.fields.find((f) => f.name === name);
}

/** SQL condition on table alias `t` of `type` for a filter object (`filters[field][$eq]=…`). */
// biome-ignore lint/suspicious/noExplicitAny: postgres fragment
function condition(type: ContentType, filters: Q, alias: string): any {
	const sql = db();
	// biome-ignore lint/suspicious/noExplicitAny: postgres fragments
	const parts: any[] = [];
	for (const [key, value] of Object.entries(filters ?? {}))
		parts.push(...keyConditions(type, key, value, alias));
	const [first, ...others] = parts;
	if (!first) return sql`true`;
	return others.reduce((a, b) => sql`${a} and ${b}`, first);
}

/** The conditions one filter key adds: none for an empty `$and`/`$or`, one per operator on a column. */
// biome-ignore lint/suspicious/noExplicitAny: postgres fragments
function keyConditions(type: ContentType, key: string, value: unknown, alias: string): any[] {
	const sql = db();
	if (key === "$and" || key === "$or") return logicalConditions(type, key, value, alias);
	if (key === "$not") return [sql`not (${condition(type, value as Q, alias)})`];
	const column = SYSTEM_COLUMNS[key];
	const field = fieldOf(type, key);
	if (column || (field && field.type !== "relation")) {
		const col = sql`${sql(alias)}.${sql(column ?? (field?.column as string))}`;
		const ops = value && typeof value === "object" ? (value as Q) : { $eq: value };
		return Object.entries(ops).map(([op, raw]) => operator(col, op, raw, field));
	}
	if (field?.type === "relation") return [relationCondition(field, value, alias)];
	throw new ApiError(400, `Invalid key ${key}`);
}

/** `$and` / `$or` over a list of filters, as one condition; none when the list is empty. */
function logicalConditions(type: ContentType, key: "$and" | "$or", value: unknown, alias: string) {
	const sql = db();
	const [first, ...others] = asList(value).map((v) => condition(type, v as Q, alias));
	if (!first) return [];
	const joined = others.reduce(
		(a, b) => (key === "$and" ? sql`(${a}) and (${b})` : sql`(${a}) or (${b})`),
		first,
	);
	return [sql`(${joined})`];
}

/** A filter on a related document: rows of `alias` linked to targets that match `value`. */
function relationCondition(field: FieldDef, value: unknown, alias: string) {
	const sql = db();
	const target = contentType(field.target as string);
	const inner = sql`select x.id from ${sql(target.table)} x where ${condition(target, value as Q, "x")}`;
	if (field.storage === "column")
		return sql`${sql(alias)}.${sql(field.column as string)} in (${inner})`;
	if (field.storage === "join")
		return sql`${sql(alias)}.id in (select source_id from ${sql(field.joinTable as string)} where target_id in (${inner}))`;
	const owner = fieldOf(target, field.mappedBy as string) as FieldDef;
	return owner.storage === "join"
		? sql`${sql(alias)}.id in (select target_id from ${sql(owner.joinTable as string)} where source_id in (${inner}))`
		: sql`${sql(alias)}.id in (select x.${sql(owner.column as string)} from ${sql(target.table)} x where ${condition(target, value as Q, "x")})`;
}

// biome-ignore lint/suspicious/noExplicitAny: postgres fragment
function operator(col: any, op: string, raw: unknown, field?: FieldDef) {
	const sql = db();
	const v = (x: unknown) =>
		field?.type === "boolean" ? x === true || x === "true" : (x as string);
	switch (op) {
		case "$eq":
			return raw === null || raw === "null" ? sql`${col} is null` : sql`${col} = ${v(raw)}`;
		case "$ne":
			return sql`${col} is distinct from ${v(raw)}`;
		case "$in":
			return sql`${col} in ${sql(asList(raw).map((x) => v(x)) as string[])}`;
		case "$notIn":
			return sql`${col} not in ${sql(asList(raw).map((x) => v(x)) as string[])}`;
		case "$contains": {
			const pattern = `%${raw}%`;
			return sql`${col}::text like ${pattern}`;
		}
		case "$containsi": {
			const pattern = `%${raw}%`;
			return sql`${col}::text ilike ${pattern}`;
		}
		case "$startsWith": {
			const pattern = `${raw}%`;
			return sql`${col}::text like ${pattern}`;
		}
		case "$null":
			return raw === true || raw === "true" ? sql`${col} is null` : sql`${col} is not null`;
		case "$notNull":
			return raw === true || raw === "true" ? sql`${col} is not null` : sql`${col} is null`;
		case "$lt":
			return sql`${col} < ${raw as string}`;
		case "$lte":
			return sql`${col} <= ${raw as string}`;
		case "$gt":
			return sql`${col} > ${raw as string}`;
		case "$gte":
			return sql`${col} >= ${raw as string}`;
		default:
			throw new ApiError(400, `Unsupported operator ${op}`);
	}
}

function orderBy(type: ContentType, sort: unknown) {
	return asList(sort)
		.flatMap((s) => String(s).split(","))
		.filter(Boolean)
		.map((entry) => {
			const [name, dir] = entry.trim().split(":");
			const column = SYSTEM_COLUMNS[name] ?? fieldOf(type, name)?.column;
			if (!column) throw new ApiError(400, `Invalid sort ${name}`);
			return { column, desc: dir?.toLowerCase() === "desc" };
		});
}

// ─── Reads ───────────────────────────────────────────────────────────────────

/** GET /api/icerik/<collection>: a list as { data, meta: { pagination } }. */
export async function list(uid: string, q: Q) {
	const type = contentType(uid);
	const sql = db();
	const draft = q.status === "draft";
	const where = sql`${condition(type, q.filters ?? {}, "t")} ${
		!draft && type.draftAndPublish ? sql`and t.published_at is not null` : sql``
	}`;
	const page = Math.max(1, Number(q.pagination?.page) || 1);
	const pageSize = Math.min(500, Math.max(1, Number(q.pagination?.pageSize) || 25));
	const sorts = orderBy(type, q.sort);
	const order = sorts.length
		? sorts.reduce((acc, s, i) => {
				const direction = s.desc ? sql`desc` : sql`asc`;
				return i === 0
					? sql`order by t.${sql(s.column)} ${direction}`
					: sql`${acc}, t.${sql(s.column)} ${direction}`;
			}, sql``)
		: sql`order by t.id asc`;
	const [{ n }] = await sql`select count(*)::int as n from ${sql(type.table)} t where ${where}`;
	const ids = (
		await sql`select t.id from ${sql(type.table)} t where ${where} ${order}
			limit ${pageSize} offset ${(page - 1) * pageSize}`
	).map((r) => r.id as number);
	const docs = await load(uid, ids, q, draft);
	return {
		data: docs,
		meta: {
			pagination: { page, pageSize, pageCount: Math.max(1, Math.ceil(n / pageSize)), total: n },
		},
	};
}

async function load(uid: string, ids: number[], q: Q, draft: boolean) {
	if (!ids.length) return [];
	const docs = await findMany(uid, {
		where: { id: ids },
		populate: toPopulate(q.populate),
		status: draft ? "any" : "published",
		includePrivate: true,
	});
	const position = new Map(ids.map((id, i) => [id, i]));
	return docs.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
}

export async function getOne(uid: string, documentId: string | null, q: Q) {
	const type = contentType(uid);
	const sql = db();
	const draft = q.status === "draft";
	const onlyPublished = !draft && type.draftAndPublish ? sql`and published_at is not null` : sql``;
	const [row] = documentId
		? await sql`select id from ${sql(type.table)} where document_id = ${documentId}
			${onlyPublished}`
		: await sql`select id from ${sql(type.table)} order by id limit 1`;
	if (!row) throw new ApiError(404, "Not Found");
	return { data: (await load(uid, [row.id], q, true))[0], meta: {} };
}

/** GET /api/icerik/upload/files: lets a script reuse a file it uploaded before (by name or URL). */
export async function listFiles(q: Q) {
	const sql = db();
	const { name, url } = q.filters ?? {};
	const limit = Math.min(100, Math.max(1, Number(q.pagination?.pageSize) || 25));
	const rows = await sql`select * from files
		where ${name?.$eq ? sql`name = ${name.$eq}` : sql`true`}
		and ${url?.$eq ? sql`url = ${url.$eq}` : sql`true`}
		order by id desc limit ${limit}`;
	return rows.map(fileJson);
}

// ─── Writes ──────────────────────────────────────────────────────────────────

/** documentIds / ids / { connect, disconnect, set } → ids of `targetUid`. */
async function resolveIds(
	targetUid: string,
	value: unknown,
	current: number[] = [],
): Promise<number[]> {
	const target = contentType(targetUid);
	const sql = db();
	const toIds = async (list: unknown[]) => {
		const refs = list
			.map((x) => (x && typeof x === "object" ? ((x as Q).documentId ?? (x as Q).id) : x))
			.filter((x) => x != null && x !== "");
		const docIds = refs
			.filter((x) => !(typeof x === "number" || /^\d+$/.test(String(x))))
			.map(String);
		const found = docIds.length
			? await sql`select id, document_id from ${sql(target.table)} where document_id in ${sql(docIds)}`
			: [];
		const missing = docIds.filter((d) => !found.some((r) => r.document_id === d));
		if (missing.length)
			throw new ApiError(400, `${target.table}: ${missing.join(", ")} bulunamadı`);
		const byDoc = new Map(found.map((r) => [r.document_id as string, r.id as number]));
		return refs.map((r) =>
			typeof r === "number" || /^\d+$/.test(String(r))
				? Number(r)
				: (byDoc.get(String(r)) as number),
		);
	};
	if (
		value &&
		typeof value === "object" &&
		!Array.isArray(value) &&
		("connect" in value || "disconnect" in value || "set" in value)
	) {
		const v = value as Q;
		if ("set" in v) return toIds(asList(v.set));
		const drop = new Set(await toIds(asList(v.disconnect)));
		const add = await toIds(asList(v.connect));
		return [...new Set([...current.filter((id) => !drop.has(id)), ...add])];
	}
	return toIds(asList(value));
}

/** Keys a script may send back from a read; they are never written. */
const SYSTEM_KEYS = new Set([
	"id",
	"documentId",
	"createdAt",
	"updatedAt",
	"publishedAt",
	"locale",
]);

/** A request's `data` → values the repository writes (relations as ids, components with ids). */
async function toRepoData(type: ContentType, id: number | null, data: Q) {
	const out: Doc = {};
	const entries = Object.entries(data ?? {}).filter(([key]) => !SYSTEM_KEYS.has(key));
	// One field at a time, so the first bad field in the body is the one reported.
	await entries.reduce(
		(done, [key, value]) =>
			done.then(async () => {
				out[key] = await repoValue(type, id, key, value);
			}),
		Promise.resolve(),
	);
	return out;
}

/** What the repository writes for one key of `data`. */
async function repoValue(type: ContentType, id: number | null, key: string, value: unknown) {
	const field = fieldOf(type, key);
	if (!field || field.type === "password") throw new ApiError(400, `Invalid key ${key}`);
	if (field.type === "relation") return relationValue(type, field, id, key, value);
	if (field.type === "component") return withComponentIds(value, componentFields(field.component));
	if (field.type === "media" && value != null) return mediaValue(field, value);
	return value;
}

/** Ids a relation of document `id` points at now (connect/disconnect start from these). */
async function currentTargets(type: ContentType, field: FieldDef, id: number | null) {
	const sql = db();
	if (id && field.storage === "join") {
		const rows =
			await sql`select target_id from ${sql(field.joinTable as string)} where source_id = ${id} order by position`;
		return rows.map((r) => r.target_id as number);
	}
	if (id && field.storage === "column") {
		const rows =
			await sql`select ${sql(field.column as string)} as v from ${sql(type.table)} where id = ${id}`;
		return rows.map((r) => r.v as number).filter((v) => v != null);
	}
	return [];
}

async function relationValue(
	type: ContentType,
	field: FieldDef,
	id: number | null,
	key: string,
	value: unknown,
) {
	if (field.storage === "inverse")
		throw new ApiError(400, `${key} bu taraftan yazılamaz; ilişkiyi karşı kayıttan kurun`);
	const current = await currentTargets(type, field, id);
	const ids = value == null ? [] : await resolveIds(field.target as string, value, current);
	return field.storage === "column" ? (ids.at(-1) ?? null) : ids;
}

/** Media by file id or as file objects. */
async function mediaValue(field: FieldDef, value: unknown) {
	const sql = db();
	const list = asList(value);
	const ids = list.filter((x) => typeof x === "number" || /^\d+$/.test(String(x))).map(Number);
	const files = ids.length ? await sql`select * from files where id in ${sql(ids)}` : [];
	const resolved = list.map((x) =>
		typeof x === "object"
			? x
			: fileJson(files.find((f) => f.id === Number(x)) ?? { id: x, url: "" }),
	);
	return field.multiple ? resolved : (resolved[0] ?? null);
}

async function afterWrite(uid: string, documentId: string) {
	if (uid === "api::quiz.quiz") await forgetPdf("quiz", documentId);
	if (uid === "api::deneme.deneme") await forgetPdf("deneme", documentId);
	revalidatePath("/", "layout");
}

export async function createDoc(uid: string, body: Q, q: Q) {
	const type = contentType(uid);
	const data = await toRepoData(type, null, body?.data ?? {});
	if (type.draftAndPublish) data.publishedAt = q.status === "draft" ? null : new Date();
	const created = await create(uid, data);
	await afterWrite(uid, created.documentId);
	return getOne(uid, created.documentId, { ...q, status: "draft" });
}

export async function updateDoc(uid: string, documentId: string | null, body: Q, q: Q) {
	const type = contentType(uid);
	const sql = db();
	const publishedAt = type.draftAndPublish ? sql`published_at` : sql`null as published_at`;
	const [row] = documentId
		? await sql`select id, document_id, ${publishedAt} from ${sql(type.table)} where document_id = ${documentId}`
		: await sql`select id, document_id, ${publishedAt} from ${sql(type.table)} order by id limit 1`;
	if (!row && type.kind === "singleType") return createDoc(uid, body, q);
	if (!row) throw new ApiError(404, "Not Found");
	const data = await toRepoData(type, row.id, body?.data ?? {});
	if (type.draftAndPublish && q.status === "published" && !row.published_at)
		data.publishedAt = new Date();
	if (type.draftAndPublish && q.status === "draft") data.publishedAt = null;
	await update(uid, row.id, data);
	await afterWrite(uid, row.document_id);
	return getOne(uid, row.document_id, { ...q, status: "draft" });
}

export async function deleteDoc(uid: string, documentId: string) {
	const type = contentType(uid);
	const sql = db();
	const [row] = await sql`select id from ${sql(type.table)} where document_id = ${documentId}`;
	if (!row) throw new ApiError(404, "Not Found");
	await afterWrite(uid, documentId);
	await remove(uid, row.id);
	return { data: { documentId } };
}

/** Wraps a handler: { data: null, error } responses for API errors, the rest rethrown. */
export async function handle(run: () => Promise<unknown>) {
	try {
		return json(await run());
	} catch (e) {
		if (e instanceof ApiError) return error(e.status, e.message);
		const message = (e as Error).message ?? "";
		if (/duplicate key|unique/i.test(message))
			return error(400, `This attribute must be unique (${message})`);
		console.error("[icerik] ", e);
		return error(500, "Internal Server Error");
	}
}
