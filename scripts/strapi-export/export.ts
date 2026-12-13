/**
 * Moves all data from a Strapi 5 Postgres database into the site's own schema.
 *
 *   SOURCE_DATABASE_URL=postgres://…strapi…  DATABASE_URL=postgres://…new…  \
 *     node scripts/strapi-export/export.ts [--reset] [--dry-run]
 *
 * --reset    drops and recreates every table of the new schema first (src/server/db/schema.sql)
 * --dry-run  reads and transforms everything, prints counts, writes nothing
 *
 * What happens to Strapi's structures:
 * - Draft & publish: Strapi keeps a draft row and a published row per document. The published
 *   row is taken when there is one (what the site shows), else the draft; `published_at`
 *   tells which. Ids of the taken rows are kept, so member sessions (JWT { id }) stay valid.
 * - Components (`*_cmps` + component tables) become JSON, nested components included; a
 *   relation inside a component (deneme question → konu) becomes the target's documentId.
 * - Media (`files` + `files_related_mph`) becomes JSON with the file's url and metadata.
 * - Relations (`*_lnk` tables) become a foreign key column or a join table, resolved through
 *   documentIds so draft/published row ids never leak into the new data.
 * - Members (`up_users`) keep their id and bcrypt password hash. Roles are dropped.
 * - Strapi's own tables (admin users, API tokens, history, …) are not copied.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { COMPONENTS, CONTENT_TYPES } from "../../src/server/content/model.ts";

type Field = {
	name: string;
	type: string;
	column?: string;
	component?: string;
	repeatable?: boolean;
	multiple?: boolean;
	relation?: string;
	target?: string;
	storage?: string;
	joinTable?: string;
};
type Type = { table: string; kind: string; draftAndPublish: boolean; fields: readonly Field[] };
// biome-ignore lint/suspicious/noExplicitAny: database rows
type Row = Record<string, any>;

const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry-run");
const RESET = args.has("--reset");

/** Supabase and other hosted databases need TLS; a local Docker Postgres does not. */
const tls = (url: string) => (/localhost|127\.0\.0\.1/.test(url) ? false : ("require" as const));
const src = postgres(required("SOURCE_DATABASE_URL"), {
	prepare: false,
	max: 4,
	ssl: tls(required("SOURCE_DATABASE_URL")),
	onnotice: () => {},
});
const dst = postgres(required("DATABASE_URL"), {
	prepare: false,
	max: 4,
	ssl: tls(required("DATABASE_URL")),
	onnotice: () => {},
});

function required(name: string) {
	const value = process.env[name];
	if (!value) {
		console.error(`${name} is not set`);
		process.exit(1);
	}
	return value;
}

const USER_UID = "plugin::users-permissions.user";
const types = CONTENT_TYPES as unknown as Record<string, Type>;
const components = COMPONENTS as unknown as Record<string, { fields: readonly Field[] }>;
const sourceTable = (uid: string) => (uid === USER_UID ? "up_users" : types[uid].table);
const snake = (s: string) =>
	s
		.replace(/([a-z0-9])([A-Z])/g, "$1_$2")
		.replace(/-/g, "_")
		.toLowerCase();

/**
 * Runs `work` for each item one after the other, in order; the first failure stops the rest.
 * Reads go out in a fixed order and writes share one transaction, so nothing here runs at once.
 */
async function inTurn<T>(items: readonly T[], work: (item: T, index: number) => Promise<void>) {
	await items.reduce((done, item, index) => done.then(() => work(item, index)), Promise.resolve());
}

/** Slices of at most `size` items, in order. */
function chunksOf<T>(items: readonly T[], size: number): T[][] {
	const chunks: T[][] = [];
	for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
	return chunks;
}

// ─── Source schema helpers ───────────────────────────────────────────────────

const columnCache = new Map<string, string[]>();
async function columns(table: string) {
	if (!columnCache.has(table)) {
		const rows = await src`select column_name from information_schema.columns
			where table_schema = 'public' and table_name = ${table} order by ordinal_position`;
		columnCache.set(
			table,
			rows.map((r) => r.column_name as string),
		);
	}
	return columnCache.get(table) as string[];
}
const exists = async (table: string) => (await columns(table)).length > 0;

