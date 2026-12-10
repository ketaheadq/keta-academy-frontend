import { contentType } from "@/server/content/repo";
import {
	COLLECTIONS,
	createDoc,
	deleteDoc,
	getOne,
	guard,
	handle,
	list,
	listFiles,
	parseQuery,
	updateDoc,
} from "@/server/content-api";
import { body, error, json } from "@/server/http";
import { storeFile } from "@/server/media";

export const runtime = "nodejs";

type Params = { params: Promise<{ path: string[] }> };

/** Content API for scripts and skills; see src/server/content-api.ts. */
async function target(request: Request, { params }: Params) {
	const denied = guard(request);
	if (denied) return { denied };
	const [collection, documentId = null, ...rest] = (await params).path;
	const uid = COLLECTIONS[collection];
	if (!uid || rest.length) return { denied: error(404, "Not Found") };
	return {
		uid,
		documentId,
		q: parseQuery(new URL(request.url).searchParams),
		single: contentType(uid).kind === "singleType",
	};
}

export async function GET(request: Request, context: Params) {
	if ((await context.params).path.join("/") === "upload/files") {
		const denied = guard(request);
		return denied ?? handle(() => listFiles(parseQuery(new URL(request.url).searchParams)));
	}
	const t = await target(request, context);
	if (t.denied) return t.denied;
	return handle(() =>
		t.documentId || t.single ? getOne(t.uid, t.documentId, t.q) : list(t.uid, t.q),
	);
}

export async function POST(request: Request, context: Params) {
	const [first] = (await context.params).path;
	if (first === "upload") return upload(request);
	const t = await target(request, context);
	if (t.denied) return t.denied;
	if (t.single) return error(405, "Use PUT for a single type");
	return handle(async () => createDoc(t.uid, await body(request), t.q));
}

export async function PUT(request: Request, context: Params) {
	const t = await target(request, context);
	if (t.denied) return t.denied;
	if (!t.documentId && !t.single) return error(405, "PUT needs a documentId");
	return handle(async () => updateDoc(t.uid, t.documentId, await body(request), t.q));
}

export async function DELETE(request: Request, context: Params) {
	const t = await target(request, context);
	if (t.denied) return t.denied;
	if (!t.documentId) return error(405, "DELETE needs a documentId");
	return handle(() => deleteDoc(t.uid, t.documentId as string));
}

/** POST /api/icerik/upload (Strapi's /api/upload): `files` (one or more) and optional `fileInfo` JSON. */
async function upload(request: Request) {
	const { guard: check } = await import("@/server/content-api");
	const denied = check(request);
	if (denied) return denied;
	const form = await request.formData();
	const files = form.getAll("files").filter((f): f is File => f instanceof File);
	if (!files.length) return error(400, "`files` alanında dosya gönderin (multipart/form-data)");
	let info: Record<string, unknown> = {};
	try {
		info = JSON.parse(String(form.get("fileInfo") ?? "{}"));
	} catch {}
	const stored = [];
	for (const file of files) {
		const buffer = Buffer.from(await file.arrayBuffer());
		let size: { width?: number; height?: number } = {};
		if (file.type.startsWith("image/")) {
			try {
				const sharp = (await import("sharp")).default;
				const meta = await sharp(buffer).metadata();
				size = { width: meta.width, height: meta.height };
			} catch {}
		}
		stored.push(
			await storeFile({
				buffer,
				name: (info.name as string) || file.name,
				fileName: file.name,
				mime: file.type,
				alternativeText: (info.alternativeText as string) ?? null,
				caption: (info.caption as string) ?? null,
				...size,
			}),
		);
	}
	return json(stored);
}
