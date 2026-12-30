import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage, gradeCatalogMetadata } from "@/components/features/course/catalog-page";
import { decodeSlug } from "@/lib/utils";
import { parseSinifSegment } from "@/lib/yazili";

type Props = Readonly<{ params: Promise<{ slug: string; ders: string }> }>;

/** `/dersler/9-sinif/matematik`: the courses of one grade and subject. */
async function read({ params }: Props) {
	const { slug, ders } = await params;
	const sinif = parseSinifSegment(slug);
	return sinif ? { sinif, ders: decodeSlug(ders) } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
	const page = await read(props);
	return page
		? gradeCatalogMetadata(page.sinif, page.ders)
		: { title: "Ders bulunamadı | KetaLearn" };
}

export default async function GradeSubjectPage(props: Props) {
	const page = await read(props);
	if (!page) notFound();
	return <CatalogPage filters={{ ...page, q: "" }} />;
}
