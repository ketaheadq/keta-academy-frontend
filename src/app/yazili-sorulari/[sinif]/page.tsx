import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardGrid, Section, YaziliCard } from "@/components/features/yazili/yazili-parts";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { truncate } from "@/lib/blog";
import { canonicalUrl } from "@/lib/seo";
import { yaziliGraph } from "@/lib/structured-data";
import {
	dersPath,
	parseSinifSegment,
	schoolYear,
	sinifLabel,
	sinifPath,
	YAZILI_BASE_PATH,
	yaziliFullLabel,
	yaziliPath,
} from "@/lib/yazili";
import { getYaziliCatalog } from "@/lib/yazili-server";

// Rendered on the first visit, then served from cache (see app/layout.tsx).
export function generateStaticParams() {
	return [];
}

type PageProps = Readonly<{ params: Promise<{ sinif: string }> }>;

async function load(params: PageProps["params"]) {
	const sinif = parseSinifSegment((await params).sinif);
	if (!sinif) return null;
	const groups = (await getYaziliCatalog()).filter((group) => group.sinif === sinif);
	return groups.length ? { sinif, groups } : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const data = await load(params);
	if (!data) return { title: "Sayfa bulunamadı | KetaLearn" };
	const dersler = [...new Set(data.groups.map((group) => group.ders))];
	const label = sinifLabel(data.sinif);
	return {
		title: `${label} Yazılı Soruları (${schoolYear()}) | KetaLearn`,
		description: truncate(
			`${label} ${dersler.join(", ")} 1. ve 2. dönem yazılı soruları. Kayıt olmadan online çöz, netini ve eksik konularını hemen gör.`,
			160,
		),
		alternates: { canonical: canonicalUrl(sinifPath(data.sinif)) },
	};
}

export default async function SinifYaziliPage({ params }: PageProps) {
	const data = await load(params);
	if (!data) notFound();
	const { sinif, groups } = data;
	const label = sinifLabel(sinif);
	const dersler = [...new Map(groups.map((group) => [group.dersSlug, group.ders])).entries()];

	return (
		<>
			<JsonLd
				data={yaziliGraph({
					path: sinifPath(sinif),
					name: `${label} Yazılı Soruları`,
					description: `${label} yazılı soruları, derse ve döneme göre.`,
					crumbs: [
						{ name: "Yazılı Soruları", url: canonicalUrl(YAZILI_BASE_PATH) },
						{ name: label, url: canonicalUrl(sinifPath(sinif)) },
					],
					items: groups.map((group) => ({
						name: `${yaziliFullLabel(group)} Soruları`,
						path: yaziliPath(group),
					})),
				})}
			/>
			<BreadcrumbNav
				breadcrumbs={[
					{ label: "Yazılı Soruları", href: YAZILI_BASE_PATH },
					{ label, href: sinifPath(sinif) },
				]}
			/>
			<PageHeader
				title={`${label} yazılı soruları`}
				description={`${schoolYear()} eğitim yılı ${label.toLocaleLowerCase("tr")} ${dersler.map(([, ders]) => ders).join(", ")} yazılılarına hazırlan. Her yazılı için öğretmenlerimizin hazırladığı seviye tespit sınavını kayıt olmadan çöz.`}
			/>
			{dersler.map(([dersSlug, ders]) => (
				<Section key={dersSlug} title={`${label} ${ders} yazılı soruları`}>
					<CardGrid>
						{groups
							.filter((group) => group.dersSlug === dersSlug)
							.map((group) => (
								<YaziliCard key={yaziliPath(group)} group={group} />
							))}
					</CardGrid>
					<p className="mt-4 text-sm">
						<Link href={dersPath({ sinif, dersSlug })} className="font-semibold underline">
							{label} {ders} yazılılarının hepsi
						</Link>
					</p>
				</Section>
			))}
		</>
	);
}
