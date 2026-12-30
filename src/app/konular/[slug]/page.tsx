import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import CourseGrid from "@/components/shared/grids/course-grid-wrapper";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getCoursesBySubject, getGrades, getSubjectBySlug } from "@/lib/content";
import { toCourseCardData } from "@/lib/course-card";
import { getCourseIcon } from "@/lib/icons";
import { generateSEOMetadata } from "@/lib/seo";
import { collectionGraph } from "@/lib/structured-data";
import { decodeSlug } from "@/lib/utils";
import Continue from "@/sections/continue-wrapper";
import CourseListing from "@/sections/course-listing-wrapper";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

// Rendered on the first visit, then served from cache and refreshed at most every hour.
export const revalidate = 3600;

export function generateStaticParams() {
	return [];
}

export async function generateMetadata(
	props: Readonly<{ params: Promise<{ slug: string }> }>,
): Promise<Metadata> {
	const slug = decodeSlug((await props.params).slug);
	const subject = await getSubjectBySlug(slug);
	if (!subject) return { title: "Konu bulunamadı | KetaLearn" };

	return generateSEOMetadata(subject, {
		url: `${FRONTEND_URL}/konular/${slug}`,
		keywords: ["KetaLearn", subject.title, "ders", "konu anlatımı", "online eğitim"],
	});
}

export default async function SubjectPage(props: Readonly<{ params: Promise<{ slug: string }> }>) {
	const slug = decodeSlug((await props.params).slug);
	const [subject, grades] = await Promise.all([getSubjectBySlug(slug), getGrades()]);
	// An unknown subject is a 404; a known one without courses yet gets the notice below.
	if (!subject) notFound();
	const courses = subject?.slug
		? (await getCoursesBySubject(subject.slug)).map(toCourseCardData)
		: undefined;

	if (!courses || !subject) {
		return (
			<>
				<BreadcrumbNav breadcrumbs={[{ label: "Konular", href: "/dersler" }]} />
				<div className="bg-card rounded-2xl border px-6 py-16 text-center">
					<h1 className="text-3xl font-semibold tracking-[-0.04em]">
						Bu konu henüz yayında değil.
					</h1>
					<p className="text-muted-foreground mt-3">
						Yeni içerikler eklendiğinde burada görünecek.
					</p>
					<Button asChild className="mt-6">
						<Link href="/dersler">
							<ArrowLeft className="size-4" /> Derslere dön
						</Link>
					</Button>
				</div>
			</>
		);
	}

	const IconComponent = subject.icon?.name ? getCourseIcon(subject.icon.name) : undefined;
	const subjectCourses = courses.filter((course) => course.subject?.slug === slug);
	const gradeTitles = grades.map((grade) => grade.title);
	const topics = subjectCourses.flatMap((course) => (course.subject ? [course.subject.title] : []));

	return (
		<>
			{subjectCourses.length > 0 && (
				<JsonLd
					data={collectionGraph({
						path: `/konular/${slug}`,
						name: `${subject.title} dersleri`,
						description: `${subject.title} konu anlatımı videoları, sınıf sınıf ve ücretsiz.`,
						crumbs: [
							{ name: "Dersler", url: `${FRONTEND_URL}/dersler` },
							{ name: subject.title, url: `${FRONTEND_URL}/konular/${slug}` },
						],
						items: subjectCourses.map((course) => ({
							name: course.title,
							path: `/dersler/${course.slug}`,
						})),
					})}
				/>
			)}
			<BreadcrumbNav breadcrumbs={[{ label: subject.title, href: `/konular/${slug}` }]} />
			<PageHeader
				eyebrow={`${subject.title} / Konu`}
				title={
					<>
						Temeli sağlamlaş, <span className="text-electric">konuyu tamamla.</span>
					</>
				}
				description={`${subject.title} dersinde başarı elde et. Konu anlatımlarını sırayla izle, quizlerle öğrendiklerini pekiştir.`}
				actions={
					IconComponent ? (
						<div className="bg-accent text-ink flex size-16 items-center justify-center rounded-2xl">
							<IconComponent className="size-7" aria-hidden="true" />
						</div>
					) : undefined
				}
			/>
			<Continue courses={courses} />
			<CourseListing courses={subjectCourses} title={`Popüler ${subject.title} dersleri`} />
			<CourseGrid
				courses={subjectCourses}
				grades={gradeTitles}
				topics={topics}
				title={`Tüm ${subject.title} dersleri`}
			/>
		</>
	);
}
