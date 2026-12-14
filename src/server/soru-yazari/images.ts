import "server-only";
import { join } from "node:path";
import { storeFile } from "@/server/media";

/**
 * Question images from the agent. Anything sharp can read (SVG, PNG, JPEG, WebP) is stored as
 * PNG or JPEG, because the report PDF (pdfkit) can only draw those two. SVG is rasterised at
 * twice its size so lines and text stay sharp; very large images are scaled down.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** Longest side of a stored image; enough for a full-width question figure on a retina screen. */
const MAX_SIDE = 1600;
/** SVG rasterisation density (96 dpi = 1×). */
const SVG_DENSITY = 192;

export async function storeImage(file: File, alt: string) {
	if (file.size > MAX_UPLOAD_BYTES)
		throw new Error(`Görsel en fazla ${MAX_UPLOAD_BYTES / 1024 / 1024} MB olabilir`);
	// Without a font, SVG text comes out as empty boxes. Must be set before sharp first draws text.
	if (process.env.VERCEL)
		process.env.FONTCONFIG_FILE ??= join(process.cwd(), "assets/fonts/fonts.conf");
	const sharp = (await import("sharp")).default;
	const input = Buffer.from(await file.arrayBuffer());
	const isSvg =
		/\.svg$/i.test(file.name) ||
		/svg/.test(file.type) ||
		/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(input.subarray(0, 512).toString("utf8"));
	let image = isSvg ? sharp(input, { density: SVG_DENSITY }) : sharp(input);
	let format: string | undefined;
	try {
		format = (await image.metadata()).format;
	} catch {
		throw new Error("Dosya okunamadı: SVG, PNG, JPEG veya WebP gönderin");
	}
	if (!format || !["svg", "png", "jpeg", "webp"].includes(format)) {
		throw new Error(
			`Desteklenmeyen biçim (${format ?? "bilinmiyor"}): SVG, PNG, JPEG veya WebP gönderin`,
		);
	}
	image = image.resize({
		width: MAX_SIDE,
		height: MAX_SIDE,
		fit: "inside",
		withoutEnlargement: true,
	});
	const asJpeg = format === "jpeg";
	// SVGs usually have a transparent background; flatten them on white so they read on any page.
	const png = () =>
		(isSvg ? image.flatten({ background: "#ffffff" }) : image).png({ compressionLevel: 9 });
	const encoded = asJpeg ? image.jpeg({ quality: 88 }) : png();
	const output = await encoded.toBuffer({ resolveWithObject: true });
	const ext = asJpeg ? "jpg" : "png";
	const base =
		file.name
			.replace(/\.[a-z0-9]+$/i, "")
			.replace(/[^\w.-]+/g, "-")
			.slice(0, 60) || "soru-gorseli";
	const stored = await storeFile({
		buffer: output.data,
		name: `${base}.${ext}`,
		mime: asJpeg ? "image/jpeg" : "image/png",
		alternativeText: alt || null,
		width: output.info.width,
		height: output.info.height,
	});
	return {
		id: stored.id,
		url: stored.url,
		alt: stored.alternativeText ?? "",
		width: output.info.width,
		height: output.info.height,
		bicim: ext,
	};
}
