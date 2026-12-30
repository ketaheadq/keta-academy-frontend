import type { Metadata } from "next";
import CourseCatalog, { parseCatalogFilters } from "@/components/features/course/course-catalog";
import { FlyingText } from "@/components/motion/flying-text";
import { GradeSuggestion } from "@/components/onboarding/grade-shortcuts";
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
	const heading = filters.sinif ? `${filters.sinif}. Sınıf dersleri` : "Dersler";

	return (
		<>
			<header className="mb-8 flex flex-col gap-2 sm:mb-10">
				<h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">
					<FlyingText text={heading} trigger="load" />
				</h1>
				<p className="text-muted-foreground text-lg">Sınıfını seç, dersini bul. Hepsi ücretsiz.</p>
			</header>
			<GradeSuggestion activeGrade={filters.sinif} />
			{/* Rendered in place, not behind a Suspense boundary: the catalog is the page's content
			    and has to be in the HTML as text, not in a block a script swaps in. */}
			<CourseCatalog filters={filters} />
		</>
	);
}
