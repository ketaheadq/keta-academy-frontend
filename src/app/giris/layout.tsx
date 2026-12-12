import type { Metadata } from "next";
import { connection } from "next/server";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Giriş Yap | KetaLearn",
	description:
		"KetaLearn hesabına giriş yap, derslerine ve deneme sınavlarına kaldığın yerden devam et.",
	alternates: { canonical: canonicalUrl("/giris") },
	// A form, not content: kept out of search results, its links still followed.
	robots: { index: false, follow: true },
};

export default async function GirisLayout({ children }: { children: React.ReactNode }) {
	// The form reads `?redirect=` while rendering. Rendered per request it arrives in the
	// HTML; prerendered, it would only appear once the JavaScript has loaded.
	await connection();
	return children;
}
