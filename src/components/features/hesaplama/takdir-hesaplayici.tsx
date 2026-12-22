"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sayi } from "@/lib/hesaplama/lgs";
import { agirlikliOrtalama, belge } from "@/lib/hesaplama/okul";
import { KartKutusu, SayiAlani, SonucPaneli, sayiOku } from "./alanlar";

interface Satir {
	key: number;
	ad: string;
	saat: string;
	puan: string;
}

let nextKey = 0;
const yeniSatir = (ad = ""): Satir => ({ key: nextKey++, ad, saat: "", puan: "" });

const BASLANGIC = [
	"Türkçe",
	"Matematik",
	"Fen Bilimleri",
	"Sosyal Bilgiler / İnkılap",
	"İngilizce",
	"Din Kültürü",
];

const BELGE_ADI = { takdir: "Takdir belgesi", tesekkur: "Teşekkür belgesi" } as const;

const dersAdi = (satir: Satir, index: number) => satir.ad || `${index + 1}. ders`;

function sonucAciklamasi(ortalama: number | null, sonucBelge: ReturnType<typeof belge>): string {
	if (ortalama === null) return "En az bir dersin saatini ve puanını gir.";
	if (sonucBelge) return `${BELGE_ADI[sonucBelge]} puanına ulaşıyorsun.`;
	return "Teşekkür belgesi için ortalamanın en az 70 olması gerekir.";
}

export function TakdirHesaplayici() {
	const [satirlar, setSatirlar] = useState<Satir[]>(() => BASLANGIC.map((ad) => yeniSatir(ad)));

	const sonuc = useMemo(() => {
		const sayilar = satirlar.map((satir) => ({
			saat: sayiOku(satir.saat),
			puan: sayiOku(satir.puan),
		}));
		const ortalama = agirlikliOrtalama(sayilar);
		const dusuk = satirlar.filter((satir, i) => {
			const puan = sayilar[i].puan;
			return Number.isFinite(puan) && puan < 50 && satir.saat !== "";
		});
		return { ortalama, dusuk };
	}, [satirlar]);

	const guncelle = (key: number, alan: "ad" | "saat" | "puan", value: string) =>
		setSatirlar((prev) =>
			prev.map((satir) => (satir.key === key ? { ...satir, [alan]: value } : satir)),
		);

	const sonucBelge = sonuc.ortalama === null ? null : belge(sonuc.ortalama);
	const sonrakiSinir = sonucBelge === "tesekkur" ? 85 : 70;
	const eksik =
		sonuc.ortalama === null || sonucBelge === "takdir" ? null : sonrakiSinir - sonuc.ortalama;

	return (
		<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
			<KartKutusu>
				<form
					onSubmit={(event) => event.preventDefault()}
					aria-label="Ders puanları ve haftalık ders saatleri"
				>
					<div className="text-muted-foreground mb-2 grid grid-cols-[1fr_4.5rem_5rem_2.5rem] gap-2 text-xs font-semibold sm:grid-cols-[1fr_5.5rem_6rem_2.5rem] sm:gap-3">
						<span>Ders</span>
						<span>Haftalık saat</span>
						<span>Puan</span>
						<span className="sr-only">Sil</span>
					</div>
					<ul className="flex flex-col gap-2.5">
						{satirlar.map((satir, index) => (
							<li
								key={satir.key}
								className="grid grid-cols-[1fr_4.5rem_5rem_2.5rem] items-center gap-2 sm:grid-cols-[1fr_5.5rem_6rem_2.5rem] sm:gap-3"
							>
								<Input
									aria-label={`${index + 1}. dersin adı`}
									value={satir.ad}
									placeholder="Ders adı"
									onChange={(event) => guncelle(satir.key, "ad", event.target.value)}
									className="h-11 px-3 text-sm md:text-sm"
								/>
								<SayiAlani
									label={`${dersAdi(satir, index)} haftalık ders saati`}
									srOnlyLabel
									value={satir.saat}
									onChange={(v) => guncelle(satir.key, "saat", v)}
									min={1}
									max={20}
									placeholder="saat"
								/>
								<SayiAlani
									label={`${dersAdi(satir, index)} puanı`}
									srOnlyLabel
									value={satir.puan}
									onChange={(v) => guncelle(satir.key, "puan", v)}
									min={0}
									max={100}
									step="any"
									placeholder="puan"
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									aria-label={`${dersAdi(satir, index)} satırını sil`}
									onClick={() => setSatirlar((prev) => prev.filter((s) => s.key !== satir.key))}
								>
									<X className="size-4" aria-hidden="true" />
								</Button>
							</li>
						))}
					</ul>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="mt-4"
						onClick={() => setSatirlar((prev) => [...prev, yeniSatir()])}
					>
						<Plus className="size-4" aria-hidden="true" />
						Ders ekle
					</Button>
					<p className="text-muted-foreground mt-4 text-xs leading-relaxed">
						Haftalık ders saatlerini karnende ya da e-Okul'da görebilirsin. Puan olarak o dersin
						dönem puanını gir; saat ya da puanı boş kalan dersler hesaba katılmaz.
					</p>
				</form>
			</KartKutusu>

			<div className="flex flex-col gap-4 lg:sticky lg:top-24">
				<SonucPaneli
					etiket="Ağırlıklı ortalama"
					deger={sonuc.ortalama === null ? "–" : sayi(sonuc.ortalama)}
					altBilgi={sonucAciklamasi(sonuc.ortalama, sonucBelge)}
				>
					{eksik !== null && eksik > 0 && (
						<p className="text-bone/90 text-sm">
							{sonucBelge === "tesekkur" ? "Takdire" : "Teşekküre"} {sayi(eksik)} puan kaldı.
						</p>
					)}
				</SonucPaneli>
				{sonuc.dusuk.length > 0 && (
					<p className="text-destructive text-sm font-medium" role="alert">
						50'nin altında puanın olan ders var (
						{sonuc.dusuk.map((s) => s.ad || "adsız ders").join(", ")}
						). Lisede belge için tüm derslerden başarılı olmak gerekir.
					</p>
				)}
			</div>
		</div>
	);
}
