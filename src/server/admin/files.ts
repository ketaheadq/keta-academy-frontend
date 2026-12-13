import "server-only";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES } from "@/server/content/model";
import type { ContentType } from "@/server/content/types";
import { containsPattern, db } from "@/server/db";
import { cloudinarySignature, fileJson } from "@/server/media";
import { adminTypeByUid } from "./catalog";
import { titleOf } from "./data";
import { requireAdmin } from "./session";

/** The admin panel's file library: uploaded files, where each one is used, and deleting them. */

const PAGE_SIZE = 48;

export type Usage = { key: string; label: string; id: number; title: string };

/** Columns that can hold a file's URL: media, components (SEO images, question figures), rich text. */
const FILE_COLUMNS = Object.entries(CONTENT_TYPES as Record<string, ContentType>)
	.map(([uid, type]) => ({
		uid,
		table: type.table,
		columns: type.fields
			.filter((f) => ["media", "component", "blocks"].includes(f.type))
			.map((f) => f.column as string),
	}))
	.filter((t) => t.columns.length);

/** The documents of one content type whose file columns contain one of the URLs. */
async function usagesIn(
	entry: (typeof FILE_COLUMNS)[number],
	urls: string[],
	patterns: string[],
): Promise<[url: string, usage: Usage][]> {
	const type = adminTypeByUid(entry.uid);
	if (!type) return [];
	const sql = db();
	const [first, ...others] = entry.columns.map((c) => sql`coalesce(${sql(c)}::text, '')`);
	const text = others.reduce((a, b) => sql`${a} || ${b}`, first);
	const rows =
		await sql`select *, ${text} as _files from ${sql(entry.table)} where ${text} like any(${patterns})`;
	const found: [string, Usage][] = [];
	for (const row of rows) {
		for (const url of urls) {
			if (String(row._files).includes(url))
				found.push([
					url,
					{ key: type.key, label: type.label, id: row.id, title: titleOf(type, row) },
				]);
		}
	}
	return found;
}

/** For each URL, the documents whose media, components or rich text contain it. */
export async function usagesOf(urls: string[]): Promise<Map<string, Usage[]>> {
	if (!urls.length) return new Map();
	const result = new Map<string, Usage[]>(urls.map((u) => [u, []]));
	// Escaped for LIKE: a URL's own %, _ and \ must match themselves.
	const patterns = urls.map((u) => {
		const escaped = u.replace(/[\\%_]/g, String.raw`\$&`);
		return `%${escaped}%`;
	});
	// One query per content type, at once; the lists keep the content types' order.
	const perType = await Promise.all(FILE_COLUMNS.map((entry) => usagesIn(entry, urls, patterns)));
	for (const [url, usage] of perType.flat()) result.get(url)?.push(usage);
	return result;
}

export async function listFiles({ q, page = 1 }: { q?: string; page?: number }) {
	await requireAdmin();
	const sql = db();
	const text = q?.trim();
	const like = containsPattern(text ?? "");
	const search = text
		? sql`where name ilike ${like} or alternative_text ilike ${like} or url ilike ${like}`
		: sql``;
	const rows = await sql`select * from files ${search} order by created_at desc, id desc
		limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`;
	const [{ n }] = await sql`select count(*)::int as n from files ${search}`;
	const files = rows.map((r) => ({
		...fileJson(r),
		createdAt: new Date(r.created_at).toISOString(),
	}));
	const usages = await usagesOf(files.map((f) => f.url));
	return {
		total: n as number,
		pages: Math.max(1, Math.ceil((n as number) / PAGE_SIZE)),
		files: files.map((f) => ({ ...f, usages: usages.get(f.url) ?? [] })),
	};
}

/** Removes the file from Cloudinary (or public/uploads) and from the library. */
export async function deleteFile(id: number): Promise<{ ok: boolean; error?: string }> {
	const sql = db();
	const [row] = await sql`select * from files where id = ${id}`;
	if (!row) return { ok: true };
	const used = (await usagesOf([row.url])).get(row.url) ?? [];
	if (used.length)
		return {
			ok: false,
			error: `Bu dosya ${used.length} içerikte kullanılıyor; önce oradan kaldırın.`,
		};

	if (row.provider === "cloudinary" && row.provider_metadata?.public_id) {
		const cloud = process.env.CLOUDINARY_CLOUD_NAME;
		const key = process.env.CLOUDINARY_API_KEY;
		const secret = process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_ENCRYPTION_KEY;
		if (!cloud || !key || !secret)
			return { ok: false, error: "Cloudinary ayarları eksik; dosya silinemedi." };
		const publicId = String(row.provider_metadata.public_id);
		const resourceType = String(row.provider_metadata.resource_type || "image");
		const timestamp = Math.floor(Date.now() / 1000).toString();
		const signature = cloudinarySignature({ public_id: publicId, timestamp }, secret);
		const body = new URLSearchParams({ public_id: publicId, timestamp, api_key: key, signature });
		const response = await fetch(
			`https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/destroy`,
			{ method: "POST", body },
		);
		const result = await response.json().catch(() => ({}));
		if (!response.ok || (result.result !== "ok" && result.result !== "not found")) {
			return {
				ok: false,
				error: `Cloudinary dosyayı silmedi: ${result?.error?.message ?? result.result ?? response.status}`,
			};
		}
	} else if (row.provider === "local" && String(row.url).startsWith("/uploads/")) {
		await unlink(path.join(process.cwd(), "public", String(row.url))).catch(() => undefined);
	}
	await sql`delete from files where id = ${id}`;
	return { ok: true };
}
