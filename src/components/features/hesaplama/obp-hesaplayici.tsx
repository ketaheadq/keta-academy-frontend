"use client";

import { useId, useMemo, useState } from "react";
import { sayi } from "@/lib/hesaplama/lgs";
import { obpHesapla } from "@/lib/hesaplama/yks";
import { KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";

const YILLAR = ["9. sınıf", "10. sınıf", "11. sınıf", "12. sınıf"] as const;

export function ObpHesaplayici() {
	const [diploma, setDiploma] = useState("");
	const [yerlesti, setYerlesti] = useState(false);
	const [yillar, setYillar] = useState<string[]>(["", "", "", ""]);
	const checkboxId = useId();

	const yillikOrtalama = useMemo(() => {
		const degerler = yillar.map(sayiOku).filter((v) => Number.isFinite(v) && v >= 0 && v <= 100);
		if (degerler.length === 0) return null;
		return degerler.reduce((a, b) => a + b, 0) / degerler.length;
	}, [yillar]);

	const not = sayiOku(diploma);
	const gecerli = Number.isFinite(not) && not >= 0 && not <= 100;
	const sonuc = gecerli ? obpHesapla(not, yerlesti) : null;
	const varsayilanKatsayi = yerlesti ? "0,06" : "0,12";

	return (
		<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
			<div className="flex flex-col gap-5">
				<KartKutusu>
					<SayiAlani
						label="Diploma notu (100 üzerinden)"
						value={diploma}
						onChange={setDiploma}
						min={0}
						max={100}
						step="any"
						placeholder="Örn. 87,45"
						invalid={diploma !== "" && !gecerli}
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
							Geçen yılki YKS ile bir programa yerleştim (katsayı yarıya iner)
						</label>
					</div>
				</KartKutusu>

				<KartKutusu>
					<h2 className="font-display text-base font-bold">Diploma notunu bilmiyor musun?</h2>
					<p className="text-muted-foreground mt-1 text-sm leading-relaxed">
						Her yılın yıl sonu başarı puanını gir; ortalamalarını alalım. Yıllar arasında haftalık
						ders saatin çok farklıysa e-Okul'daki diploma puanın bundan biraz ayrılabilir.
					</p>
					<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
						{YILLAR.map((yil, index) => (
							<SayiAlani
								key={yil}
								label={yil}
								value={yillar[index]}
								onChange={(value) =>
									setYillar((prev) => prev.map((item, i) => (i === index ? value : item)))
								}
								min={0}
								max={100}
								step="any"
								placeholder="–"
							/>
						))}
					</div>
					{yillikOrtalama !== null && (
						<p className="mt-4 text-sm">
							Yaklaşık diploma notu:{" "}
							<strong className="tabular-nums">{sayi(yillikOrtalama)}</strong>{" "}
							<button
								type="button"
								className="text-primary ml-1 font-semibold underline underline-offset-4"
								onClick={() => setDiploma(yillikOrtalama.toFixed(2))}
							>
								Bunu kullan
							</button>
						</p>
					)}
				</KartKutusu>
			</div>

			<div className="lg:sticky lg:top-24">
				<SonucPaneli
					etiket="Ortaöğretim Başarı Puanı (OBP)"
					deger={sonuc ? sayi(sonuc.obp) : "–"}
					altBilgi={
						sonuc && not < 50
							? "ÖSYM, 50'nin altındaki diploma notunu 50 sayar; bu yüzden OBP en az 250'dir."
							: "OBP = diploma notu × 5. En düşük 250, en yüksek 500."
					}
				>
					<dl className="grid grid-cols-2 gap-3 text-sm">
						<div className="rounded-2xl bg-white/5 p-3">
							<dt className="text-bone/70">YKS puanına katkı</dt>
							<dd className="font-display text-xl font-bold tabular-nums">
								{sonuc ? `+${sayi(sonuc.katki)}` : "–"}
							</dd>
						</div>
						<div className="rounded-2xl bg-white/5 p-3">
							<dt className="text-bone/70">Katsayı</dt>
							<dd className="font-display text-xl font-bold tabular-nums">
								{sonuc ? sayi(sonuc.katsayi, 2) : varsayilanKatsayi}
							</dd>
						</div>
					</dl>
				</SonucPaneli>
			</div>
		</div>
	);
}
