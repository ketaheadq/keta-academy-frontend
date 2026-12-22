"use client";

import { useId, useMemo, useState } from "react";
import { sayi } from "@/lib/hesaplama/lgs";
import {
	filtrele,
	ILLER,
	ilceler,
	LISE_TURLERI,
	LISE_TURU_ADI,
	type LiseProgrami,
	type LiseTuru,
	liseleriAyir,
} from "@/lib/hesaplama/lise-yuzdelik";
import { cn } from "@/lib/utils";
import { KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";

const ILK_GOSTERIM = 20;

const SECIM_KUTUSU =
	"border-input bg-background h-11 w-full rounded-xl border px-3 text-base focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none";

function altSatir(program: LiseProgrami, yil: number): string | null {
	if (program.yuzdelik === null) return `${yil} verisi yok`;
	return program.kontenjan === null ? null : `${program.kontenjan} kontenjan`;
}

function ProgramSatiri({ program, yil }: Readonly<{ program: LiseProgrami; yil: number }>) {
	const ayrinti = [
		program.ilce,
		LISE_TURU_ADI[program.tur],
		program.alan,
		program.hazirlik ? "Hazırlık + 4 yıl" : null,
		program.pansiyon ? "Pansiyon var" : null,
		program.dil === "İngilizce" ? null : program.dil,
	].filter(Boolean);
	return (
		<li className="flex items-start justify-between gap-3 border-b py-3 last:border-b-0">
			<div className="min-w-0">
				<p className="leading-snug font-semibold">{program.ad}</p>
				<p className="text-muted-foreground mt-0.5 text-sm leading-snug">{ayrinti.join(" · ")}</p>
			</div>
			<div className="shrink-0 text-right">
				<p className="font-display text-lg font-bold tabular-nums">
					{program.yuzdelik === null ? "–" : `%${sayi(program.yuzdelik)}`}
				</p>
				<p className="text-muted-foreground text-xs">{altSatir(program, yil)}</p>
			</div>
		</li>
	);
}

function ProgramListesi({
	baslik,
	aciklama,
	programlar,
	yil,
}: Readonly<{ baslik: string; aciklama: string; programlar: LiseProgrami[]; yil: number }>) {
	const [hepsi, setHepsi] = useState(false);
	if (programlar.length === 0) return null;
	const gorunen = hepsi ? programlar : programlar.slice(0, ILK_GOSTERIM);
	return (
		<KartKutusu>
			<h2 className="font-display text-lg font-bold">
				{baslik} <span className="text-muted-foreground tabular-nums">({programlar.length})</span>
			</h2>
			<p className="text-muted-foreground mt-1 text-sm leading-relaxed">{aciklama}</p>
			<ul className="mt-2">
				{gorunen.map((program) => (
					<ProgramSatiri key={program.kod} program={program} yil={yil} />
				))}
			</ul>
			{programlar.length > gorunen.length && (
				<button
					type="button"
					onClick={() => setHepsi(true)}
					className="text-primary mt-3 text-sm font-semibold underline underline-offset-4"
				>
					Hepsini göster ({programlar.length})
				</button>
			)}
		</KartKutusu>
	);
}

export function LiseTahmini() {
	const [ilSlug, setIlSlug] = useState(ILLER[0].slug);
	const [yuzdelikMetni, setYuzdelikMetni] = useState("");
	const [turler, setTurler] = useState<LiseTuru[]>([...LISE_TURLERI]);
	const [ilce, setIlce] = useState<string | null>(null);
	const [pansiyon, setPansiyon] = useState(false);
	const ilId = useId();
	const ilceId = useId();
	const pansiyonId = useId();

	const il = ILLER.find((item) => item.slug === ilSlug) ?? ILLER[0];
	const yuzdelik = sayiOku(yuzdelikMetni);
	const gecerli = Number.isFinite(yuzdelik) && yuzdelik > 0 && yuzdelik <= 100;

	const sonuc = useMemo(() => {
		if (!gecerli) return null;
		return liseleriAyir(filtrele(il.programlar, { turler, ilce, pansiyon }), yuzdelik);
	}, [gecerli, il, turler, ilce, pansiyon, yuzdelik]);

	const turDegistir = (tur: LiseTuru) =>
		setTurler((prev) => (prev.includes(tur) ? prev.filter((t) => t !== tur) : [...prev, tur]));

	return (
		<div className="flex flex-col gap-5">
			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<KartKutusu>
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-1.5">
							<label htmlFor={ilId} className="text-muted-foreground text-xs font-semibold">
								İl
							</label>
							<select
								id={ilId}
								value={ilSlug}
								onChange={(event) => {
									setIlSlug(event.target.value);
									setIlce(null);
								}}
								className={SECIM_KUTUSU}
							>
								{ILLER.map((item) => (
									<option key={item.slug} value={item.slug}>
										{item.ad}
									</option>
								))}
							</select>
						</div>
						<SayiAlani
							label="Yüzdelik dilimin (%)"
							value={yuzdelikMetni}
							onChange={setYuzdelikMetni}
							max={100}
							step="any"
							placeholder="Örn. 7,5"
							invalid={yuzdelikMetni !== "" && !gecerli}
						/>
						<div className="flex flex-col gap-1.5">
							<label htmlFor={ilceId} className="text-muted-foreground text-xs font-semibold">
								İlçe
							</label>
							<select
								id={ilceId}
								value={ilce ?? ""}
								onChange={(event) => setIlce(event.target.value || null)}
								className={SECIM_KUTUSU}
							>
								<option value="">Tüm ilçeler</option>
								{ilceler(il.programlar).map((item) => (
									<option key={item} value={item}>
										{item}
									</option>
								))}
							</select>
						</div>
						<div className="flex items-center gap-3 sm:pt-6">
							<input
								id={pansiyonId}
								type="checkbox"
								checked={pansiyon}
								onChange={(event) => setPansiyon(event.target.checked)}
								className="accent-primary size-5 shrink-0"
							/>
							<label htmlFor={pansiyonId} className="text-sm leading-snug">
								Yalnızca pansiyonu olanlar
							</label>
						</div>
					</div>
					<fieldset className="mt-5">
						<legend className="text-muted-foreground text-xs font-semibold">Okul türü</legend>
						<div className="mt-2 flex flex-wrap gap-2">
							{LISE_TURLERI.map((tur) => {
								const secili = turler.includes(tur);
								return (
									<button
										key={tur}
										type="button"
										aria-pressed={secili}
										onClick={() => turDegistir(tur)}
										className={cn(
											"rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
											secili
												? "border-primary bg-primary text-primary-foreground"
												: "bg-background text-muted-foreground",
										)}
									>
										{LISE_TURU_ADI[tur]}
									</button>
								);
							})}
						</div>
					</fieldset>
				</KartKutusu>

				<div className="lg:sticky lg:top-24">
					<SonucPaneli
						etiket={`${il.ad}: ${il.yil} sınırının içinde kalan program`}
						deger={sonuc ? sonuc.icinde.length : "–"}
						altBilgi={
							sonuc
								? `Sınıra yakın ${sonuc.yakin.length} program daha var. ${il.yil} yerleştirme verisiyle yapılmış bir karşılaştırmadır, yerleşme garantisi değildir.`
								: "Yüzdelik dilimini gir; okulların geçen yılki en düşük yüzdelikleriyle karşılaştıralım."
						}
					/>
				</div>
			</div>

			{sonuc && (
				<>
					<ProgramListesi
						baslik={`${il.yil} sınırının içinde`}
						aciklama={`${il.yil}'te bu programlara yerleşen son öğrencinin yüzdeliği seninkiyle aynı ya da daha yüksekti. Sınıra en yakın olanlar üstte.`}
						programlar={sonuc.icinde}
						yil={il.yil}
					/>
					<ProgramListesi
						baslik="Sınıra yakın"
						aciklama={`${il.yil}'te bu programların sınırı senin yüzdeliğinden biraz daha iyiydi. Sınırlar her yıl değiştiği için tercih listesinde yer verilebilir.`}
						programlar={sonuc.yakin}
						yil={il.yil}
					/>
					<ProgramListesi
						baslik={`${il.yil} verisi olmayanlar`}
						aciklama="Bu programlar geçen yıl öğrenci almadı ya da rehberde yüzdeliği yazmıyor."
						programlar={sonuc.verisiz}
						yil={il.yil}
					/>
				</>
			)}

			<p className="text-muted-foreground text-sm leading-relaxed">
				Kaynak:{" "}
				<a
					href={il.kaynakUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="text-primary font-semibold underline underline-offset-4"
				>
					{il.kaynak}
				</a>{" "}
				({il.yil} en düşük yüzdelik dilimleri).
			</p>
		</div>
	);
}
