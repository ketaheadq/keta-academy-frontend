import type { Metadata } from "next";
import { CatalogPage, gradeCatalogMetadata } from "@/components/features/course/catalog-page";
import { courseMetadata, OpenLesson } from "@/components/features/course/course-view";
import { decodeSlug } from "@/lib/utils";
import { parseSinifSegment } from "@/lib/yazili";

type Props = Readonly<{ params: Promise<{ slug: string; ders: string }> }>;

// Rendered on the first visit, then served from cache and refreshed at most every hour.
export const revalidate = 3600;

export function generateStaticParams() {
	return [];
}

/**
 * Under a grade, a subject: `/dersler/9-sinif/matematik` lists the grade's courses of that
 * subject. Under a course, a lesson: `/dersler/9-sinif-fizik/vektorler` opens it in the player.
 */
async function read({ params }: Props) {
	const { slug, ders } = await params;
	return {
		slug: decodeSlug(slug),
		sinif: parseSinifSegment(decodeSlug(slug)),
		ders: decodeSlug(ders),
	};
}

export async function generateMetadata(props: Props): Promise<Metadata> {
	const { slug, sinif, ders } = await read(props);
	return sinif ? gradeCatalogMetadata(sinif, ders) : courseMetadata(slug, ders);
}

export default async function Page(props: Props) {
	const { slug, sinif, ders } = await read(props);
	if (sinif) return <CatalogPage filters={{ sinif, ders, q: "" }} />;
	return <OpenLesson slug={slug} lessonSlug={ders} />;
}
