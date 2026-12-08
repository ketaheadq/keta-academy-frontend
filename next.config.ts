import type { NextConfig } from "next";

/** Uploads served by the configured Strapi itself (local Docker, or a server without Cloudinary). */
function strapiUploadPattern() {
	const raw = process.env.NEXT_PUBLIC_STRAPI_URL;
	if (!raw) return [];
	try {
		const url = new URL(raw);
		return [
			{
				protocol: url.protocol.replace(":", "") as "http" | "https",
				hostname: url.hostname,
				port: url.port,
				pathname: "/uploads/**",
			},
		];
	} catch {
		return [];
	}
}

/**
 * Crawlers that read the HTML as sent and never run its scripts. For these Next.js finishes
 * the page's metadata before it starts the response, so the title, description, canonical
 * and Open Graph tags are in <head>; other clients may get them streamed later, in <body>.
 *
 * Setting `htmlLimitedBots` replaces the built-in list, so the first group repeats it (from
 * next/dist/shared/lib/router/utils/html-bots; re-check it when upgrading Next.js). The second
 * group adds the AI crawlers and answer engines, which are not on that list.
 */
const HTML_LIMITED_BOTS = new RegExp(
	[
		String.raw`[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight`,
		"GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Amazonbot|meta-externalagent|meta-externalfetcher|Bytespider|DuckAssistBot|MistralAI-User|cohere-ai|YouBot|PetalBot|Diffbot",
	].join("|"),
	"i",
);

const nextConfig: NextConfig = {
	output: "standalone",
	poweredByHeader: false,
	htmlLimitedBots: HTML_LIMITED_BOTS,
	headers() {
		return [
			{
				source: "/:path*",
				headers: [
					// HTTPS only from now on. No includeSubDomains: not every subdomain is ours to vouch for.
					{ key: "Strict-Transport-Security", value: "max-age=31536000" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
					// Nobody else may frame the site (clickjacking); our own pages still can.
					{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
					{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
				],
			},
		];
	},
	redirects() {
		return [
			// Group programs (tek ders, paket, kamp) were taken off the site; old links go to private tutoring.
			{ source: "/programlar", destination: "/ozel-ders", permanent: true },
			{ source: "/programlar/:slug*", destination: "/ozel-ders", permanent: true },
		];
	},
	rewrites() {
		const api = process.env.STRAPI_INTERNAL_URL || process.env.NEXT_PUBLIC_STRAPI_URL;
		return [
			// A blog post's Markdown copy lives at its own address plus ".md".
			{ source: "/sayfalar/:slug/:subSlug.md", destination: "/sayfalar/:slug/:subSlug/md" },
			...(api ? [{ source: "/uploads/:path*", destination: `${api}/uploads/:path*` }] : []),
		];
	},
	images: {
		// Local Strapi (localhost) uploads in `next dev` only; production keeps Next's default block.
		dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
		remotePatterns: [
			{
				protocol: "https",
				hostname: "res.cloudinary.com",
				port: "",
				pathname: "/**",
			},
			{
				protocol: "https",
				hostname: "img.youtube.com",
				port: "",
				pathname: "/vi/**",
			},
			...strapiUploadPattern(),
		],
	},
};

export default nextConfig;
