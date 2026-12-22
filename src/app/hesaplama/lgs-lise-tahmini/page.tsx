import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { LiseTahmini } from "@/components/features/hesaplama/lise-tahmini";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { ILLER } from "@/lib/hesaplama/lise-yuzdelik";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("lgs-lise-tahmini", canonicalUrl);

const IL_ADLARI = ILLER.map((il) => il.ad).join(", ");

const SSS: Soru[] = [
	{
		soru: "Yüzdelik dilim nedir?",
		cevap:
			"Yüzdelik dilim, LGS'ye giren öğrenciler arasında senin önünde kalanların oranını gösterir. Yüzdelik dilimin 5 ise öğrencilerin yaklaşık yüzde 5'i senden yüksek puan almıştır. Sayı küçüldükçe sonuç daha iyidir.",
	},
	{
		soru: "Yüzdelik dilimimi nereden öğrenirim?",
		cevap:
			"LGS sonuç belgende Türkiye geneli yüzdelik dilimin yazar. MEB puandan yüzdeliğe çeviren bir tablo yayımlamadığı için, sınavdan önce yüzdelik dilimi kesin olarak bilmek mümkün değildir.",
	},
	{
		soru: "Okulun en düşük yüzdeliği ne demek?",
		cevap:
			"O yıl okula merkezi sınavla yerleşen son öğrencinin yüzdelik dilimidir. Senin yüzdeliğin bu sayıya eşit ya da ondan küçükse, geçen yılın sınırının içinde kalıyorsun demektir.",
	},
	{
		soru: "Listede çıkan okula kesin yerleşir miyim?",
		cevap:
			"Hayır. Sınırlar her yıl başvuran öğrencilere, kontenjanlara ve tercih sıralarına göre değişir. Bu araç yalnızca geçen yılın verisiyle karşılaştırma yapar. Tercihlerini yaparken e-Okul'daki güncel bilgileri ve MEB'in tercih kılavuzunu esas almalısın.",
	},
	{
		soru: "Hangi iller var?",
		cevap: `Şu an ${IL_ADLARI} var. Veriler il millî eğitim müdürlüklerinin resmî yayınlarından alınıyor; yeni iller eklendikçe listede görünecek.`,
	},
];

export default function LgsLiseTahminiPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("lgs-lise-tahmini")}
			hesaplayici={<LiseTahmini />}
			sss={SSS}
			uyari="Bu araç geçen yılın yerleştirme verisiyle karşılaştırma yapar; yerleşme tahmini ya da garantisi değildir. Resmî tercih e-Okul üzerinden, MEB'in tercih kılavuzuna göre yapılır."
			cta={{
				metin: "Yüzdeliğini yükseltmek için önce eksiklerini gör: LGS denemelerini online çöz.",
				href: "/deneme-sinavlari",
				etiket: "Denemelere git",
			}}
		>
			<Bolum baslik="Bu araç nasıl çalışıyor?">
				<p>
					İlini seç ve LGS sonuç belgendeki yüzdelik dilimini gir. Araç, ildeki sınavla öğrenci alan
					liselerin ve programların geçen yılki en düşük yüzdeliğini seninkiyle karşılaştırır. Geçen
					yılın sınırının içinde kalanları, sınıra yakın olanları ve geçen yıl verisi olmayanları
					ayrı listelerde gösterir.
				</p>
				<p>
					Okul türüne, ilçeye ve pansiyona göre listeyi daraltabilirsin. Puanını merak ediyorsan{" "}
					<Link
						href={aracPath("lgs-puan-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						LGS puan hesaplama
					</Link>{" "}
					aracına bakabilirsin.
				</p>
			</Bolum>
			<Bolum baslik="Veriler nereden geliyor?">
				<p>
					Okulların en düşük yüzdelikleri il millî eğitim müdürlüklerinin resmî yayınlarından
					alınır: İstanbul için İl MEM'in LGS taban puanları sayfasından, Kocaeli için İl MEM'in LGS
					tercih rehberinden. Her ilin kaynağı ve verinin yılı aracın altında yazar. Okulları biz
					değerlendirmiyoruz; yalnızca resmî veriyi gösteriyoruz.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
