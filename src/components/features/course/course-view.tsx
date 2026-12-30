import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import CoursePage from "@/components/features/course/course";
import { VideoCredit } from "@/components/features/course/video-credit";
import { CardGrid, Section, YaziliCard } from "@/components/features/yazili/yazili-parts";
import { JsonLd } from "@/components/shared/json-ld";
import { LinkRows } from "@/components/shared/link-rows";
import { catalogPath, lessonPath } from "@/lib/catalog";
import { getCourse, getCoursePageLessons, getPublishedCourses } from "@/lib/content";
import { getLessonExams } from "@/lib/deneme-server";
import { forBrowser } from "@/lib/for-browser";
import { canonicalUrl, generateSEOMetadata } from "@/lib/seo";
import { courseGraph } from "@/lib/structured-data";
import { courseGradeNumbers } from "@/lib/subject-style";
import { getVideoChannel } from "@/lib/video-channel";
import { dersPath, sinifLabel } from "@/lib/yazili";
import { yaziliForCourse } from "@/lib/yazili-server";

/**
 * A course's pages: the course itself (`/dersler/<course>`, its first lesson open) and one page
 * per lesson (`/dersler/<course>/<lesson>`). None of them reads the query, so each is rendered
 * once and served from cache. The player is the layout they share: moving between lessons keeps
 * it, and its lesson list, in place.
 */

/** Title, description and address of a course's page, or of one of its lessons'. */
export async function courseMetadata(slug: string, lessonSlug?: string): Promise<Metadata> {
	const course = await getCourse(slug);
	if (!course) return { title: "Ders bulunamadı | KetaLearn" };
	const image = course.image ?? course.thumbnail;

	// A single lesson is open: use the lesson's own SEO.
	const lesson = lessonSlug
		? (await getCoursePageLessons(course.id)).find((item) => item.slug === lessonSlug)
		: undefined;
	if (lesson) {
		const metadata = generateSEOMetadata(lesson, {
			title: `${lesson.title} | ${course.title} | KetaLearn`,
			description: lesson.description,
			url: canonicalUrl(lessonPath(slug, lesson.slug)),
			type: "article",
		});
		// The course's own image, never the video's YouTube thumbnail: that is the channel's.
		if (!lesson.SEO?.metaImage && image?.url && metadata.openGraph) {
			metadata.openGraph.images = [{ url: image.url, alt: lesson.title }];
		}
		return metadata;
	}

	const metadata = generateSEOMetadata(course, {
		url: canonicalUrl(`/dersler/${slug}`),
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

/**
 * What one address adds to the player: whose video its lesson is. A lesson that is not in the
 * course (renamed, or mistyped) leads to the course.
 */
export async function OpenLesson({
	slug,
	lessonSlug,
}: Readonly<{ slug: string; lessonSlug?: string }>) {
	const course = await getCourse(slug);
	if (!course) notFound();
	const lessons = await getCoursePageLessons(course.id);
	const lesson = lessonSlug ? lessons.find((item) => item.slug === lessonSlug) : lessons[0];
	if (lessonSlug && !lesson) permanentRedirect(`/dersler/${course.slug}`);
	return (
		<VideoCredit lessonId={lesson?.documentId} channel={await getVideoChannel(lesson?.videoURL)} />
	);
}

/** The player and what follows it, around the open lesson's page. A missing course shows only the page (a 404). */
export async function CourseShell({
	slug,
	children,
}: Readonly<{ slug: string; children: ReactNode }>) {
	const course = await getCourse(slug);
	if (!course) return children;
	const lessons = await getCoursePageLessons(course.id);
	const [miniDenemeler, yazililar, channel, allCourses] = await Promise.all([
		getLessonExams(lessons.map((lesson) => lesson.documentId)),
		yaziliForCourse(course),
		// The course is described once, with the channel of its first video.
		getVideoChannel(lessons[0]?.videoURL),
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
				miniDenemeler={miniDenemeler}
			>
				{children}
			</CoursePage>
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
