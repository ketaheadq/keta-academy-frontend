import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/server/db";

/**
 * Signs a request to Cloudinary: its parameters in alphabetical order, then the account's secret.
 * SHA-1 is the algorithm Cloudinary checks signatures with; nothing of ours depends on it.
 */
export function cloudinarySignature(params: Record<string, string>, secret: string) {
	const names = Object.keys(params).sort((a, b) => (a < b ? -1 : 1));
	const text = names.map((name) => `${name}=${params[name]}`).join("&") + secret;
	return createHash("sha1").update(text).digest("hex"); // NOSONAR Cloudinary's own scheme
}

/**
 * Stores an uploaded file and records it in the `files` table. With Cloudinary configured
 * (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) the file goes there;
 * without it (local development only) it is written to public/uploads.
 * Returns the file as content stores it: { id, url, name, mime, size, width, height, … }.
 */
export async function storeFile(input: {
	buffer: Buffer;
	/** Name in the library. */
	name: string;
	/** The file's own name, when `name` is a title without an extension. */
	fileName?: string;
	mime: string;
	alternativeText?: string | null;
	caption?: string | null;
	width?: number;
	height?: number;
}) {
	const ext = path
		.extname(input.fileName ?? input.name)
		.toLowerCase()
		.replace(/[^.\w]/g, "");
	let url: string;
	let provider: string;
	let providerMetadata: Record<string, unknown> | null = null;
	let width = input.width;
	let height = input.height;

	const cloud = process.env.CLOUDINARY_CLOUD_NAME;
	const key = process.env.CLOUDINARY_API_KEY;
	const secret = process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_ENCRYPTION_KEY;
	if (cloud && key && secret) {
		const timestamp = Math.floor(Date.now() / 1000).toString();
		const folder = "ketalearn";
		const signature = cloudinarySignature({ folder, timestamp }, secret);
		const body = new FormData();
		body.set("file", new Blob([new Uint8Array(input.buffer)], { type: input.mime }), input.name);
		body.set("api_key", key);
		body.set("timestamp", timestamp);
		body.set("folder", folder);
		body.set("signature", signature);
		const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, {
			method: "POST",
			body,
		});
		const result = await response.json();
		if (!response.ok) throw new Error(result?.error?.message ?? "Cloudinary yüklemesi başarısız");
		url = result.secure_url;
		provider = "cloudinary";
		providerMetadata = { public_id: result.public_id, resource_type: result.resource_type };
		width = result.width ?? width;
		height = result.height ?? height;
	} else {
		if (process.env.NODE_ENV === "production")
			throw new Error("Cloudinary ayarları eksik; dosya yüklenemiyor");
		const fileName = `${randomBytes(8).toString("hex")}${ext}`;
		const dir = path.join(process.cwd(), "public", "uploads");
		await mkdir(dir, { recursive: true });
		await writeFile(path.join(dir, fileName), input.buffer);
		url = `/uploads/${fileName}`;
		provider = "local";
	}

	const sql = db();
	const [row] = await sql`insert into files ${sql({
		name: input.name,
		alternative_text: input.alternativeText ?? null,
		caption: input.caption ?? null,
		width: width ?? null,
		height: height ?? null,
		ext,
		mime: input.mime,
		size: Math.round((input.buffer.length / 1024) * 100) / 100,
		url,
		provider,
		provider_metadata: providerMetadata ? sql.json(providerMetadata as never) : null,
	})} returning *`;
	return fileJson(row);
}

// biome-ignore lint/suspicious/noExplicitAny: database row
export function fileJson(row: any) {
	return {
		id: row.id as number,
		documentId: row.document_id as string,
		name: row.name,
		alternativeText: row.alternative_text,
		caption: row.caption,
		width: row.width,
		height: row.height,
		formats: row.formats,
		hash: row.hash,
		ext: row.ext,
		mime: row.mime,
		size: row.size == null ? null : Number(row.size),
		url: row.url as string,
		previewUrl: row.preview_url,
		provider: row.provider,
		provider_metadata: row.provider_metadata,
	};
}
