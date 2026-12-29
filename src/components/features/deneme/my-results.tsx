"use client";

import { FileText, Loader2, Target } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportListSkeleton } from "@/components/shared/loading-skeletons";
import { SectionHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getMyDenemeResults, type MyDenemeResult } from "@/lib/deneme";
import { trackDeneme } from "@/lib/deneme-tracking";
import { cn } from "@/lib/utils";

const formatDate = (iso: string) =>
	new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const formatNet = (net: number) => net.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

/** "Deneme sonuçlarım": every exam the signed-in member solved, with its report when there is one. */
export function MyDenemeResults({ jwt }: Readonly<{ jwt: string }>) {
	const [results, setResults] = useState<MyDenemeResult[] | null>(null);
	const [error, setError] = useState(false);

	useEffect(() => {
		let active = true;
		setError(false);
		getMyDenemeResults(jwt)
			.then((data) => active && setResults(data))
			.catch(() => active && setError(true));
		return () => {
			active = false;
		};
	}, [jwt]);

	return (
		<section aria-labelledby="deneme-sonuclarim" className="border-border mt-14 border-t pt-10">
			<SectionHeader
				eyebrow="Deneme geçmişi"
				title={<span id="deneme-sonuclarim">Deneme sonuçlarım</span>}
				description="Çözdüğün sınavlar ve hazırlanan analiz raporları."
			/>
			{error && (
				<p className="text-destructive">
					Deneme sonuçların yüklenemedi, sayfayı yenileyip tekrar dene.
				</p>
			)}
			{!error && results === null && <ReportListSkeleton />}
			{!error && results !== null && results.length === 0 && (
				<div className="after-skeleton bg-card rounded-2xl border p-8 text-center">
					<p className="text-muted-foreground mb-4">
						Henüz deneme çözmedin. Giriş yapmışken çözdüğün denemeler ve raporları burada görünür.
					</p>
					<Link href="/deneme-sinavlari" className={buttonVariants()}>
						<Target aria-hidden="true" /> Ücretsiz deneme çöz
					</Link>
				</div>
			)}
			{!error && results !== null && results.length > 0 && (
				<ul className="after-skeleton space-y-3">
					{results.map((r) => (
						<li
							key={`${r.tarih}-${r.denemeSlug}`}
							className="bg-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="min-w-0">
								{r.denemeSlug ? (
									<Link
										href={`/deneme-sinavlari/${r.denemeSlug}`}
										className="accent-link text-foreground inline-block font-semibold"
									>
										{r.denemeBaslik}
									</Link>
								) : (
									<p className="text-foreground font-semibold">{r.denemeBaslik}</p>
								)}
								<p className="text-muted-foreground text-sm">
									<strong className="text-foreground">{formatNet(r.net)} net</strong> · {r.dogru}{" "}
									doğru, {r.yanlis} yanlış, {r.bos} boş · {formatDate(r.tarih)}
								</p>
							</div>
							{r.rapor?.hazir && (
								<a
									href={`/rapor/${encodeURIComponent(r.rapor.raporAnahtari)}`}
									target="_blank"
									rel="noopener"
									onClick={() =>
										trackDeneme("rapor_ac_tiklama", r.denemeBaslik, { yer: "derslerim" })
									}
									className={cn(buttonVariants({ size: "sm" }), "shrink-0")}
								>
									<FileText aria-hidden="true" /> Raporu aç
								</a>
							)}
							{r.rapor && !r.rapor.hazir && (
								<span className="text-muted-foreground flex shrink-0 items-center gap-2 text-sm">
									<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Rapor hazırlanıyor
								</span>
							)}
							{!r.rapor && (
								<span className="text-muted-foreground shrink-0 text-sm">Rapor istenmedi</span>
							)}
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
