"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { aracPath } from "@/lib/hesaplama/araclar";
import {
	agirlikliNet,
	LGS_DERSLER,
	LGS_YANLIS_BOLEN,
	type LgsDersId,
	type LgsNetler,
	lgsPuani,
	net,
	sayi,
} from "@/lib/hesaplama/lgs";
import { adetOku, KartKutusu, SayiAlani, SonucPaneli } from "./alanlar";

type Girdi = Record<LgsDersId, { dogru: string; yanlis: string }>;

const BOS: Girdi = Object.fromEntries(
	LGS_DERSLER.map((ders) => [ders.id, { dogru: "", yanlis: "" }]),
) as Girdi;

/**
 * LGS calculator. `mod="puan"` shows the estimated score first; `mod="net"` shows the nets first
 * and links to the score page.
 */
export function LgsHesaplayici({ mod }: Readonly<{ mod: "puan" | "net" }>) {
	const [girdi, setGirdi] = useState<Girdi>(BOS);

	const sonuc = useMemo(() => {
		const netler = {} as LgsNetler;
		const hatalar: LgsDersId[] = [];
		let dolu = false;
		for (const ders of LGS_DERSLER) {
			const dogru = adetOku(girdi[ders.id].dogru);
			const yanlis = adetOku(girdi[ders.id].yanlis);
			if (dogru || yanlis) dolu = true;
			if (dogru < 0 || yanlis < 0 || dogru + yanlis > ders.soru) hatalar.push(ders.id);
			netler[ders.id] = net({ dogru, yanlis }, LGS_YANLIS_BOLEN);
		}
		const toplamNet = LGS_DERSLER.reduce((sum, ders) => sum + netler[ders.id], 0);
		return {
			netler,
			hatalar,
			dolu,
			toplamNet,
			agirlikli: agirlikliNet(netler),
			puan: lgsPuani(netler),
		};
	}, [girdi]);

	const guncelle = (id: LgsDersId, alan: "dogru" | "yanlis", value: string) =>
		setGirdi((prev) => ({ ...prev, [id]: { ...prev[id], [alan]: value } }));

	const gecerli = sonuc.hatalar.length === 0;

	return (
		<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
			<KartKutusu>
				<form
					onSubmit={(event) => event.preventDefault()}
					aria-label="LGS doğru ve yanlış sayıları"
				>
					{(["Sözel", "Sayısal"] as const).map((oturum) => (
						<fieldset key={oturum} className="mb-5 last:mb-0">
							<legend className="font-display mb-3 text-base font-bold">{oturum} bölüm</legend>
							<div className="flex flex-col gap-3">
								{LGS_DERSLER.filter((ders) => ders.oturum === oturum).map((ders) => {
									const hatali = sonuc.hatalar.includes(ders.id);
									return (
										<div
											key={ders.id}
											className="grid grid-cols-[1fr_4.5rem_4.5rem_4rem] items-end gap-2 sm:grid-cols-[1fr_5.5rem_5.5rem_4.5rem] sm:gap-3"
										>
											<div className="min-w-0 pb-2.5">
												<p className="truncate text-sm font-semibold" title={ders.ad}>
													{ders.kisaAd}
												</p>
												<p className="text-muted-foreground text-xs">
													{ders.soru} soru · katsayı {ders.katsayi}
												</p>
											</div>
											<SayiAlani
												label="Doğru"
												value={girdi[ders.id].dogru}
												onChange={(v) => guncelle(ders.id, "dogru", v)}
												max={ders.soru}
												invalid={hatali}
											/>
											<SayiAlani
												label="Yanlış"
												value={girdi[ders.id].yanlis}
												onChange={(v) => guncelle(ders.id, "yanlis", v)}
												max={ders.soru}
												invalid={hatali}
											/>
											<div className="flex flex-col gap-1.5">
												<span className="text-muted-foreground text-xs font-semibold">Net</span>
												<output className="bg-muted flex h-11 items-center justify-center rounded-xl text-base font-bold tabular-nums">
													{hatali ? "–" : sayi(sonuc.netler[ders.id])}
												</output>
											</div>
											{hatali && (
												<p className="text-destructive col-span-4 text-xs font-medium" role="alert">
													{ders.kisaAd} testinde {ders.soru} soru var; doğru ve yanlış toplamı{" "}
													{ders.soru}'yi geçemez.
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
						onClick={() => setGirdi(BOS)}
						disabled={!sonuc.dolu}
					>
						<RotateCcw className="size-4" aria-hidden="true" />
						Temizle
					</Button>
				</form>
			</KartKutusu>

			<div className="flex flex-col gap-4 lg:sticky lg:top-24">
				{mod === "puan" ? (
					<SonucPaneli
						etiket="Tahmini LGS puanı (500 üzerinden)"
						deger={gecerli ? sayi(sonuc.puan, 2) : "–"}
						altBilgi="MEB'in formülüyle ve 2026 sınavının verileriyle yapılan bir tahmindir. Gerçek puan, o yılki sınavın ortalamasına ve standart sapmasına göre değişir."
					>
						<NetOzeti toplamNet={sonuc.toplamNet} agirlikli={sonuc.agirlikli} gecerli={gecerli} />
					</SonucPaneli>
				) : (
					<SonucPaneli
						etiket="Toplam net (90 soru üzerinden)"
						deger={gecerli ? sayi(sonuc.toplamNet) : "–"}
						altBilgi="3 yanlış 1 doğruyu götürür: her testte net = doğru − yanlış ÷ 3."
					>
						<p className="text-bone/90 text-sm">
							Ağırlıklı net: <strong>{gecerli ? sayi(sonuc.agirlikli) : "–"}</strong> / 270
						</p>
						<p className="text-bone/90 mt-1 text-sm">
							Tahmini puan: <strong>{gecerli ? sayi(sonuc.puan, 2) : "–"}</strong>
						</p>
					</SonucPaneli>
				)}
				{mod === "net" ? (
					<Link
						href={aracPath("lgs-puan-hesaplama")}
						className="text-primary text-sm font-semibold underline underline-offset-4"
					>
						Bu netlerle puanının nasıl hesaplandığını gör: LGS puan hesaplama
					</Link>
				) : (
					<Link
						href="/deneme-sinavlari"
						className="text-primary text-sm font-semibold underline underline-offset-4"
					>
						Netlerini bilmiyor musun? Ücretsiz bir deneme çöz, netin hemen çıksın.
					</Link>
				)}
			</div>
		</div>
	);
}

function NetOzeti({
	toplamNet,
	agirlikli,
	gecerli,
}: Readonly<{ toplamNet: number; agirlikli: number; gecerli: boolean }>) {
	return (
		<dl className="grid grid-cols-2 gap-3 text-sm">
			<div className="rounded-2xl bg-white/5 p-3">
				<dt className="text-bone/70">Toplam net</dt>
				<dd className="font-display text-xl font-bold tabular-nums">
					{gecerli ? sayi(toplamNet) : "–"} <span className="text-bone/60 text-sm">/ 90</span>
				</dd>
			</div>
			<div className="rounded-2xl bg-white/5 p-3">
				<dt className="text-bone/70">Ağırlıklı net</dt>
				<dd className="font-display text-xl font-bold tabular-nums">
					{gecerli ? sayi(agirlikli) : "–"} <span className="text-bone/60 text-sm">/ 270</span>
				</dd>
			</div>
		</dl>
	);
}
