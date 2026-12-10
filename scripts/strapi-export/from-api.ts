/**
 * Copies a live Strapi's content into the site's schema through Strapi's REST API, for when
 * the Strapi database itself can't be reached. Use export.ts when it can: the API leaves out
 * private fields.
 *
 *   STRAPI_API_URL=https://admin.ketalearn.cloud  STRAPI_API_TOKEN=…  SORU_YAZARI_TOKEN=…  \
 *   STRAPI_SCHEMAS=../keta-academy-strapi  DATABASE_URL=postgres://…  \
 *     node scripts/strapi-export/from-api.ts [--reset]
 *
 * What the API cannot give, and so is missing after this import:
 * - quiz answer keys and explanations (private fields): imported quizzes can't be scored;
 * - members' passwords (they can sign in with Google, or get a new password in /admin);
 * - exam results, report requests, contact messages, progress and reviews (no REST routes).
 * Mock exams come complete (answer key and solutions) from the question-writer API when
 * SORU_YAZARI_TOKEN is set.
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
// biome-ignore lint/suspicious/noExplicitAny: API JSON
type Json = any;

const env = (name: string, fallback?: string) => {
	const value = process.env[name] ?? fallback;
	if (!value) {
		console.error(`${name} is not set`);
		process.exit(1);
	}
	return value;
};
const API = env("STRAPI_API_URL", "https://admin.ketalearn.cloud").replace(/\/$/, "");
const TOKEN = env("STRAPI_API_TOKEN");
const SORU_TOKEN = process.env.SORU_YAZARI_TOKEN ?? "";
const SCHEMAS = env("STRAPI_SCHEMAS", "../keta-academy-strapi");
const RESET = process.argv.includes("--reset");
/** Supabase and other hosted databases need TLS; a local Docker Postgres does not. */
const tls = (url: string) => (/localhost|127\.0\.0\.1/.test(url) ? false : ("require" as const));
const dst = postgres(env("DATABASE_URL"), {
	ssl: tls(env("DATABASE_URL")),
	prepare: false,
	max: 4,
	onnotice: () => {},
	transform: { undefined: null },
});

const USER_UID = "plugin::users-permissions.user";
const types = CONTENT_TYPES as unknown as Record<string, Type>;
const components = COMPONENTS as unknown as Record<string, { fields: readonly Field[] }>;

/** REST collection name of each type (the schema's pluralName / singularName). */
function restPath(uid: string) {
	const name = uid.split(".").pop() as string;
	const schema = JSON.parse(
		readFileSync(path.join(SCHEMAS, `src/api/${name}/content-types/${name}/schema.json`), "utf8"),
	);
	return schema.kind === "singleType" ? schema.info.singularName : schema.info.pluralName;
}

const AUTH_HEADERS: Record<string, string> = { Authorization: `Bearer ${TOKEN}` };

async function get(pathAndQuery: string, headers = AUTH_HEADERS) {
	for (let attempt = 0; attempt < 4; attempt++) {
		const response = await fetch(`${API}/api/${pathAndQuery}`, { headers });
		if (response.ok) return response.json();
		if (response.status === 404 || response.status === 403) return null;
		await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
	}
	throw new Error(`GET ${pathAndQuery} failed`);
}

/** populate query for a type: relations (documentId only), media, components with what is inside them. */
function populateFor(fields: readonly Field[], prefix: string): string[] {
	const parts: string[] = [];
	for (const field of fields) {
		const key = `${prefix}[${field.name}]`;
		if (field.type === "relation") {
			if (field.storage === "inverse") continue;
			parts.push(`${key}[fields][0]=documentId`);
		} else if (field.type === "media") parts.push(`${key}=true`);
		else if (field.type === "component") {
			const inner = populateFor(
				components[field.component as string]?.fields ?? [],
				`${key}[populate]`,
			);
			parts.push(...(inner.length ? inner : [`${key}=true`]));
		}
	}
	return parts;
}

