import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import Footer from "@/components/layout/footer";
import Navbar from "@/components/layout/navbar";
import { PointerSpotlight } from "@/components/motion/pointer-spotlight";
import { Analytics } from "@/components/shared/analytics";
import { CookieConsent } from "@/components/shared/feedback/cookie-consent";
import { JsonLd } from "@/components/shared/json-ld";
import { MetaPixel } from "@/components/shared/meta-pixel";
import { ThemeScript } from "@/components/theme/theme-provider";
import { BRAND, BRAND_JSON_PATH } from "@/lib/brand";
import { getSettings } from "@/lib/content";
import { SITE_ORIGIN } from "@/lib/seo";
import { siteGraph } from "@/lib/structured-data";
import "./globals.css";
import { Providers } from "./provider";

const manrope = Manrope({
	variable: "--font-manrope",
	subsets: ["latin", "latin-ext"],
});

// Headings. latin-ext carries the Turkish letters (ğ, ş, ı, İ).
const jakarta = Plus_Jakarta_Sans({
	variable: "--font-jakarta",
	subsets: ["latin", "latin-ext"],
	weight: ["600", "700", "800"],
});

/** Google Tag Manager container for ketalearn.cloud. */
const GTM_ID = "GTM-MZMPBMCF";

const SITE_NAME = BRAND.name;
const DEFAULT_DESCRIPTION =
	"Öğrencilere üniversite sınavında başarı için tüm derslerde konu anlatımları, güncel taban-tavan puanları, bloglar ve yayınlar sunan etkileşimli eğitim platformu";

const ICONS: Metadata["icons"] = {
	icon: [
		{ url: "/favicon/ketalearn.svg", sizes: "any", type: "image/svg+xml" },
		{ url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
		{ url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
		{
			url: "/favicon/android-chrome-192x192.png",
			sizes: "192x192",
			type: "image/png",
		},
		{
			url: "/favicon/android-chrome-512x512.png",
			sizes: "512x512",
			type: "image/png",
		},
	],
	shortcut: "/favicon/favicon.ico",
	apple: [
		{
			url: "/favicon/apple-touch-icon.png",
			sizes: "180x180",
			type: "image/png",
		},
	],
};

export async function generateMetadata(): Promise<Metadata> {
	// metadataBase must be set even when the CMS is unreachable: without it
	// Next.js resolves relative OG image and canonical URLs against the build
	// host instead of the live domain.
	const base: Metadata = {
		metadataBase: new URL(SITE_ORIGIN),
		title: SITE_NAME,
		description: DEFAULT_DESCRIPTION,
		icons: ICONS,
		manifest: "/favicon/site.webmanifest",
		// No title or description here: Next.js fills og:title/og:description from each page's
		// own title and description, so every page gets a share preview without repeating them.
		// The image comes from app/opengraph-image.tsx.
		openGraph: {
			siteName: SITE_NAME,
			locale: "tr_TR",
			type: "website",
		},
		twitter: { card: "summary_large_image" },
		// Proves domain ownership to Meta (Business settings > Domains) and to Yandex Webmaster;
		// /yandex_<code>.html (a route) serves the same Yandex code as a file.
		verification: {
			yandex: "fe20cbd87694543e",
			other: {
				"facebook-domain-verification": "gugehd06h71rtflt2in1zcrih0v3hl",
			},
		},
	};

	const settings = await getSettings().catch((error: Error) => {
		console.warn(`Metadata is using built-in defaults: ${error.message}`);
		return null;
	});

	return {
		...base,
		title: settings?.siteName || SITE_NAME,
		description: settings?.defaultSEODescription || DEFAULT_DESCRIPTION,
	};
}

/**
 * Pages read the database directly, so without this they would be built once and never
 * refreshed. Every page is served from cache and rebuilt in the background at most every five
 * minutes; saving in /admin refreshes the whole site right away (revalidatePath).
 */
export const revalidate = 300;

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const settings = await getSettings().catch(() => null);
	const analyticsID = settings?.analyticsID || "";
	return (
		<html lang="tr" suppressHydrationWarning className={`${manrope.variable} ${jakarta.variable}`}>
			<head>
				<ThemeScript />
				{/* The brand's facts, colours, logos and review policy as JSON (app/brand.json). */}
				<link rel="describedby" type="application/json" href={BRAND_JSON_PATH} />
			</head>
			<body>
				{/* Who runs the site and what it is, for search engines and AI assistants. */}
				<JsonLd
					data={siteGraph(
						settings?.siteName || SITE_NAME,
						settings?.defaultSEODescription || DEFAULT_DESCRIPTION,
					)}
				/>
				<Providers>
					<PointerSpotlight />
					<a
						href="#main-content"
						className="bg-accent text-accent-foreground fixed top-3 left-3 z-[100] -translate-y-20 rounded-lg px-4 py-3 font-semibold transition-transform focus:translate-y-0"
					>
						İçeriğe geç
					</a>
					<div className="flex min-h-screen flex-col">
						<Navbar />
						<main
							id="main-content"
							tabIndex={-1}
							className="mx-auto w-full max-w-[1440px] grow scroll-mt-32 px-4 pt-6 pb-16 sm:px-6 sm:pt-8 lg:px-10"
						>
							{children}
						</main>
						<Footer />
					</div>
					{/* Nothing from Google loads until the visitor allows analytics cookies. */}
					<CookieConsent />
					<Analytics gtmId={GTM_ID} gaId={analyticsID || undefined} />
					<MetaPixel />
				</Providers>
			</body>
		</html>
	);
}
