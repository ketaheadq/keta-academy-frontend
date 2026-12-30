import type { Metadata } from "next";
import Link from "next/link";
import { DenemeList } from "@/components/features/deneme/deneme-list";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { toDenemeCard } from "@/lib/deneme";
import { getDenemeler } from "@/lib/deneme-server";
import { LGS_MESAJI, lgsBaglantisi, lgsOnce } from "@/lib/lgs";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/deneme-sinavlari`;

// The title promises only what the page has: 5–12. sınıf yazılı and LGS style exams.
// No openGraph here: the root layout's share card and this title and description fill it.
export const metadata: Metadata = {
	title: "Ücretsiz Deneme Sınavları – 5–12. Sınıf ve LGS | KetaLearn",
	description:
		"Matematik, fen bilimleri, fizik, kimya ve biyoloji deneme sınavları. Kayıt olmadan ücretsiz çöz, netini, çözümleri ve hangi konularda eksik olduğunu hemen gör.",
	alternates: { canonical: PAGE_URL },
};

export default async function DenemeSinavlariPage() {
	const denemeler = lgsOnce(await getDenemeler());
	const lgs = denemeler[0]?.sinavTuru === "LGS" ? lgsBaglantisi(denemeler) : null;
	return (
		<>
			<BreadcrumbNav breadcrumbs={[{ label: "Deneme Sınavları", href: "/deneme-sinavlari" }]} />
			<PageHeader
				eyebrow="Deneme laboratuvarı"
				title={LGS_MESAJI.soru}
				description={LGS_MESAJI.cevap}
				actions={
					lgs && (
						<Button asChild size="lg">
							<Link href={lgs.href}>{lgs.etiket}</Link>
						</Button>
					)
				}
			/>
			<h2 className="sr-only">Denemeler</h2>
			<DenemeList denemeler={denemeler.map(toDenemeCard)} />
			<p className="text-muted-foreground mt-10">
				Okul yazılısına mı hazırlanıyorsun?{" "}
				<Link href="/yazili-sorulari" className="text-foreground font-semibold underline">
					Sınıfına ve dönemine göre yazılı soruları
				</Link>
				{" · "}
				<Link href="/hesaplama" className="text-foreground font-semibold underline">
					LGS puan ve net hesaplama araçları
				</Link>
			</p>
		</>
	);
}