async function fetchAll(uid: string, status: "draft" | "published") {
	const type = types[uid];
	const populate = populateFor(type.fields, "populate").join("&");
	const base = restPath(uid);
	if (type.kind === "singleType") {
		const body = await get(`${base}?status=${status}${populate ? `&${populate}` : ""}`);
		return body?.data ? [body.data] : [];
	}
	const out: Json[] = [];
	for (let page = 1; ; page++) {
		const body = await get(
			`${base}?status=${status}&pagination[page]=${page}&pagination[pageSize]=100${populate ? `&${populate}` : ""}`,
		);
		if (!body) return out;
		out.push(...body.data);
		if (page >= (body.meta?.pagination?.pageCount ?? 1)) return out;
	}
}

/** documentId → id kept in the new database, per type. */
const idOf = new Map<string, Map<string, number>>();
const docsOf = new Map<string, Json[]>();

function mediaValue(value: Json) {
	if (!value) return null;
	const one = (f: Json) => ({
		id: f.id,
		documentId: f.documentId,
		name: f.name,
		alternativeText: f.alternativeText ?? null,
		caption: f.caption ?? null,
		width: f.width ?? null,
		height: f.height ?? null,
		formats: f.formats ?? null,
		hash: f.hash,
		ext: f.ext,
		mime: f.mime,
		size: f.size ?? null,
		url: f.url,
		previewUrl: f.previewUrl ?? null,
		provider: f.provider,
		provider_metadata: f.provider_metadata ?? null,
	});
	return Array.isArray(value) ? value.map(one) : one(value);
}

const files = new Map<number, Json>();
function collectFiles(value: Json) {
	if (!value || typeof value !== "object") return;
	if (Array.isArray(value)) {
		for (const v of value) collectFiles(v);
		return;
	}
	if (typeof value.url === "string" && typeof value.mime === "string" && Number.isInteger(value.id))
		files.set(value.id, value);
	for (const v of Object.values(value)) collectFiles(v);
}

/** A component value as stored: nested media as file JSON, a relation as the target's documentId. */
function componentValue(value: Json, uid: string): Json {
	if (value == null) return null;
	if (Array.isArray(value)) return value.map((v) => componentValue(v, uid));
	const def = components[uid];
	const out: Json = { id: value.id };
	for (const field of def?.fields ?? []) {
		const v = value[field.name];
		if (field.type === "media") out[field.name] = mediaValue(v);
		else if (field.type === "component")
			out[field.name] = componentValue(v, field.component as string);
		else if (field.type === "relation")
			out[field.name] = Array.isArray(v)
				? v.map((x: Json) => x.documentId)
				: (v?.documentId ?? null);
		else out[field.name] = v ?? null;
	}
	return out;
}

