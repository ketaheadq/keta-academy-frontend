import type { Metadata } from "next";
import Link from "next/link";
import { DenemeList } from "@/components/features/deneme/deneme-list";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { getDenemeler } from "@/lib/deneme-server";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/deneme-sinavlari`;

// The title promises only what the page has: 5–12. sınıf yazılı and LGS style exams.
// No openGraph here: the root layout's share card and this title and description fill it.
export const metadata: Metadata = {
	title: "Ücretsiz Deneme Sınavları – 5–12. Sınıf Yazılı ve LGS, Kayıtsız Çöz | KetaLearn",
	description:
		"Matematik, fen bilimleri, fizik, kimya ve biyoloji deneme sınavları. Kayıt olmadan ücretsiz çöz, netini hemen gör, hangi konularda eksik olduğunu ücretsiz raporla öğren.",
	alternates: { canonical: PAGE_URL },
};

export default async function DenemeSinavlariPage() {
	const denemeler = await getDenemeler();
	return (
		<>
			<BreadcrumbNav breadcrumbs={[{ label: "Deneme Sınavları", href: "/deneme-sinavlari" }]} />
			<PageHeader
				eyebrow="Deneme laboratuvarı"
				title={
					<>
						Sınavdan önce, <span className="text-electric">kendini tanı.</span>
					</>
				}
				description="Kayıt olmadan çöz, netini hemen gör. Hangi konularda eksik olduğunu gösteren ayrıntılı rapor da ücretsiz."
			/>
			<p className="text-muted-foreground -mt-4 mb-8">
				Okul yazılısına mı hazırlanıyorsun?{" "}
				<Link href="/yazili-sorulari" className="text-foreground font-semibold underline">
					Sınıfına ve dönemine göre yazılı soruları
				</Link>
				{" · "}
				<Link href="/hesaplama" className="text-foreground font-semibold underline">
					LGS puan ve net hesaplama araçları
				</Link>
			</p>
			<h2 className="sr-only">Denemeler</h2>
			<DenemeList denemeler={denemeler} />
		</>
	);
}
