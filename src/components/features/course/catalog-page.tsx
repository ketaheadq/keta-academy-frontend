import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CourseCatalog from "@/components/features/course/course-catalog";
import { FlyingText } from "@/components/motion/flying-text";
import { GradeSuggestion } from "@/components/onboarding/grade-shortcuts";
import { JsonLd } from "@/components/shared/json-ld";
import { absoluteUrl } from "@/lib/blog";
import { type CatalogFilters, catalogPath } from "@/lib/catalog";
import { getPublishedCourses, getSubjectBySlug } from "@/lib/content";
import { canonicalUrl } from "@/lib/seo";
import { collectionGraph } from "@/lib/structured-data";
import { courseGradeNumbers } from "@/lib/subject-style";
import { sinifPath } from "@/lib/yazili";

/** The courses a grade page, or a grade and subject page, lists. */
async function coursesOf(sinif: number, ders: string | null) {
	const all = await getPublishedCourses();
	return all.filter(
		(course) =>
			courseGradeNumbers(course).includes(sinif) && (!ders || course.subject?.slug === ders),
	);
}

/** Title, description and canonical address of `/dersler/9-sinif` and `/dersler/9-sinif/matematik`. */
export async function gradeCatalogMetadata(sinif: number, ders: string | null): Promise<Metadata> {
	const [subject, courses] = await Promise.all([
		ders ? getSubjectBySlug(ders) : undefined,
		coursesOf(sinif, ders).catch(() => []),
	]);
	if (ders && (!subject || courses.length === 0)) return { title: "Ders bulunamadı | KetaLearn" };
	const name = subject ? `${sinif}. Sınıf ${subject.title}` : `${sinif}. Sınıf`;
	// One course for a grade and subject: that course's own page is the one to list, not this copy of it.
	const only = ders && courses.length === 1 ? courses[0] : null;
	const subjects = [...new Set(courses.map((course) => course.subject?.title).filter(Boolean))];
	return {
		// The longest, "12. Sınıf Fen Bilimleri Dersleri – Konu Anlatımı | KetaLearn", still fits a result.
		title: `${name} Dersleri – ${subject ? "" : "Ücretsiz "}Konu Anlatımı | KetaLearn`,
		description: subject
			? `${name} konu anlatımı videoları, ücretsiz. Konuları sırayla izle, kaldığın yerden devam et.`
			: `${[name, subjects.join(", ").toLocaleLowerCase("tr")].filter(Boolean).join(" ")} konu anlatımları, ücretsiz. Dersini seç, konuları sırayla izle.`,
		alternates: {
			canonical: canonicalUrl(
				only ? `/dersler/${only.slug}` : catalogPath({ sinif, ders: subject ? ders : null }),
			),
		},
		// A grade nobody has made courses for yet is not worth a place in search results.
		...(courses.length === 0 && { robots: { index: false, follow: true } }),
	};
}

/** The catalog under its heading: all courses, one grade, or one grade and subject. */
export async function CatalogPage({ filters }: Readonly<{ filters: CatalogFilters }>) {
	// A grade and subject page comes from the address, so a subject that isn't there is a wrong address.
	const subject =
		filters.sinif && filters.ders && !filters.q ? await getSubjectBySlug(filters.ders) : null;
	if (filters.sinif && filters.ders && !filters.q) {
		const courses = subject ? await coursesOf(filters.sinif, filters.ders).catch(() => null) : [];
		if (courses?.length === 0) notFound();
	}
	const grade = filters.sinif ? `${filters.sinif}. Sınıf` : null;
	// What the page lists, for search engines; a search or a subject filter is not a page of its own.
	const path = catalogPath({ sinif: filters.sinif, ders: subject ? filters.ders : null });
	const listed =
		filters.q || (filters.ders && !subject)
			? []
			: await (filters.sinif
					? coursesOf(filters.sinif, subject ? filters.ders : null)
					: getPublishedCourses()
				).catch(() => []);
	const heading = grade ? `${grade} ${subject ? `${subject.title} ` : ""}dersleri` : "Dersler";

	return (
		<>
			{listed.length > 0 && (
				<JsonLd
					data={collectionGraph({
						path,
						name: heading,
						description: grade
							? `${heading}: ücretsiz konu anlatımı videoları.`
							: "5–12. sınıf dersleri: ücretsiz konu anlatımı videoları.",
						crumbs: [
							{ name: "Dersler", url: absoluteUrl("/dersler") },
							...(filters.sinif
								? [
										{
											name: grade as string,
											url: absoluteUrl(catalogPath({ sinif: filters.sinif })),
										},
									]
								: []),
							...(subject ? [{ name: subject.title, url: absoluteUrl(path) }] : []),
						],
						items: listed.map((course) => ({
							name: course.title,
							path: `/dersler/${course.slug}`,
						})),
					})}
				/>
			)}
			<header className="mb-8 flex flex-col gap-2 sm:mb-10">
				<h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">
					<FlyingText text={heading} trigger="load" />
				</h1>
				<p className="text-muted-foreground text-lg">
					{grade ? (
						<>
							Hepsi ücretsiz. Yazılıya mı hazırlanıyorsun?{" "}
							<Link
								href={sinifPath(filters.sinif as number)}
								className="text-primary font-semibold hover:underline"
							>
								{grade} yazılı soruları
							</Link>
						</>
					) : (
						"Sınıfını seç, dersini bul. Hepsi ücretsiz."
					)}
				</p>
			</header>
			<GradeSuggestion activeGrade={filters.sinif} />
			{/* Rendered in place, not behind a Suspense boundary: the catalog is the page's content
			    and has to be in the HTML as text, not in a block a script swaps in. */}
			<CourseCatalog filters={filters} />
		</>
	);
}
