import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { LgsHesaplayici } from "@/components/features/hesaplama/lgs-hesaplayici";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { LGS_DERSLER, netBasinaPuan, sayi } from "@/lib/hesaplama/lgs";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("lgs-puan-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "LGS puanı nasıl hesaplanır?",
		cevap:
			"Her testte doğru sayısından yanlış sayısının üçte biri çıkarılarak net bulunur. MEB her testin netini o testi alan tüm öğrencilerin ortalamasına ve standart sapmasına göre standart puana çevirir. Türkçe, matematik ve fen standart puanları 4, inkılap tarihi, din kültürü ve yabancı dil 1 katsayıyla toplanır. Bu toplam, sınavdaki en düşük ve en yüksek değerlere göre 100 ile 500 arasına ölçeklenir.",
	},
	{
		soru: "LGS'de 3 yanlış 1 doğruyu götürür mü?",
		cevap:
			"Evet. LGS'de her testte üç yanlış cevap bir doğru cevabı götürür. Boş bırakılan sorular neti etkilemez.",
	},
	{
		soru: "Bu araç kesin puanımı gösterir mi?",
		cevap:
			"Hayır. Gerçek puan, o yıl sınava giren tüm öğrencilerin sonuçlarına göre hesaplanır ve sınavdan önce bilinemez. Bu araç MEB'in yöntemini 2026 LGS'nin yayımlanmış verileriyle uygular ve size yakın bir tahmin verir.",
	},
	{
		soru: "Hangi ders LGS puanını daha çok etkiler?",
		cevap:
			"Türkçe, matematik ve fen bilimleri 4 katsayılıdır, bu yüzden bu derslerdeki bir net, inkılap tarihi, din kültürü ve yabancı dildeki bir netten yaklaşık 2–3 kat daha fazla puan getirir.",
	},
	{
		soru: "LGS'de kaç soru var, süre ne kadar?",
		cevap:
			"LGS iki oturumdan oluşur. Sözel oturumda Türkçe, inkılap tarihi, din kültürü ve yabancı dilden toplam 50 soru için 75 dakika, sayısal oturumda matematik ve fen bilimlerinden toplam 40 soru için 80 dakika verilir.",
	},
];

export default function LgsPuanHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("lgs-puan-hesaplama")}
			hesaplayici={<LgsHesaplayici mod="puan" />}
			sss={SSS}
			uyari="Sonuç bir tahmindir. Gerçek LGS puanı, sınava giren tüm öğrencilerin sonuçlarıyla hesaplanır; aynı netler her yıl biraz farklı puana karşılık gelir."
			cta={{
				metin:
					"Puanını tahmin etmek için önce gerçek bir netin olsun: LGS denemesini online çöz, eksik konularını gör.",
				href: "/deneme-sinavlari",
				etiket: "LGS denemelerine git",
			}}
		>
			<Bolum baslik="Bu araç puanı nasıl hesaplıyor?">
				<p>
					Araç, MEB'in LGS başvuru kılavuzunda anlattığı yöntemi adım adım uygular. Önce her
					testteki netini bulur (doğru − yanlış ÷ 3). Sonra bu neti, 2026 LGS'de o testi alan
					öğrencilerin ortalamasına ve dağılımına göre standart puana çevirir. Standart puanlar
					katsayılarıyla toplanır ve 100–500 arasına ölçeklenir.
				</p>
				<p>
					Testlerin ortalama ve dağılım değerleri, MEB'in yayımladığı 2026 Merkezî Sınav
					Raporu'ndaki madde güçlük ve güvenirlik değerlerinden elde edildi. Bu nedenle hiç neti
					olmayan öğrenci yaklaşık 200, bütün soruları doğru yapan öğrenci 500 puan alır.
				</p>
			</Bolum>

			<Bolum baslik="Bir net kaç puan eder?">
				<p>
					Aşağıdaki değerler, bu aracın kullandığı modele göre her testte bir netin puana yaklaşık
					katkısıdır.
				</p>
				<div className="overflow-x-auto">
					<table className="w-full max-w-md text-left text-sm">
						<thead>
							<tr className="border-b">
								<th className="py-2 pr-4 font-semibold">Test</th>
								<th className="py-2 pr-4 font-semibold">Soru</th>
								<th className="py-2 font-semibold">1 net ≈</th>
							</tr>
						</thead>
						<tbody>
							{LGS_DERSLER.map((ders) => (
								<tr key={ders.id} className="border-b last:border-0">
									<td className="py-2 pr-4">{ders.ad}</td>
									<td className="py-2 pr-4 tabular-nums">{ders.soru}</td>
									<td className="py-2 tabular-nums">{sayi(netBasinaPuan(ders.id))} puan</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p>
					Yalnızca netlerini merak ediyorsan{" "}
					<Link
						href={aracPath("lgs-net-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						LGS net hesaplama
					</Link>{" "}
					aracını kullanabilirsin. Sonuç belgendeki yüzdelik dilimle ilindeki liselere bakmak için{" "}
					<Link
						href={aracPath("lgs-lise-tahmini")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						LGS lise tahmini
					</Link>{" "}
					aracı var.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
