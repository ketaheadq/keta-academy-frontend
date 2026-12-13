import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VeliForm } from "@/components/features/deneme/veli-form";
import { PageHeader } from "@/components/shared/page-header";
import { getRaporOzeti } from "@/lib/deneme-server";
import { getRaporOgretmeni } from "@/server/deneme/rapor-ogretmeni";

export const metadata: Metadata = {
	title: "Raporu velinle paylaş | KetaLearn",
	robots: { index: false, follow: false },
};

type PageProps = Readonly<{ params: Promise<{ key: string }> }>;

export default async function VeliPage({ params }: PageProps) {
	const { key } = await params;
	const [rapor, raporOgretmeni] = await Promise.all([
		getRaporOzeti(key).catch(() => null),
		getRaporOgretmeni(),
	]);

	if (!rapor) notFound();

	return (
		<div className="mx-auto max-w-3xl">
			<PageHeader
				eyebrow={rapor.denemeBaslik}
				title={
					<>
						Raporu birlikte <span className="text-electric">değerlendirelim.</span>
					</>
				}
				description="Velinin numarasını yaz; Çağlar Hoca velini arayıp raporu 15 dakikada ücretsiz birlikte değerlendirsin."
			/>
			<VeliForm raporKey={key} denemeBaslik={rapor.denemeBaslik} ogretmen={raporOgretmeni} />
			<p className="mt-6 text-center text-sm">
				<a
					href={`/rapor/${encodeURIComponent(key)}`}
					className="text-muted-foreground underline underline-offset-4"
				>
					Raporu tekrar aç (PDF)
				</a>
			</p>
		</div>
	);
}
