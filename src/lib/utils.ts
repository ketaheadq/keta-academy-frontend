import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CmsBlock } from "./cms";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const normalizeTurkish = (str: string): string => {
	if (!str) return "";
	return str
		.toLowerCase()
		.replaceAll("ğ", "g")
		.replaceAll("ü", "u")
		.replaceAll("ş", "s")
		.replaceAll("ı", "i")
		.replaceAll("ö", "o")
		.replaceAll("ç", "c");
};

export const extractTextFromBlocks = (blocks: CmsBlock[]): string => {
	if (!blocks || !Array.isArray(blocks)) return "";

	// Image blocks carry no text; skip them so they don't leave empty paragraphs behind.
	return blocks
		.filter((block) => block.type !== "image")
		.map(
			(block) => block.children?.map((child) => ("text" in child ? child.text : "")).join("") || "",
		)
		.join("\n\n");
};

export function extractYouTubeVideoId(url: string): string | null {
	// Handle different YouTube URL formats
	const patterns = [
		// youtube.com/watch?v=VIDEO_ID
		/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
		// youtube.com/v/VIDEO_ID
		/youtube\.com\/v\/([^&\n?#]+)/,
		// youtube.com/embed/VIDEO_ID
		/youtube\.com\/embed\/([^&\n?#]+)/,
		// youtu.be/VIDEO_ID
		/youtu\.be\/([^&\n?#]+)/,
	];

	for (const pattern of patterns) {
		const match = pattern.exec(url);
		if (match?.[1]) {
			const videoId = match[1];
			return videoId;
		}
	}

	return null;
}

export function parseCSVLine(line: string): string[] | null {
	const result: string[] = [];
	let i = 0;
	let field = "";
	let inQuotes = false;

	while (i < line.length) {
		const char = line[i];

		if (inQuotes) {
			if (char === '"' && i + 1 < line.length && line[i + 1] === '"') {
				// Handle escaped quotes
				field += '"';
				i += 2;
			} else if (char === '"') {
				// End of quoted field
				inQuotes = false;
				i++;
			} else {
				field += char;
				i++;
			}
		} else if (char === '"') {
			// Start of quoted field
			inQuotes = true;
			i++;
		} else if (char === ",") {
			// End of field
			result.push(field.trim());
			field = "";
			i++;
		} else {
			field += char;
			i++;
		}
	}

	// Add the last field
	result.push(field.trim());

	return result;
}

/**
 * A dynamic route segment as stored in the database. Next.js hands non-ASCII segments over still
 * percent-encoded ("ders-kitapla%C4%B1r"), so the lookup must decode them first or the page 404s.
 */
export function decodeSlug(segment: string): string {
	try {
		return decodeURIComponent(segment);
	} catch {
		return segment;
	}
}

/** A copy of an object without some of its fields. */
export function omit<T extends object, K extends keyof T>(value: T, ...names: K[]): Omit<T, K> {
	const copy = { ...value };
	for (const name of names) delete copy[name];
	return copy;
}
