import type { Metadata } from "next";
import { CatalogPage, gradeCatalogMetadata } from "@/components/features/course/catalog-page";
import { courseMetadata, OpenLesson } from "@/components/features/course/course-view";
import { decodeSlug } from "@/lib/utils";
import { parseSinifSegment } from "@/lib/yazili";

type Props = Readonly<{ params: Promise<{ slug: string }> }>;

// Rendered on the first visit, then served from cache and refreshed at most every hour.
export const revalidate = 3600;

export function generateStaticParams() {
	return [];
}

/** `/dersler/9-sinif` is a grade's page; every other address here is a course. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const slug = decodeSlug((await params).slug);
	const sinif = parseSinifSegment(slug);
	return sinif ? gradeCatalogMetadata(sinif, null) : courseMetadata(slug);
}

export default async function DerslerPage({ params }: Props) {
	const slug = decodeSlug((await params).slug);
	const sinif = parseSinifSegment(slug);
	if (sinif) return <CatalogPage filters={{ sinif, ders: null, q: "" }} />;
	return <OpenLesson slug={slug} />;
}
