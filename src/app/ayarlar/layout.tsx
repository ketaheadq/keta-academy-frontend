import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Ayarlar | KetaLearn",
	// Per-member page: nothing here for a search engine.
	robots: { index: false, follow: false },
};

export default function AyarlarLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return children;
}
