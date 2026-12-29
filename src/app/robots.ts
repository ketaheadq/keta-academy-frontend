import type { MetadataRoute } from "next";

/**
 * Per-user and internal paths, kept out of every index. `/_next/` stays crawlable: it holds the
 * scripts and styles Google needs to render the pages.
 */
const DISALLOW = ["/api/", "/admin/", "/private/", "/dashboard/", "/derslerim", "/ayarlar"];

/**
 * AI crawlers and answer engines, welcomed by name. The `*` group already lets them in; naming
 * them states the intent and survives a later tightening of the general rule. A crawler obeys
 * only the most specific group that matches it, so this group repeats the same disallow list.
 */
const AI_CRAWLERS = [
	"GPTBot",
	"OAI-SearchBot",
	"ChatGPT-User",
	"ClaudeBot",
	"Claude-User",
	"Claude-SearchBot",
	"PerplexityBot",
	"Perplexity-User",
	"Google-Extended",
	"Applebot-Extended",
	"Amazonbot",
	"meta-externalagent",
	"CCBot",
	"DuckAssistBot",
	"MistralAI-User",
];

export default function robots(): MetadataRoute.Robots {
	const baseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud").replace(
		/\/$/,
		"",
	);

	return {
		rules: [
			{
				userAgent: "*",
				allow: "/",
				disallow: DISALLOW,
				// Content Signals (contentsignals.org): the pages may be indexed for search and used
				// as input to AI answers. Nothing is stated about training, either way.
				other: { "Content-Signal": "search=yes, ai-input=yes" },
			},
			{
				userAgent: AI_CRAWLERS,
				allow: "/",
				disallow: DISALLOW,
				other: { "Content-Signal": "search=yes, ai-input=yes" },
			},
		],
		sitemap: `${baseUrl}/sitemap.xml`,
	};
}
