import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { CatalogPage } from "@/components/features/course/catalog-page";
import { catalogPath, parseCatalogFilters } from "@/lib/catalog";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Ücretsiz Online Dersler – 5–12. Sınıf Konu Anlatımı | KetaLearn",
	description: "5–12. sınıf ücretsiz konu anlatımları: sınıfına ve dersine göre seç, izle.",
	alternates: { canonical: canonicalUrl("/dersler") },
};

export default async function CoursesPage({
	searchParams,
}: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
	const filters = parseCatalogFilters(await searchParams);
	// A grade used to be a filter here (`?sinif=9`); it has a page of its own now.
	if (filters.sinif && !filters.q) permanentRedirect(catalogPath(filters));

	return <CatalogPage filters={filters} />;
}
