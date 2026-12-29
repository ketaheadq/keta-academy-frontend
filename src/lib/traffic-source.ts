/**
 * Names for where a visitor came from. The site stores the raw value (a link's utm_source, or
 * the referring site's host); the admin panel groups the variants of one place under one name.
 */

/**
 * The source of the team's own trial runs. An exam solved by someone signed in to the panel gets
 * it, and so does a visit through a link with ?utm_source=test. Left out of the funnel and of
 * the comparison in the report.
 */
export const TRIAL_SOURCE = "test";

const SOURCES: [RegExp, string][] = [
	[/^test$/, "Test (sayılmaz)"],
	[/^(dogrudan|direct|\(direct\)|none)$/, "Doğrudan"],
	[/chatgpt|openai/, "ChatGPT"],
	[/perplexity/, "Perplexity"],
	[/gemini|bard\.google/, "Gemini"],
	[/copilot/, "Copilot"],
	[/claude\.ai/, "Claude"],
	[/instagram|^ig$/, "Instagram"],
	[/facebook|^fb$|fb\.com|fb\.me/, "Facebook"],
	[/youtube|youtu\.be/, "YouTube"],
	[/google/, "Google"],
	[/bing/, "Bing"],
	[/yandex/, "Yandex"],
	[/duckduckgo/, "DuckDuckGo"],
	[/whatsapp|wa\.me/, "WhatsApp"],
	[/tiktok/, "TikTok"],
	[/telegram|^t\.me$/, "Telegram"],
	[/twitter|^t\.co$|^x\.com$/, "X (Twitter)"],
	[/linkedin|lnkd\.in/, "LinkedIn"],
	[/^(eposta|e-posta|email|mail)$/, "E-posta"],
];

export function sourceName(raw: string) {
	const value = raw.trim().toLowerCase();
	return SOURCES.find(([pattern]) => pattern.test(value))?.[1] ?? raw.trim();
}

const TURKISH: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };

/** A value safe inside a link: lower case, Turkish letters to plain ones, the rest to hyphens. */
export function utmValue(text: string) {
	return (
		text
			.toLocaleLowerCase("tr")
			.replace(/[çğıöşü]/g, (letter) => TURKISH[letter])
			.replace(/[^a-z0-9]+/g, "-")
			// Runs were collapsed above, so at most one hyphen is left at each end.
			.replace(/^-/, "")
			.replace(/-$/, "")
	);
}
