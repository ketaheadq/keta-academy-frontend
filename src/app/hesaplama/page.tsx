import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { CardReveal } from "@/components/motion/card-reveal";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { ARACLAR, aracPath, HESAPLAMA_BASE_PATH } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";
import { SHARE_CARD } from "@/lib/share-card";
import { yaziliGraph } from "@/lib/structured-data";

const TITLE =
	"Hesaplama Araçları – LGS ve YKS Puan Hesaplama, Net, OBP, Takdir Teşekkür | KetaLearn";
const DESCRIPTION =
	"Ücretsiz hesaplama araçları: LGS puan ve net hesaplama, YKS puan ve sıralama tahmini, TYT-AYT net hesaplama, OBP, takdir teşekkür ve ders ortalaması. Kayıt olmadan kullan.";

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: canonicalUrl(HESAPLAMA_BASE_PATH) },
	openGraph: {
		title: TITLE,
		description: DESCRIPTION,
		url: canonicalUrl(HESAPLAMA_BASE_PATH),
		images: [SHARE_CARD],
	},
};

const GRUPLAR = [
	{ grup: "LGS", baslik: "LGS" },
	{ grup: "YKS", baslik: "YKS: TYT ve AYT" },
	{ grup: "Okul", baslik: "Okul notları" },
] as const;

export default function HesaplamaPage() {
	return (
		<>
			<JsonLd
				data={yaziliGraph({
					path: HESAPLAMA_BASE_PATH,
					name: "Hesaplama Araçları",
					description: DESCRIPTION,
					crumbs: [{ name: "Hesaplama Araçları", url: canonicalUrl(HESAPLAMA_BASE_PATH) }],
					items: ARACLAR.map((arac) => ({ name: arac.baslik, path: aracPath(arac.slug) })),
				})}
			/>
			<BreadcrumbNav breadcrumbs={[{ label: "Hesaplama Araçları", href: HESAPLAMA_BASE_PATH }]} />
			<PageHeader
				title="Hesaplama araçları"
				description="Netini, LGS puanını, OBP'ni ve karne ortalamanı saniyeler içinde hesapla. Hepsi ücretsiz, kayıt gerekmez."
			/>

			{GRUPLAR.map(({ grup, baslik }) => (
				<section key={grup} className="mt-10">
					<h2 className="font-display mb-4 text-2xl font-bold tracking-[-0.03em]">{baslik}</h2>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{ARACLAR.filter((arac) => arac.grup === grup).map((arac, index) => (
							<CardReveal key={arac.slug} kind="pop" index={index}>
								<article className="interactive-card glass group relative flex h-full flex-col rounded-3xl p-5 transition-[translate,border-color,box-shadow] duration-500 hover:-translate-y-1 sm:p-6">
									<div className="mb-4 flex items-start justify-between gap-3">
										<Badge variant="secondary" className="card-pop-part">
											{arac.grup}
										</Badge>
										<ArrowUpRight
											className="card-pop-part text-muted-foreground size-4 transition-transform group-hover:rotate-45"
											aria-hidden="true"
										/>
									</div>
									<h3 className="font-display text-lg leading-[1.25] font-bold tracking-[-0.02em]">
										<Link href={aracPath(arac.slug)} className="after:absolute after:inset-0">
											{arac.baslik}
										</Link>
									</h3>
									<p className="text-muted-foreground mt-2 text-sm leading-relaxed">{arac.ozet}</p>
								</article>
							</CardReveal>
						))}
					</div>
				</section>
			))}

			<p className="text-muted-foreground mt-10 max-w-3xl text-sm leading-relaxed">
				Araçlar MEB ve ÖSYM'nin yayımladığı kurallara göre hesap yapar; puan tahminleri yaklaşıktır.
				Netlerini gerçek bir sınavla ölçmek için{" "}
				<Link href="/deneme-sinavlari" className="text-foreground font-semibold underline">
					deneme sınavlarını
				</Link>{" "}
				ve{" "}
				<Link href="/yazili-sorulari" className="text-foreground font-semibold underline">
					yazılı sorularını
				</Link>{" "}
				online çözebilirsin.
			</p>
		</>
	);
}
