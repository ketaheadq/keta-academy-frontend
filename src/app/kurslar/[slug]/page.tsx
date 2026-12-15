import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CoursePage from "@/components/features/course/course";
import { CardGrid, Section, YaziliCard } from "@/components/features/yazili/yazili-parts";
import { JsonLd } from "@/components/shared/json-ld";
import { getCourse, getLessonsByCourseId } from "@/lib/content";
import { getLessonExams } from "@/lib/deneme-server";
import { generateSEOMetadata } from "@/lib/seo";
import { courseGraph } from "@/lib/structured-data";
import { decodeSlug } from "@/lib/utils";
import { getVideoChannel } from "@/lib/video-channel";
import { dersPath, sinifLabel } from "@/lib/yazili";
import { yaziliForCourse } from "@/lib/yazili-server";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

/** https://i.ytimg.com thumbnail for a YouTube URL (watch, youtu.be, embed, shorts). */
function youtubeThumbnail(url?: string | null): string | undefined {
	const id = url?.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1];
	return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
}

export async function generateMetadata({
	params,
	searchParams,
}: Readonly<{
	params: Promise<{ slug: string }>;
	searchParams: Promise<{ ders_ismi?: string }>;
}>): Promise<Metadata> {
	const slug = decodeSlug((await params).slug);
	const { ders_ismi } = await searchParams;
	const course = await getCourse(slug);
	if (!course) return { title: "Ders bulunamadı | KetaLearn" };

	const image = course.image ?? course.thumbnail;

	// A single lesson is open: use the lesson's own SEO.
	if (ders_ismi) {
		const courseLessons = await getLessonsByCourseId(course.id);
		const lesson = courseLessons.find((item) => item.lesson?.slug === ders_ismi)?.lesson;
		if (lesson) {
			const metadata = generateSEOMetadata(lesson, {
				title: `${lesson.title} | ${course.title} | KetaLearn`,
				description: lesson.description,
				url: `${FRONTEND_URL}/kurslar/${slug}?ders_ismi=${encodeURIComponent(lesson.slug)}`,
				type: "article",
			});
			const fallbackImage = youtubeThumbnail(lesson.videoURL) ?? image?.url;
			if (!lesson.SEO?.metaImage && fallbackImage && metadata.openGraph) {
				metadata.openGraph.images = [{ url: fallbackImage, alt: lesson.title }];
			}
			return metadata;
		}
	}

	const metadata = generateSEOMetadata(course, {
		url: `${FRONTEND_URL}/kurslar/${slug}`,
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
	const { ders_ismi } = await searchParams;

	const course = await getCourse(slug);
	if (!course) notFound();
	const courseLessons = await getLessonsByCourseId(course.id);
	// Extract lessons from course-lessons (they're already sorted by order)
	const lessons = courseLessons.map((courseLesson) => courseLesson.lesson);

	// The lesson the page opens on, chosen as CoursePage does. Picking another one changes the URL,
	// so the page is asked again and brings that video's channel.
	const openLesson = lessons.find((lesson) => lesson.slug === ders_ismi) ?? lessons[0];
	const [miniDenemeler, yazililar, channel] = await Promise.all([
		getLessonExams(lessons.map((lesson) => lesson.documentId)),
		yaziliForCourse(course),
		getVideoChannel(openLesson?.videoURL),
	]);

	return (
		<>
			<JsonLd data={courseGraph(course)} />
			<CoursePage
				course={course}
				lessons={lessons}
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
		</>
	);
}
