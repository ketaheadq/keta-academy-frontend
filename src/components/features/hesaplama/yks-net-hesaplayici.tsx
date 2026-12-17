"use client";

import { useMemo, useState } from "react";
import { sayi } from "@/lib/hesaplama/lgs";
import { AYT_TESTLERI, TYT_TESTLERI, type YksTest } from "@/lib/hesaplama/yks";
import { SonucPaneli } from "./alanlar";
import {
	dersNetleri,
	OturumSecici,
	testNeti,
	useYksGirdi,
	type YksGirdi,
	YksGirisFormu,
} from "./yks-girdi";

type Oturum = "TYT" | "AYT";

const TESTLER: Record<Oturum, readonly YksTest[]> = { TYT: TYT_TESTLERI, AYT: AYT_TESTLERI };

function hesapla(testler: readonly YksTest[], girdi: YksGirdi) {
	const { dersNet, hatalar } = dersNetleri(testler, girdi);
	const testNet = Object.fromEntries(testler.map((test) => [test.id, testNeti(test, dersNet)]));
	const toplamNet = Object.values(testNet).reduce((a, b) => a + b, 0);
	return { dersNet, testNet, hatalar, toplamNet };
}

export function YksNetHesaplayici() {
	const [oturum, setOturum] = useState<Oturum>("TYT");
	const { girdi, guncelle, temizle } = useYksGirdi();
	const testler = TESTLER[oturum];
	const sonuc = useMemo(() => hesapla(testler, girdi), [testler, girdi]);
	const tyt = useMemo(() => hesapla(TYT_TESTLERI, girdi), [girdi]);

	const gecerli = sonuc.hatalar.size === 0;
	const toplamSoru = oturum === "TYT" ? 120 : 160;
	// ÖSYM computes TYT scores only for candidates with at least 0.5 net in Türkçe or Temel Matematik.
	const tytBaraj =
		(tyt.dersNet["tyt-turkce"] ?? 0) >= 0.5 || (tyt.dersNet["tyt-matematik"] ?? 0) >= 0.5;

	return (
		<div className="flex flex-col gap-5">
			<OturumSecici oturumlar={["TYT", "AYT"] as const} oturum={oturum} onChange={setOturum} />

			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<YksGirisFormu
					oturum={oturum}
					testler={testler}
					girdi={girdi}
					guncelle={guncelle}
					temizle={temizle}
					dersNet={sonuc.dersNet}
					hatalar={sonuc.hatalar}
				/>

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
