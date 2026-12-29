import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NumaraFormu } from "@/components/features/deneme/numara-formu";
import { PageHeader } from "@/components/shared/page-header";
import { getRaporOzeti } from "@/lib/deneme-server";

export const metadata: Metadata = {
	title: "Raporu velinle paylaş | KetaLearn",
	robots: { index: false, follow: false },
};

type PageProps = Readonly<{ params: Promise<{ key: string }> }>;

export default async function VeliPage({ params }: PageProps) {
	const { key } = await params;
	const rapor = await getRaporOzeti(key).catch(() => null);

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
				description="Çağlar Hoca velini arasın, hangi konulardan başlayacağınızı birlikte konuşsunlar."
			/>
			<NumaraFormu raporKey={key} denemeBaslik={rapor.denemeBaslik} />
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