/** Strapi component tables: "deneme.soru" → components_deneme_soru (from the uid's parts). */
const componentTables = new Map<string, string>();
async function componentTable(uid: string) {
	if (componentTables.has(uid)) return componentTables.get(uid) as string;
	const [category, name] = uid.split(".");
	const candidates = [
		`components_${snake(category)}_${snake(name)}s`,
		`components_${snake(category)}_${snake(name)}`,
	];
	for (const table of candidates) {
		if (await exists(table)) {
			componentTables.set(uid, table);
			return table;
		}
	}
	// Irregular plurals (e.g. "seos"): look the table up by prefix.
	const [row] =
		await src`select table_name from information_schema.tables where table_schema = 'public'
		and table_name like ${`components_${snake(category)}_${snake(name)}%`} and table_name not like '%\\_cmps'
		and table_name not like '%\\_lnk' order by length(table_name) limit 1`;
	if (!row) throw new Error(`No table for component ${uid}`);
	componentTables.set(uid, row.table_name);
	return row.table_name as string;
}

/** Source and target id columns of a Strapi link table, plus its ordering column. */
async function linkColumns(table: string) {
	const cols = await columns(table);
	const ids = cols.filter((c) => c !== "id" && c.endsWith("_id"));
	const ord = cols.find((c) => c.endsWith("_ord") && !c.startsWith("inv_")) ?? null;
	return { source: ids[0], target: ids[1], ord };
}

// ─── Picking the row of each document ───────────────────────────────────────

/** Source row id → documentId, per content type (all rows, drafts included). */
const docOfRow = new Map<string, Map<number, string>>();
/** documentId → id of the taken row (that id is kept in the new database). */
const takenId = new Map<string, Map<string, number>>();
const takenRows = new Map<string, Row[]>();

async function pickRows(uid: string) {
	const type = uid === USER_UID ? null : types[uid];
	const table = sourceTable(uid);
	if (!(await exists(table))) {
		console.warn(`  (no source table ${table}, skipped)`);
		takenRows.set(uid, []);
		docOfRow.set(uid, new Map());
		takenId.set(uid, new Map());
		return;
	}
	const rows = await src`select * from ${src(table)} order by id`;
	const byDoc = new Map<string, Row>();
	const docs = new Map<number, string>();
	for (const row of rows) {
		const documentId = row.document_id ?? `row${row.id}`;
		docs.set(row.id, documentId);
		const current = byDoc.get(documentId);
		// Published row wins; for types without draft & publish every row is its own document.
		if (!current || (type?.draftAndPublish && row.published_at && !current.published_at))
			byDoc.set(documentId, row);
	}
	docOfRow.set(uid, docs);
	takenRows.set(uid, [...byDoc.values()]);
	takenId.set(uid, new Map([...byDoc].map(([doc, row]) => [doc, row.id as number])));
}

/** Maps a source row id of `uid` (draft or published) to the id kept in the new database. */
function resolve(uid: string, sourceId: number | null | undefined) {
	if (sourceId == null) return null;
	const doc = docOfRow.get(uid)?.get(sourceId);
	return doc ? (takenId.get(uid)?.get(doc) ?? null) : null;
}

// ─── Media and components ────────────────────────────────────────────────────

const fileCache = new Map<number, Row>();
async function loadFiles() {
	if (!(await exists("files"))) return;
	for (const f of await src`select * from files`) fileCache.set(f.id, f);
}

function fileJson(f: Row) {
	return {
		id: f.id,
		documentId: f.document_id,
		name: f.name,
		alternativeText: f.alternative_text,
		caption: f.caption,
		width: f.width,
		height: f.height,
		formats: f.formats,
		hash: f.hash,
		ext: f.ext,
		mime: f.mime,
		size: f.size == null ? null : Number(f.size),
		url: f.url,
		previewUrl: f.preview_url,
		provider: f.provider,
		provider_metadata: f.provider_metadata,
	};
}

let mediaLinks: Row[] = [];
function media(relatedType: string, relatedId: number, field: string, multiple: boolean) {
	const links = mediaLinks
		.filter(
			(l) => l.related_type === relatedType && l.related_id === relatedId && l.field === field,
		)
		.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
	const files = links
		.map((l) => fileCache.get(l.file_id))
		.filter(Boolean)
		.map((f) => fileJson(f as Row));
	return multiple ? files : (files[0] ?? null);
}

async function componentValue(uid: string, cmpId: number): Promise<Row | null> {
	const def = components[uid];
	const table = await componentTable(uid);
	const [row] = await src`select * from ${src(table)} where id = ${cmpId}`;
	if (!row || !def) return null;
	const out: Row = { id: row.id };
	await inTurn(def.fields, async (field) => {
		out[field.name] = await fieldValue(uid, table, row, field, true);
	});
	return out;
}

