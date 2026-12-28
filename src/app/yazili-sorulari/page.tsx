import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/features/yazili/yazili-parts";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { canonicalUrl } from "@/lib/seo";
import { yaziliGraph } from "@/lib/structured-data";
import { dersPath, schoolYear, sinifLabel, sinifPath, YAZILI_BASE_PATH } from "@/lib/yazili";
import { getYaziliCatalog } from "@/lib/yazili-server";

/** Refreshed in the background at most every hour, like the exam pages. */
export const revalidate = 3600;

const TITLE = "Yazılı Soruları – 5–12. Sınıf, Online Çöz, Netini Hemen Gör | KetaLearn";
const DESCRIPTION =
	"5–12. sınıf matematik, fen bilimleri, fizik, kimya ve biyoloji yazılı soruları. 1. ve 2. dönem yazılılarına online hazırlan: kayıt olmadan çöz, netini hemen gör; eksik konuların ücretsiz raporunda.";

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: canonicalUrl(YAZILI_BASE_PATH) },
};

export default async function YaziliSorulariPage() {
	const catalog = await getYaziliCatalog();
	const grades = [...new Set(catalog.map((group) => group.sinif))];

	return (
		<>
			<JsonLd
				data={yaziliGraph({
					path: YAZILI_BASE_PATH,
					name: "Yazılı Soruları",
					description: DESCRIPTION,
					crumbs: [{ name: "Yazılı Soruları", url: canonicalUrl(YAZILI_BASE_PATH) }],
					items: grades.map((sinif) => ({
						name: `${sinifLabel(sinif)} Yazılı Soruları`,
						path: sinifPath(sinif),
					})),
				})}
			/>
			<BreadcrumbNav breadcrumbs={[{ label: "Yazılı Soruları", href: YAZILI_BASE_PATH }]} />
			<PageHeader
				title="Yazılı soruları"
				description={`${schoolYear()} eğitim yılı için sınıfını ve dersini seç, yazılıya özel seviye tespit sınavını kayıt olmadan online çöz. Bitince netini hemen gör. Hangi konulara çalışman gerektiğini ücretsiz raporun gösterir.`}
			/>

			{grades.length === 0 && (
				<p className="text-muted-foreground">Yazılı sınavları yakında burada olacak.</p>
			)}

			{grades.map((sinif) => {
				const subjects = catalog.filter((group) => group.sinif === sinif);
				const dersler = [...new Map(subjects.map((g) => [g.dersSlug, g])).values()];
				return (
					<Section key={sinif} title={`${sinifLabel(sinif)} yazılı soruları`}>
						<p className="text-muted-foreground mb-4">
							<Link href={sinifPath(sinif)} className="text-foreground font-semibold underline">
								{sinifLabel(sinif)} tüm yazılılar
							</Link>{" "}
							· {subjects.length} yazılı
						</p>
						<ul className="flex flex-wrap gap-2">
							{dersler.map((group) => (
								<li key={group.dersSlug}>
									<Link
										href={dersPath(group)}
										className="border-border hover:bg-secondary inline-flex rounded-full border px-4 py-2 text-sm font-medium transition-colors"
									>
										{sinifLabel(sinif)} {group.ders} yazılı soruları
									</Link>
								</li>
							))}
						</ul>
					</Section>
				);
			})}
		</>
	);
}
