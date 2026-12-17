"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { net, sayi } from "@/lib/hesaplama/lgs";
import { AYT_TESTLERI, TYT_TESTLERI, YKS_YANLIS_BOLEN, type YksTest } from "@/lib/hesaplama/yks";
import { cn } from "@/lib/utils";
import { adetOku, KartKutusu, SayiAlani, SonucPaneli } from "./alanlar";

type Girdi = Record<string, { dogru: string; yanlis: string }>;
type Oturum = "TYT" | "AYT";

const TESTLER: Record<Oturum, readonly YksTest[]> = { TYT: TYT_TESTLERI, AYT: AYT_TESTLERI };

function hesapla(testler: readonly YksTest[], girdi: Girdi) {
	const dersNet: Record<string, number> = {};
	const hatalar = new Set<string>();
	const testNet: Record<string, number> = {};
	for (const test of testler) {
		let toplam = 0;
		for (const ders of test.dersler) {
			const dogru = adetOku(girdi[ders.id]?.dogru ?? "");
			const yanlis = adetOku(girdi[ders.id]?.yanlis ?? "");
			if (dogru < 0 || yanlis < 0 || dogru + yanlis > ders.soru) hatalar.add(ders.id);
			dersNet[ders.id] = net({ dogru, yanlis }, YKS_YANLIS_BOLEN);
			toplam += dersNet[ders.id];
		}
		testNet[test.id] = toplam;
	}
	const toplamNet = Object.values(testNet).reduce((a, b) => a + b, 0);
	return { dersNet, testNet, hatalar, toplamNet };
}

export function YksNetHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>("TYT");
	const [girdi, setGirdi] = useState<Girdi>({});
	const testler = TESTLER[oturum];
	const sonuc = useMemo(() => hesapla(testler, girdi), [testler, girdi]);
	const tyt = useMemo(() => hesapla(TYT_TESTLERI, girdi), [girdi]);

	const guncelle = (id: string, alan: "dogru" | "yanlis", value: string) =>
		setGirdi((prev) => ({
			...prev,
			[id]: { dogru: prev[id]?.dogru ?? "", yanlis: prev[id]?.yanlis ?? "", [alan]: value },
		}));

	const gecerli = sonuc.hatalar.size === 0;
	const toplamSoru = oturum === "TYT" ? 120 : 160;
	// ÖSYM computes TYT scores only for candidates with at least 0.5 net in Türkçe or Temel Matematik.
	const tytBaraj =
		(tyt.dersNet["tyt-turkce"] ?? 0) >= 0.5 || (tyt.dersNet["tyt-matematik"] ?? 0) >= 0.5;

	return (
		<div className="flex flex-col gap-5">
			<div
				role="tablist"
				aria-label="Oturum"
				className="bg-muted inline-flex w-fit rounded-full p-1"
			>
				{(["TYT", "AYT"] as const).map((item) => (
					<button
						key={item}
						type="button"
						role="tab"
						aria-selected={oturum === item}
						onClick={() => setOturum(item)}
						className={cn(
							"rounded-full px-5 py-2 text-sm font-semibold transition-colors",
							oturum === item ? "bg-primary text-primary-foreground" : "text-foreground/75",
						)}
					>
						{item}
					</button>
				))}
			</div>

			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<KartKutusu>
					<form
						onSubmit={(event) => event.preventDefault()}
						aria-label={`${oturum} doğru ve yanlış sayıları`}
					>
						{testler.map((test) => (
							<fieldset key={test.id} className="mb-6 last:mb-0">
								<legend className="font-display mb-3 flex w-full items-baseline justify-between gap-3 text-base font-bold">
									<span>{test.ad}</span>
									<span className="text-muted-foreground text-sm font-semibold tabular-nums">
										{gecerli ? sayi(sonuc.testNet[test.id]) : "–"} net
									</span>
								</legend>
								<div className="flex flex-col gap-3">
									{test.dersler.map((ders) => {
										const hatali = sonuc.hatalar.has(ders.id);
										return (
											<div
												key={ders.id}
												className="grid grid-cols-[1fr_4.5rem_4.5rem_4rem] items-end gap-2 sm:grid-cols-[1fr_5.5rem_5.5rem_4.5rem] sm:gap-3"
											>
												<div className="min-w-0 pb-2.5">
													<p className="truncate text-sm font-semibold" title={ders.ad}>
														{ders.ad}
													</p>
													<p className="text-muted-foreground text-xs">{ders.soru} soru</p>
												</div>
												<SayiAlani
													label="Doğru"
													value={girdi[ders.id]?.dogru ?? ""}
													onChange={(v) => guncelle(ders.id, "dogru", v)}
													max={ders.soru}
													invalid={hatali}
												/>
												<SayiAlani
													label="Yanlış"
													value={girdi[ders.id]?.yanlis ?? ""}
													onChange={(v) => guncelle(ders.id, "yanlis", v)}
													max={ders.soru}
													invalid={hatali}
												/>
												<div className="flex flex-col gap-1.5">
													<span className="text-muted-foreground text-xs font-semibold">Net</span>
													<output className="bg-muted flex h-11 items-center justify-center rounded-xl text-base font-bold tabular-nums">
														{hatali ? "–" : sayi(sonuc.dersNet[ders.id])}
													</output>
												</div>
												{hatali && (
													<p
														className="text-destructive col-span-4 text-xs font-medium"
														role="alert"
													>
														{ders.ad} bölümünde {ders.soru} soru var; doğru ve yanlış toplamı bunu
														geçemez.
													</p>
												)}
											</div>
										);
									})}
								</div>
							</fieldset>
						))}
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="mt-2"
							onClick={() => setGirdi({})}
						>
							<RotateCcw className="size-4" aria-hidden="true" />
							Temizle
						</Button>
					</form>
				</KartKutusu>

				<div className="flex flex-col gap-4 lg:sticky lg:top-24">
					<SonucPaneli
						etiket={`${oturum} toplam net (${toplamSoru} soru üzerinden)`}
						deger={gecerli ? sayi(sonuc.toplamNet) : "–"}
						altBilgi="4 yanlış 1 doğruyu götürür: net = doğru − yanlış ÷ 4."
					>
						<ul className="flex flex-col gap-1.5 text-sm">
							{testler.map((test) => (
								<li key={test.id} className="flex justify-between gap-3">
									<span className="text-bone/80">{test.ad}</span>
									<strong className="tabular-nums">
										{gecerli ? sayi(sonuc.testNet[test.id]) : "–"}
									</strong>
								</li>
							))}
						</ul>
					</SonucPaneli>
					{oturum === "TYT" && !tytBaraj && (
						<p className="text-muted-foreground text-sm">
							ÖSYM, TYT puanını yalnızca Türkçe ya da Temel Matematik testinden en az 0,5 net yapan
							adaylar için hesaplar.
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
