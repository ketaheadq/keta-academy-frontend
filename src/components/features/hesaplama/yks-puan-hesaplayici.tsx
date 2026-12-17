"use client";

import { RotateCcw } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { net, sayi } from "@/lib/hesaplama/lgs";
import {
	AYT_TESTLERI,
	obpHesapla,
	TYT_TESTLERI,
	YKS_YANLIS_BOLEN,
	type YksTest,
} from "@/lib/hesaplama/yks";
import {
	PUAN_TURLERI,
	PUAN_TURU_ADI,
	type PuanTuru,
	puanNetleri,
	siraTahmini,
	YKS_VERI_YILI,
	yksPuani,
	yuvarlakSira,
} from "@/lib/hesaplama/yks-puan";
import { cn } from "@/lib/utils";
import { adetOku, KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";

type Girdi = Record<string, { dogru: string; yanlis: string }>;
type Oturum = "TYT" | "AYT" | "YDT";

const YDT_TESTI: YksTest = {
	id: "ydt",
	ad: "Yabancı Dil Testi",
	dersler: [{ id: "ydt", ad: "Yabancı Dil", soru: 80 }],
};

const TESTLER: Record<Oturum, readonly YksTest[]> = {
	TYT: TYT_TESTLERI,
	AYT: AYT_TESTLERI,
	YDT: [YDT_TESTI],
};

const TUM_TESTLER = [...TYT_TESTLERI, ...AYT_TESTLERI, YDT_TESTI];

const tamSayi = new Intl.NumberFormat("tr-TR");

function hesapla(girdi: Girdi) {
	const dersNet: Record<string, number> = {};
	const hatalar = new Set<string>();
	for (const test of TUM_TESTLER) {
		for (const ders of test.dersler) {
			const dogru = adetOku(girdi[ders.id]?.dogru ?? "");
			const yanlis = adetOku(girdi[ders.id]?.yanlis ?? "");
			if (dogru < 0 || yanlis < 0 || dogru + yanlis > ders.soru) hatalar.add(ders.id);
			dersNet[ders.id] = net({ dogru, yanlis }, YKS_YANLIS_BOLEN);
		}
	}
	const netler = puanNetleri(dersNet, TUM_TESTLER);
	const puanlar = Object.fromEntries(PUAN_TURLERI.map((tur) => [tur, yksPuani(tur, netler).puan]));
	return { dersNet, hatalar, puanlar: puanlar as Record<PuanTuru, number | null> };
}

function testNeti(test: YksTest, dersNet: Record<string, number>) {
	return test.dersler.reduce((acc, ders) => acc + (dersNet[ders.id] ?? 0), 0);
}

export function YksPuanHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>("TYT");
	const [girdi, setGirdi] = useState<Girdi>({});
	const [diploma, setDiploma] = useState("");
	const [yerlesti, setYerlesti] = useState(false);
	const checkboxId = useId();

	const sonuc = useMemo(() => hesapla(girdi), [girdi]);
	const testler = TESTLER[oturum];
	const gecerli = sonuc.hatalar.size === 0;

	const diplomaNotu = sayiOku(diploma);
	const diplomaGecerli = Number.isFinite(diplomaNotu) && diplomaNotu >= 0 && diplomaNotu <= 100;
	const obp = diplomaGecerli ? obpHesapla(diplomaNotu, yerlesti) : null;

	const guncelle = (id: string, alan: "dogru" | "yanlis", value: string) =>
		setGirdi((prev) => ({
			...prev,
			[id]: { dogru: prev[id]?.dogru ?? "", yanlis: prev[id]?.yanlis ?? "", [alan]: value },
		}));

	// The headline is the best score type the student has, so a SAY student sees SAY first.
	let enIyi: { tur: PuanTuru; puan: number | null } = { tur: "TYT", puan: sonuc.puanlar.TYT };
	for (const tur of PUAN_TURLERI) {
		const puan = sonuc.puanlar[tur];
		if (tur === "TYT" || puan === null) continue;
		if (enIyi.tur === "TYT" || enIyi.puan === null || puan > enIyi.puan) enIyi = { tur, puan };
	}

	return (
		<div className="flex flex-col gap-5">
			<div
				role="tablist"
				aria-label="Oturum"
				className="bg-muted inline-flex w-fit rounded-full p-1"
			>
				{(["TYT", "AYT", "YDT"] as const).map((item) => (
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
				<div className="flex flex-col gap-5">
					<KartKutusu>
						<form
							onSubmit={(event) => event.preventDefault()}
							aria-label={`${oturum} doğru ve yanlış sayıları`}
						>
							{oturum === "AYT" && (
								<p className="text-muted-foreground mb-4 text-sm">
									Yalnızca girdiğin testleri doldur; boş testler puana 0 net olarak girer.
								</p>
							)}
							{testler.map((test) => (
								<fieldset key={test.id} className="mb-6 last:mb-0">
									<legend className="font-display mb-3 flex w-full items-baseline justify-between gap-3 text-base font-bold">
										<span>{test.ad}</span>
										<span className="text-muted-foreground text-sm font-semibold tabular-nums">
											{gecerli ? sayi(testNeti(test, sonuc.dersNet)) : "–"} net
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

					<KartKutusu>
						<h2 className="font-display text-base font-bold">
							Yerleştirme puanı için (isteğe bağlı)
						</h2>
						<p className="text-muted-foreground mt-1 text-sm leading-relaxed">
							Diploma notunu girersen OBP katkısı eklenmiş yerleştirme puanını da görürsün.
						</p>
						<SayiAlani
							className="mt-4"
							label="Diploma notu (100 üzerinden)"
							value={diploma}
							onChange={setDiploma}
							min={0}
							max={100}
							step="any"
							placeholder="Örn. 87,45"
							invalid={diploma !== "" && !diplomaGecerli}
						/>
						<div className="mt-4 flex items-start gap-3">
							<input
								id={checkboxId}
								type="checkbox"
								checked={yerlesti}
								onChange={(event) => setYerlesti(event.target.checked)}
								className="accent-primary mt-0.5 size-5 shrink-0"
							/>
							<label htmlFor={checkboxId} className="text-sm leading-snug">
								Geçen yılki YKS ile bir programa yerleştim (OBP katsayısı yarıya iner)
							</label>
						</div>
					</KartKutusu>
				</div>

				<div className="flex flex-col gap-4 lg:sticky lg:top-24">
					<SonucPaneli
						etiket={`Tahmini ${PUAN_TURU_ADI[enIyi.tur]}`}
						deger={gecerli && enIyi.puan !== null ? sayi(enIyi.puan) : "–"}
						altBilgi={`${YKS_VERI_YILI} YKS verileriyle yapılmış bir tahmindir, ÖSYM'nin resmî sonucu değildir.`}
					>
						<table className="w-full text-sm">
							<caption className="sr-only">Puan türlerine göre tahmini puan ve sıralama</caption>
							<thead>
								<tr className="text-bone/70 text-left text-xs">
									<th scope="col" className="pb-2 font-semibold">
										Puan türü
									</th>
									<th scope="col" className="pb-2 text-right font-semibold">
										Puan
									</th>
									{obp && (
										<th scope="col" className="pb-2 text-right font-semibold">
											+ OBP
										</th>
									)}
									<th scope="col" className="pb-2 text-right font-semibold">
										{YKS_VERI_YILI} sırası*
									</th>
								</tr>
							</thead>
							<tbody>
								{PUAN_TURLERI.map((tur) => {
									const puan = gecerli ? sonuc.puanlar[tur] : null;
									return (
										<tr key={tur} className="border-bone/15 border-t">
											<th scope="row" className="text-bone/85 py-1.5 text-left font-normal">
												{PUAN_TURU_ADI[tur]}
											</th>
											<td className="py-1.5 text-right font-bold tabular-nums">
												{puan === null ? "–" : sayi(puan)}
											</td>
											{obp && (
												<td className="py-1.5 text-right tabular-nums">
													{puan === null ? "–" : sayi(puan + obp.katki)}
												</td>
											)}
											<td className="py-1.5 text-right tabular-nums">
												{puan === null
													? "–"
													: `~${tamSayi.format(yuvarlakSira(siraTahmini(tur, puan).ustunde))}`}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
						<p className="text-bone/70 mt-3 text-xs leading-relaxed">
							* {YKS_VERI_YILI}'da bu puanı ya da daha yükseğini alan yaklaşık aday sayısı (ÖSYM'nin
							sınav puanı dağılımı, OBP eklenmeden).
							{obp && ` OBP katkısı: ${sayi(obp.katki)} puan.`}
						</p>
					</SonucPaneli>
					{gecerli && sonuc.puanlar.TYT === null && (
						<p className="text-muted-foreground text-sm">
							ÖSYM, puanları yalnızca TYT'de Türkçe ya da Temel Matematik testinden en az 0,5 net
							yapan adaylar için hesaplar.
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
