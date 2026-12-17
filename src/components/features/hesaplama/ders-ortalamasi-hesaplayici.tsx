"use client";

import { useMemo, useState } from "react";
import { sayi } from "@/lib/hesaplama/lgs";
import { liseDonemPuani, ortalama, ortaokulDonemPuani } from "@/lib/hesaplama/okul";
import { cn } from "@/lib/utils";
import { KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";

type Kademe = "ortaokul" | "lise";

const oku = (values: string[]) =>
	values.map(sayiOku).filter((v) => Number.isFinite(v) && v >= 0 && v <= 100);

function Grup({
	baslik,
	degerler,
	setDegerler,
	etiket,
}: Readonly<{
	baslik: string;
	degerler: string[];
	setDegerler: (values: string[]) => void;
	etiket: string;
}>) {
	return (
		<fieldset>
			<legend className="font-display mb-2 text-sm font-bold">{baslik}</legend>
			<div className="grid grid-cols-3 gap-2 sm:gap-3">
				{degerler.map((value, index) => (
					<SayiAlani
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length list of boxes
						key={index}
						label={`${index + 1}. ${etiket}`}
						value={value}
						onChange={(next) => setDegerler(degerler.map((v, i) => (i === index ? next : v)))}
						min={0}
						max={100}
						step="any"
						placeholder="–"
					/>
				))}
			</div>
		</fieldset>
	);
}

export function DersOrtalamasiHesaplayici() {
	const [kademe, setKademe] = useState<Kademe>("lise");
	const [sinavlar, setSinavlar] = useState(["", "", ""]);
	const [performanslar, setPerformanslar] = useState(["", "", ""]);
	const [projeler, setProjeler] = useState([""]);
	const [birinci, setBirinci] = useState("");
	const [ikinci, setIkinci] = useState("");

	const donemPuani = useMemo(() => {
		if (kademe === "ortaokul") {
			return ortaokulDonemPuani({
				sinavlar: oku(sinavlar),
				projeler: oku(projeler),
				etkinlikler: oku(performanslar),
			});
		}
		return liseDonemPuani([...oku(sinavlar), ...oku(performanslar), ...oku(projeler)]);
	}, [kademe, sinavlar, performanslar, projeler]);

	const d1 = sayiOku(birinci);
	const d2 = sayiOku(ikinci);
	const yilSonu = Number.isFinite(d1) && Number.isFinite(d2) ? ortalama([d1, d2]) : null;
	const gecti =
		yilSonu === null
			? null
			: yilSonu >= 50 || (kademe === "lise" && Number.isFinite(d2) && d2 >= 70);

	return (
		<div className="flex flex-col gap-5">
			<div
				role="tablist"
				aria-label="Okul kademesi"
				className="bg-muted inline-flex w-fit rounded-full p-1"
			>
				{(
					[
						["lise", "Lise (9–12)"],
						["ortaokul", "Ortaokul (6–8)"],
					] as const
				).map(([value, label]) => (
					<button
						key={value}
						type="button"
						role="tab"
						aria-selected={kademe === value}
						onClick={() => setKademe(value)}
						className={cn(
							"rounded-full px-5 py-2 text-sm font-semibold transition-colors",
							kademe === value ? "bg-primary text-primary-foreground" : "text-foreground/75",
						)}
					>
						{label}
					</button>
				))}
			</div>

			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<div className="flex flex-col gap-5">
					<KartKutusu className="flex flex-col gap-5">
						<h2 className="font-display text-base font-bold">1. Dönem puanı</h2>
						<Grup
							baslik="Yazılı sınavlar"
							etiket="yazılı"
							degerler={sinavlar}
							setDegerler={setSinavlar}
						/>
						<Grup
							baslik={
								kademe === "ortaokul"
									? "Ders etkinliklerine katılım (performans)"
									: "Performans görevleri"
							}
							etiket="performans"
							degerler={performanslar}
							setDegerler={setPerformanslar}
						/>
						<Grup baslik="Proje" etiket="proje" degerler={projeler} setDegerler={setProjeler} />
						<p className="text-muted-foreground text-xs leading-relaxed">
							{kademe === "ortaokul"
								? "Ortaokulda proje ve etkinlik puanlarının ortalaması bir not sayılır, yazılılarla birlikte ortalaması alınır. Boş kutular hesaba katılmaz."
								: "Lisede yazılı, performans ve proje puanlarının hepsi eşit sayılır ve aritmetik ortalaması alınır. Boş kutular hesaba katılmaz."}
						</p>
					</KartKutusu>

					<KartKutusu className="flex flex-col gap-4">
						<h2 className="font-display text-base font-bold">2. Yıl sonu puanı</h2>
						<div className="grid grid-cols-2 gap-3">
							<SayiAlani
								label="1. dönem puanı"
								value={birinci}
								onChange={setBirinci}
								step="any"
								max={100}
								placeholder="–"
							/>
							<SayiAlani
								label="2. dönem puanı"
								value={ikinci}
								onChange={setIkinci}
								step="any"
								max={100}
								placeholder="–"
							/>
						</div>
						{donemPuani !== null && (
							<button
								type="button"
								className="text-primary w-fit text-sm font-semibold underline underline-offset-4"
								onClick={() => (birinci === "" ? setBirinci : setIkinci)(donemPuani.toFixed(2))}
							>
								Yukarıdaki dönem puanını {birinci === "" ? "1." : "2."} döneme yaz
							</button>
						)}
						<p className="text-muted-foreground text-xs leading-relaxed">
							{kademe === "lise"
								? "Lisede bir dersten geçmek için yıl sonu puanının en az 50 olması ya da 2. dönem puanının en az 70 olması yeterlidir."
								: "Ortaokulda yıl sonu puanı 50'nin altında kalan dersler sınıf geçmeyi etkileyebilir. Ayrıntıyı okulundan öğren."}
						</p>
					</KartKutusu>
				</div>

				<div className="flex flex-col gap-4 lg:sticky lg:top-24">
					<SonucPaneli
						etiket="Dönem puanı"
						deger={donemPuani === null ? "–" : sayi(donemPuani)}
						altBilgi="e-Okul puanları yuvarlayabilir, küçük farklar bundan gelir."
					>
						<p className="text-bone/90 text-sm">
							Yıl sonu puanı:{" "}
							<strong className="tabular-nums">{yilSonu === null ? "–" : sayi(yilSonu)}</strong>
						</p>
						{gecti !== null && (
							<p className="text-bone/90 mt-1 text-sm">
								{gecti
									? "Bu dersten geçme puanına ulaşıyorsun."
									: "Bu derste yıl sonu puanı 50'nin altında kalıyor."}
							</p>
						)}
					</SonucPaneli>
				</div>
			</div>
		</div>
	);
}
