import type { Metadata } from "next";
import { permanentRedirect, redirect } from "next/navigation";
import { CatalogPage } from "@/components/features/course/catalog-page";
import { catalogPath, parseCatalogFilters } from "@/lib/catalog";
import { canonicalUrl } from "@/lib/seo";

// The same page as /dersler to a search engine: a filtered view is not listed on its own.
export const metadata: Metadata = {
	title: "Ücretsiz Online Dersler – 5–12. Sınıf Konu Anlatımı | KetaLearn",
	description: "5–12. sınıf ücretsiz konu anlatımları: sınıfına ve dersine göre seç, izle.",
	alternates: { canonical: canonicalUrl("/dersler") },
};

/**
 * `/dersler?ders=…` and `/dersler?q=…`: the catalog filtered by subject or searched. Reached by a
 * rewrite (next.config.ts), never by its own address; it reads the query, so it is built on each
 * visit, and that leaves /dersler itself free to be cached.
 */
export default async function FilteredCoursesPage({
	searchParams,
}: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
	const filters = parseCatalogFilters(await searchParams);
	// A grade used to be a filter here (`?sinif=9`); it has a page of its own now.
	if (filters.sinif && !filters.q) permanentRedirect(catalogPath(filters));
	// Nothing to filter by: this address on its own, or an empty or unknown filter.
	if (!filters.sinif && !filters.ders && !filters.q) redirect("/dersler");

	return <CatalogPage filters={filters} />;
}
