import type { Metadata } from "next";
import { connection } from "next/server";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Şifremi Unuttum | KetaLearn",
	description: "KetaLearn hesabına e-postana gelen kodla yeni bir şifre belirle.",
	alternates: { canonical: canonicalUrl("/sifremi-unuttum") },
	// A form, not content: kept out of search results, its links still followed.
	robots: { index: false, follow: true },
};

export default async function SifremiUnuttumLayout({ children }: { children: React.ReactNode }) {
	// The form reads `?redirect=` while rendering, as /giris does.
	await connection();
	return children;
}