async function main() {
	// Mock exams have no REST collection (their custom list has no answer key): they come from the question-writer API below.
	const uids = Object.keys(types).filter((u) => u !== USER_UID && u !== "api::deneme.deneme");
	console.log(`Reading from ${API}…`);
	for (const uid of uids) {
		const type = types[uid];
		let docs: Json[];
		try {
			if (!type.draftAndPublish) {
				// Relations to unpublished documents only come back with status=draft: fill them in from there.
				const [published, drafts] = await Promise.all([
					fetchAll(uid, "published"),
					fetchAll(uid, "draft"),
				]);
				const draftOf = new Map(drafts.map((d) => [d.documentId, d]));
				docs = published.map((doc) => {
					const draft = draftOf.get(doc.documentId);
					if (!draft) return doc;
					const merged = { ...doc };
					for (const f of type.fields) {
						if (f.type !== "relation") continue;
						const empty =
							merged[f.name] == null || (Array.isArray(merged[f.name]) && !merged[f.name].length);
						if (empty && draft[f.name] != null) merged[f.name] = draft[f.name];
					}
					return merged;
				});
			} else {
				const [published, drafts] = await Promise.all([
					fetchAll(uid, "published"),
					fetchAll(uid, "draft"),
				]);
				const live = new Map(published.map((d) => [d.documentId, d]));
				// The published version wins; documents only in draft come in unpublished.
				docs = drafts.map((d) => live.get(d.documentId) ?? { ...d, publishedAt: null });
				for (const p of published)
					if (!docs.some((d) => d.documentId === p.documentId)) docs.push(p);
			}
		} catch {
			docs = [];
		}
		docsOf.set(uid, docs);
		idOf.set(uid, new Map(docs.map((d) => [d.documentId, d.id])));
		console.log(`  ${type.table.padEnd(28)} ${String(docs.length).padStart(5)}`);
	}

	// Members: everything but the password hash.
	const users: Json[] = [];
	for (let start = 0; ; start += 100) {
		const page = (await get(`users?start=${start}&limit=100`)) ?? [];
		users.push(...page);
		if (page.length < 100) break;
	}
	idOf.set(USER_UID, new Map(users.map((u) => [u.documentId, u.id])));
	console.log(`  ${"users".padEnd(28)} ${String(users.length).padStart(5)}`);

	// Mock exams with answer key and solutions, from the question-writer API.
	const exams: Json[] = [];
	if (SORU_TOKEN) {
		const list = await get("soru-yazari/denemeler", { "x-soru-yazari-token": SORU_TOKEN });
		for (const d of list?.denemeler ?? []) {
			const exam = await get(`soru-yazari/denemeler/${d.documentId}`, {
				"x-soru-yazari-token": SORU_TOKEN,
			});
			if (exam) exams.push(exam);
		}
		console.log(`  ${"denemeler (soru yazarı)".padEnd(28)} ${String(exams.length).padStart(5)}`);
	}

	if (RESET) {
		console.log("Recreating the schema…");
		const tables = Object.values(types).map((t) => t.table);
		const joinTables = Object.values(types).flatMap((t) =>
			t.fields.filter((f) => f.joinTable).map((f) => f.joinTable as string),
		);
		await dst.unsafe(
			`drop table if exists ${[...joinTables, "quiz_pdfs", "deneme_pdfs", "files", ...tables].join(", ")} cascade`,
		);
		await dst.unsafe(
			readFileSync(path.join(import.meta.dirname, "../../src/server/db/schema.sql"), "utf8"),
		);
	}

	console.log("Writing…");
	await dst.begin(async (tx) => {
		for (const t of Object.values(types)) await tx`delete from ${tx(t.table)}`;
		await tx`delete from files`;

		await insert(
			tx,
			"users",
			users.map((u) => ({
				id: u.id,
				document_id: u.documentId,
				username: u.username,
				email: u.email,
				provider: u.provider,
				password: null,
				confirmed: u.confirmed ?? true,
				blocked: u.blocked ?? false,
				sinif: u.sinif ?? null,
				hedef: u.hedef ?? null,
				onay_surumu: u.onaySurumu ?? null,
				onay_tarihi: u.onayTarihi ?? null,
				created_at: u.createdAt,
				updated_at: u.updatedAt,
			})),
		);

		for (const uid of uids) {
			const type = types[uid];
			const rows: Json[] = [];
			const joins = new Map<string, Json[]>();
			for (const doc of docsOf.get(uid) ?? []) {
				collectFiles(doc);
				const row: Json = {
					id: doc.id,
					document_id: doc.documentId,
					created_at: doc.createdAt,
					updated_at: doc.updatedAt,
				};
				if (type.draftAndPublish) row.published_at = doc.publishedAt ?? null;
				for (const field of type.fields) {
					const v = doc[field.name];
					if (field.type === "relation") {
						if (field.storage === "inverse") continue;
						const ids = (Array.isArray(v) ? v : v ? [v] : [])
							.map((x: Json) => idOf.get(field.target as string)?.get(x.documentId))
							.filter((x: number | undefined) => x != null);
						if (field.storage === "column") row[field.column as string] = ids[0] ?? null;
						else {
							const list = joins.get(field.joinTable as string) ?? [];
							for (const [position, target] of [...new Set(ids)].entries())
								list.push({ source_id: doc.id, target_id: target, position });
							joins.set(field.joinTable as string, list);
						}
						continue;
					}
					let value = v ?? null;
					if (field.type === "media") value = mediaValue(v);
					if (field.type === "component") value = componentValue(v, field.component as string);
					if (["media", "component", "json", "blocks"].includes(field.type) && value != null)
						value = tx.json(value);
					row[field.column as string] = value;
				}
				rows.push(row);
			}
			await insert(tx, type.table, rows);
			for (const [table, list] of joins) await insert(tx, table, list);
		}

		// Exams: from the question-writer format back to the stored shape.
		const slugToId = async (table: string) =>
			new Map(
				(await tx`select id, slug, document_id from ${tx(table)}`).map((r) => [
					r.slug as string,
					r,
				]),
			);
		const grades = await slugToId("grades");
		const subjects = await slugToId("subjects");
		const topics = await slugToId("konular");
		const paragraphs = (text: string | null) =>
			text
				? String(text)
						.split(/\n+/)
						.filter((l) => l.trim())
						.map((l) => ({ type: "paragraph", children: [{ type: "text", text: l.trim() }] }))
				: null;
		const media = (info: Json) =>
			info
				? {
						id: info.id,
						url: info.url,
						alternativeText: info.alt || null,
						width: info.width,
						height: info.height,
					}
				: null;
		let examId = 1;
		for (const e of exams) {
			const [row] = await tx`insert into denemeler ${tx({
				document_id: e.documentId,
				baslik: e.baslik,
				slug: e.slug,
				aciklama: e.aciklama,
				sinav_turu: e.sinavTuru,
				sinif_id: grades.get(e.sinif)?.id ?? null,
				ders_id: subjects.get(e.ders)?.id ?? null,
				sure_dakika: e.sureDakika,
				one_cikan: Boolean(e.oneCikan),
				sorular: tx.json(
					e.sorular.map((q: Json, i: number) => ({
						id: i + 1,
						metin: paragraphs(q.metin),
						gorsel: media(q.gorselBilgi),
						secenekler: q.secenekler.map((o: Json, j: number) => ({
							id: j + 1,
							metin: o.metin,
							gorsel: media(o.gorselBilgi),
						})),
						dogruSecenek: q.dogruSecenek,
						zorluk: q.zorluk,
						konu: topics.get(q.konu)?.document_id ?? null,
						cozum: paragraphs(q.cozum),
					})),
				),
				seo: e.SEO ? tx.json(e.SEO) : null,
				published_at: e.yayinda ? new Date() : null,
			})} returning id`;
			examId = row.id;
			const konuIds = (e.konular ?? []).map((s: string) => topics.get(s)?.id).filter(Boolean);
			if (konuIds.length)
				await insert(
					tx,
					"denemeler_konular",
					konuIds.map((t: number, position: number) => ({
						source_id: row.id,
						target_id: t,
						position,
					})),
				);
		}
		void examId;

		await insert(
			tx,
			"files",
			[...files.values()].map((f) => ({
				id: f.id,
				document_id: f.documentId,
				name: f.name,
				alternative_text: f.alternativeText ?? null,
				width: f.width ?? null,
				height: f.height ?? null,
				formats: f.formats ? tx.json(f.formats) : null,
				hash: f.hash,
				ext: f.ext,
				mime: f.mime,
				size: f.size ?? null,
				url: f.url,
				provider: f.provider,
				provider_metadata: f.provider_metadata ? tx.json(f.provider_metadata) : null,
			})),
		);

		for (const table of ["users", "files", ...Object.values(types).map((t) => t.table)]) {
			await tx.unsafe(
				`select setval(pg_get_serial_sequence('${table}', 'id'), coalesce((select max(id) from ${table}), 0) + 1, false)`,
			);
		}
	});
	console.log(`  files                         ${files.size}`);
	console.log("Done.");
}

// biome-ignore lint/suspicious/noExplicitAny: transaction handle
async function insert(tx: any, table: string, rows: Json[]) {
	for (let i = 0; i < rows.length; i += 200) {
		const chunk = rows.slice(i, i + 200);
		if (chunk.length) await tx`insert into ${tx(table)} ${tx(chunk)} on conflict do nothing`;
	}
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => dst.end());
