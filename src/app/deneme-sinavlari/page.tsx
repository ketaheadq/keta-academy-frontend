import type { Metadata } from "next";
import { DenemeList } from "@/components/features/deneme/deneme-list";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { getDenemeler } from "@/lib/deneme-server";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/deneme-sinavlari`;

// The title promises only what the page has (matematik denemeleri); widen it when LGS exams land.
// No openGraph here: the root layout's share card and this title and description fill it.
export const metadata: Metadata = {
	title: "Ücretsiz Matematik Deneme Sınavı – Kayıtsız Çöz, Netini Gör | KetaLearn",
	description:
		"Kayıt olmadan ücretsiz matematik deneme sınavı çöz, netini hemen gör, hangi konularda eksik olduğunu öğren.",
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
				description="Kayıt olmadan çöz, netini hemen gör. Hangi konularda eksik olduğunu gösteren detaylı raporu telefonuna gönderelim."
			/>
			<h2 className="sr-only">Denemeler</h2>
			<DenemeList denemeler={denemeler} />
		</>
	);
}
