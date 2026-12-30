import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogPage, gradeCatalogMetadata } from "@/components/features/course/catalog-page";
import CoursePage from "@/components/features/course/course";
import { CardGrid, Section, YaziliCard } from "@/components/features/yazili/yazili-parts";
import { JsonLd } from "@/components/shared/json-ld";
import { LinkRows } from "@/components/shared/link-rows";
import { catalogPath } from "@/lib/catalog";
import { getCourse, getCoursePageLessons, getPublishedCourses } from "@/lib/content";
import { getLessonExams } from "@/lib/deneme-server";
import { forBrowser } from "@/lib/for-browser";
import { generateSEOMetadata } from "@/lib/seo";
import { courseGraph } from "@/lib/structured-data";
import { courseGradeNumbers } from "@/lib/subject-style";
import { decodeSlug } from "@/lib/utils";
import { getVideoChannel } from "@/lib/video-channel";
import { dersPath, parseSinifSegment, sinifLabel } from "@/lib/yazili";
import { yaziliForCourse } from "@/lib/yazili-server";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

export async function generateMetadata({
	params,
	searchParams,
}: Readonly<{
	params: Promise<{ slug: string }>;
	searchParams: Promise<{ ders_ismi?: string }>;
}>): Promise<Metadata> {
	const slug = decodeSlug((await params).slug);
	// `/dersler/9-sinif` is a grade's page; every other address here is a course.
	const sinif = parseSinifSegment(slug);
	if (sinif) return gradeCatalogMetadata(sinif, null);
	const { ders_ismi } = await searchParams;
	const course = await getCourse(slug);
	if (!course) return { title: "Ders bulunamadı | KetaLearn" };

	const image = course.image ?? course.thumbnail;

	// A single lesson is open: use the lesson's own SEO.
	if (ders_ismi) {
		const lessons = await getCoursePageLessons(course.id);
		const lesson = lessons.find((item) => item.slug === ders_ismi);
		if (lesson) {
			const metadata = generateSEOMetadata(lesson, {
				title: `${lesson.title} | ${course.title} | KetaLearn`,
				description: lesson.description,
				url: `${FRONTEND_URL}/dersler/${slug}?ders_ismi=${encodeURIComponent(lesson.slug)}`,
				type: "article",
			});
			// The course's own image, never the video's YouTube thumbnail: that is the channel's.
			if (!lesson.SEO?.metaImage && image?.url && metadata.openGraph) {
				metadata.openGraph.images = [{ url: image.url, alt: lesson.title }];
			}
			return metadata;
		}
	}

	const metadata = generateSEOMetadata(course, {
		url: `${FRONTEND_URL}/dersler/${slug}`,
		type: "article",
	});
	// Fall back to the course image when no SEO image is set.
	if (!course.SEO?.metaImage && image?.url && metadata.openGraph) {
		metadata.openGraph.images = [
			{ url: image.url, width: image.width, height: image.height, alt: course.title },
		];
	}
	return metadata;
}
export default async function DerslerPage({
	params,
	searchParams,
}: Readonly<{
	params: Promise<{ slug: string }>;
	searchParams: Promise<{ ders_ismi?: string }>;
}>) {
	const slug = decodeSlug((await params).slug);
	const sinif = parseSinifSegment(slug);
	if (sinif) return <CatalogPage filters={{ sinif, ders: null, q: "" }} />;
	const { ders_ismi } = await searchParams;

	const course = await getCourse(slug);
	if (!course) notFound();
	const lessons = await getCoursePageLessons(course.id);

	// The lesson the page opens on, chosen as CoursePage does. Picking another one changes the URL,
	// so the page is asked again and brings that video's channel.
	const openLesson = lessons.find((lesson) => lesson.slug === ders_ismi) ?? lessons[0];
	const [miniDenemeler, yazililar, channel, allCourses] = await Promise.all([
		getLessonExams(lessons.map((lesson) => lesson.documentId)),
		yaziliForCourse(course),
		getVideoChannel(openLesson?.videoURL),
		getPublishedCourses(undefined, 3600).catch(() => []),
	]);
	// The other courses of this one's grade: what a student of that grade watches next.
	const grades = courseGradeNumbers(course);
	const siblings = allCourses.filter(
		(other) =>
			other.documentId !== course.documentId &&
			courseGradeNumbers(other).some((grade) => grades.includes(grade)),
	);

	return (
		<>
			<JsonLd data={courseGraph(course, channel)} />
			<CoursePage
				course={forBrowser(course)}
				lessons={forBrowser(lessons)}
				ders_ismi={ders_ismi}
				miniDenemeler={miniDenemeler}
				videoChannel={channel && { ...channel, lessonId: openLesson.documentId }}
			/>
			{/* Server-rendered, so the course page links every yazılı of its grade and subject. */}
			{yazililar.length > 0 && (
				<Section title={`${course.title} yazılı soruları`} id="yazili-sorulari">
					<p className="text-muted-foreground mb-5 max-w-3xl">
						Konuları izledikten sonra yazılıya özel seviye tespit sınavını kayıt olmadan çöz;
						bitince netini ve hangi konuları tekrar etmen gerektiğini gör.
					</p>
					<CardGrid>
						{yazililar.map((group) => (
							<YaziliCard
								key={`${group.sinif}-${group.donem}-${group.yazili}`}
								group={group}
								title={
									yazililar.some((other) => other.sinif !== group.sinif)
										? `${sinifLabel(group.sinif)} ${group.donem}. Dönem ${group.yazili}. Yazılı`
										: undefined
								}
							/>
						))}
					</CardGrid>
					<p className="mt-4 text-sm">
						<Link href={dersPath(yazililar[0])} className="font-semibold underline">
							{sinifLabel(yazililar[0].sinif)} {yazililar[0].ders} yazılılarının hepsi
						</Link>
					</p>
				</Section>
			)}
			{siblings.length > 0 && (
				<Section title={`${grades[0]}. sınıfın diğer dersleri`} id="diger-dersler">
					<LinkRows
						rows={[
							...siblings.slice(0, 5).map((other) => ({
								href: `/dersler/${other.slug}`,
								title: other.title,
								note: "Konu anlatımı videoları",
							})),
							{
								href: catalogPath({ sinif: grades[0] }),
								title: `${grades[0]}. sınıfın bütün dersleri`,
								note: "Ücretsiz konu anlatımları",
							},
						]}
					/>
				</Section>
			)}
		</>
	);
}
