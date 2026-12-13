import "server-only";
import { db } from "@/server/db";

/**
 * Private HTML documents shown inside the admin panel, such as the marketing report. They live
 * in the database (table yonetim_belgeleri) because this repository is public and they hold
 * notes that must not be: nothing here may be written to the repository or to public/.
 *
 * The table is created on the first upload if it is missing, so a deployment needs no manual
 * step; migrations/2026-12-13-yonetim-belgeleri.sql holds the same statement.
 */

export const DOCUMENT_KEYS = ["marketing-overview"] as const;
export type DocumentKey = (typeof DOCUMENT_KEYS)[number];

export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

export function isDocumentKey(key: string): key is DocumentKey {
	return (DOCUMENT_KEYS as readonly string[]).includes(key);
}

export type DocumentMeta = { fileName: string | null; bytes: number; updatedAt: string };

/** "undefined_table": yonetim_belgeleri does not exist yet (nothing was ever uploaded). */
const tableMissing = (error: unknown) => (error as { code?: string })?.code === "42P01";

/** The stored document's details; `null` when none is uploaded yet. */
export async function documentMeta(key: DocumentKey): Promise<DocumentMeta | null> {
	const sql = db();
	try {
		const [row] =
			await sql`select dosya_adi, boyut, updated_at from yonetim_belgeleri where key = ${key}`;
		if (!row) return null;
		return {
			fileName: row.dosya_adi,
			bytes: row.boyut,
			updatedAt: new Date(row.updated_at).toISOString(),
		};
	} catch (error) {
		if (tableMissing(error)) return null;
		throw error;
	}
}

export async function documentHtml(key: DocumentKey): Promise<string | null> {
	const sql = db();
	try {
		const [row] = await sql`select icerik from yonetim_belgeleri where key = ${key}`;
		return row ? (row.icerik as string) : null;
	} catch (error) {
		if (tableMissing(error)) return null;
		throw error;
	}
}

export async function storeDocument(key: DocumentKey, fileName: string, html: string) {
	const sql = db();
	const bytes = Buffer.byteLength(html, "utf8");
	const save = () => sql`insert into yonetim_belgeleri (key, dosya_adi, icerik, boyut, updated_at)
		values (${key}, ${fileName}, ${html}, ${bytes}, now())
		on conflict (key) do update set dosya_adi = excluded.dosya_adi, icerik = excluded.icerik,
			boyut = excluded.boyut, updated_at = now()`;
	try {
		await save();
	} catch (error) {
		if (!tableMissing(error)) throw error;
		await sql`create table if not exists yonetim_belgeleri (
			key text primary key,
			dosya_adi text,
			icerik text not null,
			boyut integer not null,
			updated_at timestamptz not null default now()
		)`;
		await save();
	}
}

export async function removeDocument(key: DocumentKey) {
	const sql = db();
	await sql`delete from yonetim_belgeleri where key = ${key}`;
}

/**
 * Runs inside the framed document. It follows the panel's light/dark theme (the document itself
 * only knows the system setting), opens web links in a new tab, and turns links to files that
 * exist only on the author's computer into plain text with a hint.
 */
const FRAME_SCRIPT = `(() => {
	const themed = [];
	for (const sheet of document.styleSheets) {
		let rules;
		try { rules = sheet.cssRules; } catch { continue; }
		for (const rule of rules) {
			if (rule instanceof CSSMediaRule && /prefers-color-scheme/.test(rule.conditionText))
				themed.push({ rule, dark: /dark/.test(rule.conditionText) });
		}
	}
	const setTheme = (theme) => {
		if (theme !== "dark" && theme !== "light") return;
		for (const item of themed) item.rule.media.mediaText = item.dark === (theme === "dark") ? "all" : "not all";
		document.documentElement.style.colorScheme = theme;
	};
	setTheme(new URLSearchParams(location.search).get("tema"));
	addEventListener("message", (event) => {
		if (event.source === parent && event.data && event.data.type === "keta-tema") setTheme(event.data.tema);
	});
	for (const link of document.querySelectorAll("a[href]")) {
		const href = link.getAttribute("href");
		if (href.startsWith("#")) continue;
		if (/^https?:/i.test(href)) {
			link.target = "_blank";
			link.rel = "noopener noreferrer";
			continue;
		}
		link.removeAttribute("href");
		link.title = "Bu dosya panelde yok, marketing-mastermind klasöründe: " + href;
		link.style.cssText = "cursor:help;text-decoration:underline dotted;color:inherit";
	}
})();`;

/** The document as served to the panel's frame: the original plus the helper script. */
export function forFrame(html: string) {
	const script = `<script>${FRAME_SCRIPT}</script>`;
	const end = html.lastIndexOf("</body>");
	return end < 0 ? html + script : html.slice(0, end) + script + html.slice(end);
}
