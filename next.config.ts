import type { NextConfig } from "next";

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

/**
 * For the private documents the admin panel frames (/api/admin/belge/…, the marketing report):
 * the document gets an origin of its own, so it has no admin cookie and cannot call the site,
 * and it loads nothing from elsewhere except images. Set here because a header from this file
 * replaces one of the same name set by the route.
 */
const PRIVATE_DOCUMENT_POLICY = [
	"sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
	"default-src 'none'",
	"style-src 'unsafe-inline'",
	"script-src 'unsafe-inline'",
	"img-src data: https:",
	"font-src data:",
	"frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
	output: "standalone",
	poweredByHeader: false,
	// PDFKit reads its font metrics from its own folder at run time, so it must not be bundled.
	serverExternalPackages: ["pdfkit", "sharp"],
	// The PDF routes load these fonts from disk; make sure they are deployed with them.
	outputFileTracingIncludes: {
		"/api/**": ["./assets/fonts/**"],
		"/rapor/**": ["./assets/fonts/**"],
	},
	htmlLimitedBots: HTML_LIMITED_BOTS,
	// New with every build, so nothing an earlier build read from the database is used again
	// (lib/content-cache.ts): Vercel keeps those reads from one deployment to the next.
	env: { BUILD_KEY: String(Date.now()) },
	experimental: {
		// At most 4 prerender workers × 4 database connections each (see src/server/db), so a
		// build stays well under the pooler's client limit while the live site keeps serving.
		cpus: 4,
	},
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
			{
				// Later entries win, so this replaces the site-wide policy above for these documents.
				source: "/api/admin/belge/:key",
				headers: [{ key: "Content-Security-Policy", value: PRIVATE_DOCUMENT_POLICY }],
			},
			{
				// What the mobile app calls, so its web build (`npm run web` in ../expo) works from
				// another origin. These take a Bearer token, never a cookie; the admin panel and the
				// content and question-writer APIs are left out on purpose.
				source:
					"/api/:area(mobile|learning|denemeler|raporlar|tutor-reviews|users|iletisim-mesajlari|hesap)/:path*",
				headers: [
					{ key: "Access-Control-Allow-Origin", value: "*" },
					{ key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, DELETE, OPTIONS" },
					{ key: "Access-Control-Allow-Headers", value: "Authorization, Content-Type" },
				],
			},
		];
	},
	redirects() {
		return [
			// One address for the whole site. The www host served every page as a second copy, so
			// Search Console listed them as duplicates ("alternate page", "crawled, not indexed").
			{
				source: "/:path*",
				has: [{ type: "host", value: "www.ketalearn.cloud" }],
				destination: "https://ketalearn.cloud/:path*",
				permanent: true,
			},
			// A lesson was a query on its course's page (`?ders_ismi=`) until December 2026; it has an
			// address of its own now, which lets the course's pages be cached.
			{
				source: "/dersler/:slug",
				has: [{ type: "query", key: "ders_ismi", value: "(?<lesson>[^/]+)" }],
				destination: "/dersler/:slug/:lesson",
				permanent: true,
			},
			// Group programs (tek ders, paket, kamp) were taken off the site; old links go to private tutoring.
			{ source: "/programlar", destination: "/ozel-ders", permanent: true },
			{ source: "/programlar/:slug*", destination: "/ozel-ders", permanent: true },
			// The subject pages have no list of their own; the course catalog groups by subject.
			{ source: "/konular", destination: "/dersler", permanent: true },
			// Maths was first published under a shortened name.
			{ source: "/konular/mat", destination: "/konular/matematik", permanent: true },
			{
				source: "/dersler",
				has: [{ type: "query", key: "ders", value: "mat" }],
				destination: "/dersler?ders=matematik",
				permanent: true,
			},
			// This topic's first address had a Turkish "ı" in it, here as browsers send it.
			{
				source: "/:section(blog|sayfalar)/ders-kitaplar%C4%B1/:path*",
				destination: "/blog/ders-kitaplari/:path*",
				permanent: true,
			},
			{
				source: "/:section(blog|sayfalar)/ders-kitapları/:path*",
				destination: "/blog/ders-kitaplari/:path*",
				permanent: true,
			},
			// The courses' first address; it is in search results, reports already sent and shared links.
			{ source: "/kurslar", destination: "/dersler", permanent: true },
			{ source: "/kurslar/:path*", destination: "/dersler/:path*", permanent: true },
			// The blog's first address, with its topics, posts and their Markdown copies.
			{ source: "/sayfalar", destination: "/blog", permanent: true },
			{ source: "/sayfalar/:path*", destination: "/blog/:path*", permanent: true },
			// The panel's marketing pages were first published under an English address.
			{ source: "/admin/marketing", destination: "/admin/pazarlama", permanent: true },
			{
				source: "/admin/marketing/:path*",
				destination: "/admin/pazarlama/:path*",
				permanent: true,
			},
		];
	},
	rewrites() {
		return {
			// `/dersler` is served from cache; only a filtered or searched view is built on the
			// visit, by app/dersler/filtre, which reads the query. Checked before the pages
			// themselves, or `/dersler` would always win. The address the visitor sees stays.
			beforeFiles: ["ders", "q", "sinif"].map((key) => ({
				source: "/dersler",
				has: [{ type: "query" as const, key }],
				destination: "/dersler/filtre",
			})),
			afterFiles: [
				// A blog post's Markdown copy lives at its own address plus ".md".
				{ source: "/blog/:slug/:subSlug.md", destination: "/blog/:slug/:subSlug/md" },
			],
			fallback: [],
		};
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "res.cloudinary.com",
				port: "",
				pathname: "/**",
			},
		],
	},
};

export default nextConfig;
