import type { Metadata } from "next";
import { CatalogPage } from "@/components/features/course/catalog-page";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Ücretsiz Online Dersler – 5–12. Sınıf Konu Anlatımı | KetaLearn",
	description: "5–12. sınıf ücretsiz konu anlatımları: sınıfına ve dersine göre seç, izle.",
	alternates: { canonical: canonicalUrl("/dersler") },
};

// Served from cache and refreshed at most every hour. It reads no query: a subject filter or a
// search (`?ders=`, `?q=`) is rewritten to app/dersler/filtre.
export const revalidate = 3600;

export default function CoursesPage() {
	return <CatalogPage filters={{ sinif: null, ders: null, q: "" }} />;
}
