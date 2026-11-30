import { GoogleAnalytics } from "@next/third-parties/google";
import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Unbounded } from "next/font/google";
import { connection } from "next/server";
import Footer from "@/components/layout/footer";
import Navbar from "@/components/layout/navbar";
import { PointerSpotlight } from "@/components/motion/pointer-spotlight";
import { ThemeScript } from "@/components/theme/theme-provider";
import { SITE_ORIGIN } from "@/lib/seo";
import { getSettings } from "@/lib/strapi";
import "./globals.css";
import { Providers } from "./provider";

const manrope = Manrope({
	variable: "--font-manrope",
	subsets: ["latin", "latin-ext"],
});

// Display type is only ever set at 600. A single static weight is a fraction of the
// variable file (the latin-ext variable cut alone is ~115 KB), and it is preloaded.
const unbounded = Unbounded({
	variable: "--font-unbounded",
	subsets: ["latin", "latin-ext"],
	weight: "600",
});

// Only small uppercase labels use the mono face, so it never blocks first paint:
// not preloaded, and the fallback metrics keep the swap from shifting layout.
const plexMono = IBM_Plex_Mono({
	variable: "--font-plex-mono",
	subsets: ["latin", "latin-ext"],
	weight: ["400", "500", "600"],
	preload: false,
});

const SITE_NAME = "KetaLearn";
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

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	await connection();
	const settings = await getSettings().catch(() => null);
	const analyticsID = settings?.analyticsID || "";
	return (
		<html lang="tr" suppressHydrationWarning>
			<head>
				<ThemeScript />
				<link rel="preconnect" href="https://www.google-analytics.com" />
			</head>
			<body className={`${manrope.variable} ${unbounded.variable} ${plexMono.variable}`}>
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
					{/* Analytics and Consent */}
					{analyticsID && <GoogleAnalytics gaId={analyticsID} />}
				</Providers>
			</body>
		</html>
	);
}
