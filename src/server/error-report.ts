import { mailTeam } from "@/server/mail";

/**
 * E-mails the team when something breaks on the live site: errors Next.js catches on the server
 * (src/instrumentation.ts), pages that crash in a visitor's browser (/api/hata) and failures the
 * code catches itself but someone must know about.
 *
 * An error's own text can repeat what a visitor typed, so it is masked first (`maskPrivate`) and
 * page addresses are sent without their query and report key. The full text of a server error is
 * in the server's log; a browser's is kept nowhere.
 */

type ErrorReport = {
	/** Where the site noticed it; each has its own hourly limit, so one cannot crowd out the other. */
	source: "sunucu" | "tarayici";
	error: unknown;
	/** Route or job, e.g. "POST /api/denemeler/[slug]/sonuc". */
	where: string;
};

const HOUR = 60 * 60 * 1000;
/** Max e-mails an hour. Counted per server instance: a busy hour can send a few more. */
const MAX_PER_HOUR = { sunucu: 10, tarayici: 5 };

/** When each error was last e-mailed, by source and signature. */
const sent = { sunucu: new Map<string, number>(), tarayici: new Map<string, number>() };

/**
 * Not faults of the site: the visitor left before the answer was ready, or their page is from
 * before the last deploy.
 */
const IGNORED = /AbortError|ResponseAborted|ECONNRESET|ChunkLoadError|Failed to find Server Action/;

/** Removes what may come from a person: quoted text, e-mail addresses, long numbers and keys. */
export function maskPrivate(text: string) {
	return (
		text
			.slice(0, 2000)
			.replace(/"[^"]*"?|`[^`]*`?|“[^”]*”?/g, '"…"')
			.replace(/(^|[\s(:=])'[^']*'/g, "$1'…'")
			// Word by word: a pattern with the @ in its middle gets slow on long text without one.
			.replace(/\S+/g, (word) => (word.slice(1, -1).includes("@") ? "[e-posta]" : word))
			.replace(/\+?\d[\d\s().-]{5,}\d/g, "[sayı]")
			.replace(/[\w-]{20,}/g, (word) => (/\d/.test(word) ? "[anahtar]" : word))
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 300)
	);
}

/** A page address without its query and without a report's key. */
export function maskPath(path: string) {
	return path
		.split(/[?#]/)[0]
		.replace(/^\/rapor\/[^/]+/, "/rapor/[key]")
		.replace(/[^\p{L}\p{N}/_.[\]%-]/gu, "")
		.slice(0, 200);
}

function describe(error: unknown) {
	const { name, message, code, digest, stack } = (
		typeof error === "object" && error !== null ? error : { message: String(error) }
	) as Record<string, unknown>;
	const text = (value: unknown) => (typeof value === "string" ? value : "");
	return {
		name: maskPrivate(text(name) || "Error"),
		message: maskPrivate(text(message)),
		code: maskPrivate(text(code)),
		digest: text(digest).slice(0, 80),
		// The stack's first lines repeat the message, so only its "at file:line" lines are used.
		frames: text(stack)
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line.startsWith("at "))
			.slice(0, 5),
	};
}

/** Whether this one may be e-mailed now: not the same error within the hour, nor too many. */
function claim(source: ErrorReport["source"], signature: string) {
	const times = sent[source];
	const now = Date.now();
	for (const [key, time] of times) if (now - time > HOUR) times.delete(key);
	if (times.has(signature) || times.size >= MAX_PER_HOUR[source]) return false;
	times.set(signature, now);
	return true;
}

/** Only the live site reports: not development, a build or a preview deployment. */
function isLive() {
	return (
		process.env.NODE_ENV === "production" &&
		process.env.NEXT_PHASE !== "phase-production-build" &&
		(process.env.VERCEL_ENV ?? "production") === "production"
	);
}

/** Never throws: a failed report must not break what was being done. */
export async function reportError({ source, error, where }: ErrorReport): Promise<void> {
	try {
		if (!isLive()) return;
		const { name, message, code, digest, frames } = describe(error);
		if (IGNORED.test(`${name} ${code} ${message}`)) return;
		if (!claim(source, `${where}|${name}|${code}|${message}`)) return;
		const codeNote = code ? ` (${code})` : "";
		await mailTeam(`Site hatası: ${where}`, [
			source === "sunucu"
				? "Sitede bir hata oluştu."
				: "Bir ziyaretçinin tarayıcısında sayfa açılamadı.",
			"",
			`Nerede: ${where}`,
			`Hata: ${name}${codeNote}: ${message}`,
			...(digest ? [`Kod: ${digest}`] : []),
			...(frames.length ? ["", ...frames] : []),
			"",
			`Kişisel bilgi olabilecek yerler gizlendi${
				source === "sunucu" ? "; tam metin sunucu kayıtlarında (Vercel → Logs)" : ""
			}.`,
			"Aynı hata için bir saat boyunca yeniden e-posta gönderilmez.",
		]);
	} catch (e) {
		console.error(`[hata] The error e-mail could not be sent: ${(e as Error).message}`);
	}
}