/** The components of a component field as JSON: a list when repeatable, else one or null. */
async function componentField(ownerTable: string, row: Row, field: Field) {
	const cmps = `${ownerTable}_cmps`;
	if (!(await exists(cmps))) return field.repeatable ? [] : null;
	const links = await src`select cmp_id, component_type from ${src(cmps)}
			where entity_id = ${row.id} and field = ${field.name} order by "order", id`;
	const values: Row[] = [];
	await inTurn(links, async (link) => {
		const value = await componentValue(link.component_type, link.cmp_id);
		if (value) values.push(value);
	});
	return field.repeatable ? values : (values[0] ?? null);
}

/** Relation inside a component: stored as the target's documentId (or a list of them). */
async function componentRelation(ownerTable: string, row: Row, field: Field) {
	const lnk = `${ownerTable}_${snake(field.name)}_lnk`;
	if (!(await exists(lnk))) return null;
	const { source, target, ord } = await linkColumns(lnk);
	const links =
		await src`select ${src(target)} as t from ${src(lnk)} where ${src(source)} = ${row.id}
			order by ${ord ? src(ord) : src("id")}`;
	const docs = links.map((l) => docOfRow.get(field.target as string)?.get(l.t)).filter(Boolean);
	return field.relation === "manyToMany" || field.relation === "oneToMany"
		? docs
		: (docs[0] ?? null);
}

async function fieldValue(
	ownerUid: string,
	ownerTable: string,
	row: Row,
	field: Field,
	inComponent: boolean,
): Promise<unknown> {
	if (field.type === "media") return media(ownerUid, row.id, field.name, Boolean(field.multiple));
	if (field.type === "component") return componentField(ownerTable, row, field);
	if (field.type === "relation" && inComponent) return componentRelation(ownerTable, row, field);
	const column = field.column ?? snake(field.name);
	const value = row[column];
	return value === undefined ? null : value;
}

// ─── Main ────────────────────────────────────────────────────────────────────

type Insert = { table: string; rows: Row[]; joins: { table: string; rows: Row[] }[] };

/** Ids kept in the new database of what a row's relation points to, in order; null without a link table. */
async function relationTargets(srcTable: string, row: Row, field: Field) {
	const lnk = `${srcTable}_${snake(field.name)}_lnk`;
	if (!(await exists(lnk))) return null;
	const { source, target, ord } = await linkColumns(lnk);
	const links =
		await src`select ${src(target)} as t from ${src(lnk)} where ${src(source)} = ${row.id}
			order by ${ord ? src(ord) : src("id")}`;
	return [
		...new Set(links.map((l) => resolve(field.target as string, l.t)).filter((v) => v != null)),
	] as number[];
}

/** A relation of a row: a foreign key column of `out`, or rows for the field's join table. */
async function setRelation(
	out: Row,
	joins: Map<string, Row[]>,
	srcTable: string,
	row: Row,
	field: Field,
) {
	if (field.storage === "inverse") return;
	const targets = await relationTargets(srcTable, row, field);
	if (!targets) return;
	if (field.storage === "column") out[field.column as string] = targets[0] ?? null;
	else {
		const list = joins.get(field.joinTable as string) ?? [];
		for (const [position, t] of targets.entries()) {
			list.push({ source_id: row.id, target_id: t, position });
		}
		joins.set(field.joinTable as string, list);
	}
}

/** Any other field of a row, into its column of `out`. */
async function setColumn(out: Row, uid: string, srcTable: string, row: Row, field: Field) {
	let value = await fieldValue(uid, srcTable, row, field, false);
	if (["media", "component", "json", "blocks"].includes(field.type) && value != null)
		value = dst.json(value as never);
	if (field.type === "password") value = row.password ?? null;
	out[field.column as string] = value;
}

/** A taken row as it goes into the new schema; rows for join tables are added to `joins`. */
async function targetRow(uid: string, row: Row, joins: Map<string, Row[]>) {
	const type = types[uid];
	const srcTable = sourceTable(uid);
	const out: Row = {
		id: row.id,
		document_id: row.document_id ?? undefined,
		created_at: row.created_at ?? new Date(),
		updated_at: row.updated_at ?? row.created_at ?? new Date(),
	};
	if (type.draftAndPublish) out.published_at = row.published_at ?? null;
	await inTurn(type.fields, (field) =>
		field.type === "relation"
			? setRelation(out, joins, srcTable, row, field)
			: setColumn(out, uid, srcTable, row, field),
	);
	return out;
}

/** Transforms the taken rows of one content type and prints how many there are. */
async function transformType(uid: string): Promise<Insert> {
	const table = types[uid].table;
	const rows: Row[] = [];
	const joins = new Map<string, Row[]>();
	await inTurn(takenRows.get(uid) ?? [], async (row) => {
		rows.push(await targetRow(uid, row, joins));
	});
	const joinCounts = [...joins].map(([t, r]) => `, ${t}: ${r.length}`).join("");
	console.log(`  ${table.padEnd(28)} ${String(rows.length).padStart(5)} rows${joinCounts}`);
	return { table, rows, joins: [...joins].map(([t, r]) => ({ table: t, rows: r })) };
}

