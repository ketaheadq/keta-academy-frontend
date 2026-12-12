import type { Metadata } from "next";
import Link from "next/link";
import { VeliForm } from "@/components/features/deneme/veli-form";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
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

	return (
		<div className="mx-auto max-w-3xl">
			{rapor ? (
				<>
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
				</>
			) : (
				<div className="bg-card rounded-2xl border px-6 py-16 text-center">
					<p className="eyebrow">404 / Rapor</p>
					<h1 className="mt-4 text-3xl font-semibold tracking-[-0.045em]">Rapor bulunamadı</h1>
					<p className="text-muted-foreground mt-3">
						Linki rapordaki haliyle açtığından emin olun.
					</p>
					<Button asChild className="mt-6">
						<Link href="/deneme-sinavlari">Deneme sınavlarına git</Link>
					</Button>
				</div>
			)}
		</div>
	);
}
