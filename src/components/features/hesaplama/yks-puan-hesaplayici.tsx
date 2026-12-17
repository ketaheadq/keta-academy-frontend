"use client";

import { useId, useMemo, useState } from "react";
import { sayi } from "@/lib/hesaplama/lgs";
import { AYT_TESTLERI, obpHesapla, TYT_TESTLERI, type YksTest } from "@/lib/hesaplama/yks";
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
import { KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";
import { dersNetleri, OturumSecici, useYksGirdi, type YksGirdi, YksGirisFormu } from "./yks-girdi";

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

function hesapla(girdi: YksGirdi) {
	const { dersNet, hatalar } = dersNetleri(TUM_TESTLER, girdi);
	const netler = puanNetleri(dersNet, TUM_TESTLER);
	const puanlar = Object.fromEntries(PUAN_TURLERI.map((tur) => [tur, yksPuani(tur, netler).puan]));
	return { dersNet, hatalar, puanlar: puanlar as Record<PuanTuru, number | null> };
}

export function YksPuanHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>("TYT");
	const { girdi, guncelle, temizle } = useYksGirdi();
	const [diploma, setDiploma] = useState("");
	const [yerlesti, setYerlesti] = useState(false);
	const checkboxId = useId();

	const sonuc = useMemo(() => hesapla(girdi), [girdi]);
	const testler = TESTLER[oturum];
	const gecerli = sonuc.hatalar.size === 0;

	const diplomaNotu = sayiOku(diploma);
	const diplomaGecerli = Number.isFinite(diplomaNotu) && diplomaNotu >= 0 && diplomaNotu <= 100;
	const obp = diplomaGecerli ? obpHesapla(diplomaNotu, yerlesti) : null;

	// The headline is the best score type the student has, so a SAY student sees SAY first.
	let enIyi: { tur: PuanTuru; puan: number | null } = { tur: "TYT", puan: sonuc.puanlar.TYT };
	for (const tur of PUAN_TURLERI) {
		const puan = sonuc.puanlar[tur];
		if (tur === "TYT" || puan === null) continue;
		if (enIyi.tur === "TYT" || enIyi.puan === null || puan > enIyi.puan) enIyi = { tur, puan };
	}

	return (
		<div className="flex flex-col gap-5">
			<OturumSecici
				oturumlar={["TYT", "AYT", "YDT"] as const}
				oturum={oturum}
				onChange={setOturum}
			/>

			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<div className="flex flex-col gap-5">
					<YksGirisFormu
						oturum={oturum}
						testler={testler}
						girdi={girdi}
						guncelle={guncelle}
						temizle={temizle}
						dersNet={sonuc.dersNet}
						hatalar={sonuc.hatalar}
						ust={
							oturum === "AYT" && (
								<p className="text-muted-foreground mb-4 text-sm">
									Yalnızca girdiğin testleri doldur; boş testler puana 0 net olarak girer.
								</p>
							)
						}
					/>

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