async function recreateSchema() {
	console.log("Recreating the schema…");
	const tables = Object.values(types).map((t) => t.table);
	const joinTables = Object.values(types).flatMap((t) =>
		t.fields.filter((f) => f.joinTable).map((f) => f.joinTable as string),
	);
	await dst.unsafe(
		`drop table if exists ${[...joinTables, "quiz_pdfs", "deneme_pdfs", "files", ...tables].join(", ")} cascade`,
	);
	const schema = readFileSync(
		path.join(import.meta.dirname, "../../src/server/db/schema.sql"),
		"utf8",
	);
	await dst.unsafe(schema);
}

/** A row without a document_id key when it has none, so the column's default applies. */
function withoutMissingDocumentId(row: Row) {
	const clean: Row = { ...row };
	if (clean.document_id === undefined) delete clean.document_id;
	return clean;
}

async function writeTable(tx: postgres.TransactionSql, table: string, rows: Row[]) {
	await tx`delete from ${tx(table)}`;
	await inTurn(chunksOf(rows, 200), async (chunk) => {
		await tx`insert into ${tx(table)} ${tx(chunk.map(withoutMissingDocumentId))}`;
	});
}

/** The upload library, ids kept: content JSON and the question-writer API refer to them. */
async function writeFiles(tx: postgres.TransactionSql) {
	await tx`delete from files`;
	const files = [...fileCache.values()].map((f) => ({
		id: f.id,
		document_id: f.document_id ?? undefined,
		name: f.name,
		alternative_text: f.alternative_text,
		caption: f.caption,
		width: f.width,
		height: f.height,
		formats: f.formats ? tx.json(f.formats) : null,
		hash: f.hash,
		ext: f.ext,
		mime: f.mime,
		size: f.size == null ? null : Number(f.size),
		url: f.url,
		preview_url: f.preview_url,
		provider: f.provider,
		provider_metadata: f.provider_metadata ? tx.json(f.provider_metadata) : null,
		created_at: f.created_at ?? new Date(),
		updated_at: f.updated_at ?? new Date(),
	}));
	await inTurn(chunksOf(files, 200), async (chunk) => {
		await tx`insert into files ${tx(chunk.map(withoutMissingDocumentId))}`;
	});
	await tx.unsafe(
		`select setval(pg_get_serial_sequence('files', 'id'), coalesce((select max(id) from files), 0) + 1, false)`,
	);
}

async function writeJoin(tx: postgres.TransactionSql, join: { table: string; rows: Row[] }) {
	await tx`delete from ${tx(join.table)}`;
	await inTurn(chunksOf(join.rows, 500), async (chunk) => {
		await tx`insert into ${tx(join.table)} ${tx(chunk)} on conflict do nothing`;
	});
}

async function writeAll(tx: postgres.TransactionSql, inserts: Insert[]) {
	// Foreign keys are checked at the end, so tables can be filled in any order.
	await tx`set constraints all deferred`;
	await inTurn(inserts, ({ table, rows }) => writeTable(tx, table, rows));
	await writeFiles(tx);
	await inTurn(
		inserts.flatMap((insert) => insert.joins),
		(join) => writeJoin(tx, join),
	);
	// Continue numbering after the imported ids.
	await inTurn(inserts, async ({ table }) => {
		await tx.unsafe(
			`select setval(pg_get_serial_sequence('${table}', 'id'), coalesce((select max(id) from ${table}), 0) + 1, false)`,
		);
	});
}

async function main() {
	const uids = [USER_UID, ...Object.keys(types).filter((u) => u !== USER_UID)];
	console.log(`Reading ${uids.length} content types from the Strapi database…`);
	await inTurn(uids, pickRows);
	await loadFiles();
	if (await exists("files_related_mph"))
		mediaLinks = [...(await src`select * from files_related_mph`)];

	const inserts: Insert[] = [];
	await inTurn(uids, async (uid) => {
		inserts.push(await transformType(uid));
	});

	console.log(`  ${"files".padEnd(28)} ${String(fileCache.size).padStart(5)} rows`);
	if (DRY) {
		console.log("Dry run: nothing written.");
		return;
	}

	if (RESET) await recreateSchema();

	console.log("Writing…");
	await dst.begin((tx) => writeAll(tx, inserts));
	console.log("Done.");
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(async () => {
		await src.end();
		await dst.end();
	});
