import type { Metadata } from "next";
import { Suspense } from "react";
import CourseCatalog, { parseCatalogFilters } from "@/components/features/course/course-catalog";
import { GradeSuggestion } from "@/components/onboarding/grade-shortcuts";
import { CardGridSkeleton } from "@/components/shared/loading-skeletons";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Dersler | KetaLearn",
	description: "5–12. sınıf ücretsiz konu anlatımları: sınıfına ve dersine göre kursunu bul.",
	alternates: { canonical: canonicalUrl("/kurslar") },
};

export default async function CoursesPage({
	searchParams,
}: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
	const filters = parseCatalogFilters(await searchParams);
	const heading = filters.sinif ? `${filters.sinif}. Sınıf dersleri` : "Dersler";

	return (
		<>
			<header className="mb-8 flex flex-col gap-2 sm:mb-10">
				<h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">
					{heading}
				</h1>
				<p className="text-muted-foreground text-lg">Sınıfını seç, dersini bul. Hepsi ücretsiz.</p>
			</header>
			<GradeSuggestion activeGrade={filters.sinif} />
			<Suspense
				key={`${filters.sinif}-${filters.ders}-${filters.q}`}
				fallback={
					<output aria-label="Kurslar yükleniyor" aria-busy="true">
						<span className="sr-only">Kurslar yükleniyor</span>
						<CardGridSkeleton />
					</output>
				}
			>
				<CourseCatalog filters={filters} />
			</Suspense>
		</>
	);
}
