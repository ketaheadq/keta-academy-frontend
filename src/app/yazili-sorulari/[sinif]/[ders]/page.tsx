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
import { findCourse, getYaziliCatalog } from "@/lib/yazili-server";

// Rendered on the first visit, then served from cache (see app/layout.tsx).
export function generateStaticParams() {
	return [];
}

type PageProps = Readonly<{ params: Promise<{ sinif: string; ders: string }> }>;

async function load(params: PageProps["params"]) {
	const raw = await params;
	const sinif = parseSinifSegment(raw.sinif);
	if (!sinif) return null;
	const groups = (await getYaziliCatalog()).filter(
		(group) => group.sinif === sinif && group.dersSlug === raw.ders,
	);
	return groups.length ? { sinif, dersSlug: raw.ders, ders: groups[0].ders, groups } : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const data = await load(params);
	if (!data) return { title: "Sayfa bulunamadı | KetaLearn" };
	const label = `${sinifLabel(data.sinif)} ${data.ders}`;
	return {
		title: `${label} Yazılı Soruları (${schoolYear()}) | KetaLearn`,
		description: truncate(
			`${label} 1. ve 2. dönem yazılı soruları. Her yazılıya özel seviye tespit sınavını kayıt olmadan online çöz, netini ve eksik konularını hemen gör.`,
			160,
		),
		alternates: { canonical: canonicalUrl(dersPath(data)) },
	};
}

export default async function DersYaziliPage({ params }: PageProps) {
	const data = await load(params);
	if (!data) notFound();
	const { sinif, ders, groups } = data;
	const label = `${sinifLabel(sinif)} ${ders}`;
	const course = await findCourse(sinif, data.dersSlug);
	const konular = [...new Set(groups.flatMap((group) => group.konular.map((konu) => konu.ad)))];

	return (
		<>
			<JsonLd
				data={yaziliGraph({
					path: dersPath(data),
					name: `${label} Yazılı Soruları`,
					description: `${label} 1. ve 2. dönem yazılı soruları.`,
					crumbs: [
						{ name: "Yazılı Soruları", url: canonicalUrl(YAZILI_BASE_PATH) },
						{ name: sinifLabel(sinif), url: canonicalUrl(sinifPath(sinif)) },
						{ name: ders, url: canonicalUrl(dersPath(data)) },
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
					{ label: sinifLabel(sinif), href: sinifPath(sinif) },
					{ label: ders, href: dersPath(data) },
				]}
			/>
			<PageHeader
				title={`${label} yazılı soruları`}
				description={`${schoolYear()} eğitim yılı ${label} yazılılarına dönem dönem hazırlan. Her yazılı için ayrı bir seviye tespit sınavı var: kayıt olmadan çöz, bitince netini ve hangi konulara çalışman gerektiğini gör.`}
			/>
			<CardGrid heading="Yazılılar">
				{groups.map((group) => (
					<YaziliCard key={yaziliPath(group)} group={group} />
				))}
			</CardGrid>

			{konular.length > 0 && (
				<Section title={`${label} yazılılarında çıkan konular`}>
					<ul className="text-muted-foreground grid list-disc gap-x-8 gap-y-1 pl-5 sm:grid-cols-2">
						{konular.map((konu) => (
							<li key={konu}>{konu}</li>
						))}
					</ul>
				</Section>
			)}

			{course && (
				<Section title="Konu anlatımı">
					<p className="text-muted-foreground">
						Eksik çıktığın konuları{" "}
						<Link
							href={`/dersler/${course.slug}`}
							className="text-foreground font-semibold underline"
						>
							{course.title} konu anlatımı videolarından
						</Link>{" "}
						ücretsiz çalışabilirsin.
					</p>
				</Section>
			)}
		</>
	);
}
