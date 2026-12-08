import type { Metadata } from "next";
import { DenemeList } from "@/components/features/deneme/deneme-list";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { getDenemeler } from "@/lib/deneme-server";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/deneme-sinavlari`;

export const metadata: Metadata = {
	title: "Ücretsiz Deneme Sınavları – LGS ve Lise Matematik | KetaLearn",
	description:
		"Kayıt olmadan ücretsiz LGS ve lise matematik denemesi çöz, netini hemen gör, eksik konularını öğren.",
	alternates: { canonical: PAGE_URL },
	openGraph: {
		title: "Ücretsiz Deneme Sınavları | KetaLearn",
		description: "Kayıt olmadan ücretsiz deneme çöz, netini hemen gör.",
		url: PAGE_URL,
		siteName: "KetaLearn",
		locale: "tr_TR",
		type: "website",
	},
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
