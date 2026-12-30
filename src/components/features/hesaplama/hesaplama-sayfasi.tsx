import { ArrowRight, Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { JsonLd } from "@/components/shared/json-ld";
import { type LinkRow, LinkRows } from "@/components/shared/link-rows";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { catalogPath } from "@/lib/catalog";
import { ARACLAR, type Arac, aracPath, HESAPLAMA_BASE_PATH } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";
import { hesaplamaGraph } from "@/lib/structured-data";
import { sinifPath, YAZILI_BASE_PATH } from "@/lib/yazili";

export interface Soru {
	soru: string;
	cevap: string;
}

/** One block of explanation under the calculator. */
export function Bolum({ baslik, children }: Readonly<{ baslik: string; children: ReactNode }>) {
	return (
		<section className="mt-12">
			<h2 className="font-display mb-4 text-2xl font-bold tracking-[-0.03em]">{baslik}</h2>
			<div className="text-foreground/85 flex max-w-3xl flex-col gap-3 leading-relaxed">
				{children}
			</div>
		</section>
	);
}

/** Where to study after a result, by the exam the tool is about. */
const CALIS: Record<Arac["grup"], LinkRow[]> = {
	LGS: [
		{
			href: catalogPath({ sinif: 8 }),
			title: "8. sınıf dersleri",
			note: "LGS konularının anlatımı",
		},
		{ href: sinifPath(8), title: "8. sınıf yazılı soruları", note: "Konu konu, online çöz" },
	],
	YKS: [
		{
			href: catalogPath({ sinif: 12 }),
			title: "12. sınıf dersleri",
			note: "AYT konularının anlatımı",
		},
		{
			href: catalogPath({ sinif: 11 }),
			title: "11. sınıf dersleri",
			note: "AYT konularının anlatımı",
		},
	],
	Okul: [
		{ href: "/dersler", title: "Dersler", note: "5–12. sınıf konu anlatımları" },
		{ href: YAZILI_BASE_PATH, title: "Yazılı soruları", note: "Yazılına konu konu hazırlan" },
	],
};

/**
 * The frame every calculator page shares: breadcrumb, title, the tool, the page's own text, its
 * questions (also given to search engines), a note that results are estimates, and links onwards.
 */
export function HesaplamaSayfasi({
	arac,
	hesaplayici,
	children,
	sss,
	uyari,
	cta,
}: Readonly<{
	arac: Arac;
	hesaplayici: ReactNode;
	children: ReactNode;
	sss: Soru[];
	uyari: ReactNode;
	cta?: { metin: string; href: string; etiket: string };
}>) {
	const path = aracPath(arac.slug);
	const digerleri = ARACLAR.filter((item) => item.slug !== arac.slug);
	const calis = CALIS[arac.grup];

	return (
		<>
			<JsonLd
				data={hesaplamaGraph({
					path,
					name: arac.baslik,
					description: arac.metaDescription,
					crumbs: [
						{ name: "Hesaplama Araçları", url: canonicalUrl(HESAPLAMA_BASE_PATH) },
						{ name: arac.baslik, url: canonicalUrl(path) },
					],
					faq: sss.map((item) => ({ question: item.soru, answer: item.cevap })),
				})}
			/>
			<BreadcrumbNav
				breadcrumbs={[
					{ label: "Hesaplama Araçları", href: HESAPLAMA_BASE_PATH },
					{ label: arac.ad, href: path },
				]}
			/>
			<PageHeader title={arac.baslik} description={arac.ozet} />

			{hesaplayici}

			<p className="text-muted-foreground mt-6 flex max-w-3xl gap-2 text-sm leading-relaxed">
				<Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<span>{uyari}</span>
			</p>

			{children}

			{sss.length > 0 && (
				<section className="mt-12">
					<h2 className="font-display mb-4 text-2xl font-bold tracking-[-0.03em]">
						Sık sorulan sorular
					</h2>
					<div className="flex max-w-3xl flex-col gap-3">
						{sss.map((item) => (
							<details key={item.soru} className="bg-card group rounded-2xl border px-5 py-4">
								<summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
									{item.soru}
								</summary>
								<p className="text-foreground/85 mt-3 leading-relaxed">{item.cevap}</p>
							</details>
						))}
					</div>
				</section>
			)}

			<section className="mt-12" aria-labelledby="calis">
				<h2 id="calis" className="font-display mb-4 text-2xl font-bold tracking-[-0.03em]">
					Sonucunu yükselt
				</h2>
				<LinkRows rows={calis} />
			</section>

			{cta && (
				<section className="console text-bone relative mt-12 flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
					<p className="max-w-xl text-lg leading-snug font-semibold">{cta.metin}</p>
					<Button asChild size="lg" variant="glow">
						<Link href={cta.href}>
							{cta.etiket}
							<ArrowRight aria-hidden="true" />
						</Link>
					</Button>
				</section>
			)}

			<section className="mt-12">
				<h2 className="font-display mb-4 text-2xl font-bold tracking-[-0.03em]">
					Diğer hesaplama araçları
				</h2>
				<ul className="flex flex-wrap gap-2">
					{digerleri.map((item) => (
						<li key={item.slug}>
							<Link
								href={aracPath(item.slug)}
								className="border-border hover:bg-secondary inline-flex rounded-full border px-4 py-2 text-sm font-medium transition-colors"
							>
								{item.ad}
							</Link>
						</li>
					))}
				</ul>
			</section>
		</>
	);
}
