import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { YksNetHesaplayici } from "@/components/features/hesaplama/yks-net-hesaplayici";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("yks-net-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "TYT ve AYT'de net nasıl hesaplanır?",
		cevap:
			"YKS'nin bütün testlerinde dört yanlış bir doğruyu götürür. Net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Örneğin 30 doğru 8 yanlış, 30 − 2 = 28 net eder.",
	},
	{
		soru: "TYT'de kaç soru var?",
		cevap:
			"TYT'de 120 soru vardır: Türkçe 40, sosyal bilimler 20, temel matematik 40 ve fen bilimleri 20 soru.",
	},
	{
		soru: "TYT puanı hesaplanması için en az kaç net gerekir?",
		cevap:
			"ÖSYM'nin kuralına göre TYT puanının hesaplanması için Türkçe ya da temel matematik testlerinden en az birinde 0,5 net yapmak gerekir.",
	},
	{
		soru: "Bu araç YKS puanımı da hesaplıyor mu?",
		cevap:
			"Hayır, bu araç yalnızca netlerini gösterir. YKS puanı her yıl sınava girenlerin sonuçlarına göre ÖSYM'nin yaptığı standartlaştırmayla hesaplanır. Geçen yılın verileriyle tahmini puanını ve sıralamanı görmek için YKS puan hesaplama aracını kullanabilirsin.",
	},
];

export default function YksNetHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("yks-net-hesaplama")}
			hesaplayici={<YksNetHesaplayici />}
			sss={SSS}
			uyari="Netler ÖSYM'nin kuralına göre hesaplanır: dört yanlış bir doğruyu götürür. Tahmini puan için YKS puan hesaplama aracına bakabilirsin."
			cta={{
				metin: "Netlerini hesapladın; şimdi tahmini YKS puanını ve yaklaşık sıralamanı gör.",
				href: aracPath("yks-puan-hesaplama"),
				etiket: "Puanını hesapla",
			}}
		>
			<Bolum baslik="TYT ve AYT testleri">
				<p>
					TYT'de Türkçe, sosyal bilimler, temel matematik ve fen bilimleri testleri vardır. AYT'de
					ise türk dili ve edebiyatı–sosyal bilimler 1, sosyal bilimler 2, matematik ve fen
					bilimleri testleri bulunur. Hangi AYT testlerinin puanına gireceği, hedeflediğin puan
					türüne (sayısal, eşit ağırlık, sözel) bağlıdır.
				</p>
				<p>
					Netlerinden tahmini puanını ve sıralamanı görmek için{" "}
					<Link
						href={aracPath("yks-puan-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						YKS puan hesaplama
					</Link>{" "}
					aracını kullanabilirsin.
				</p>
				<p>
					Yerleştirme puanına eklenen diploma katkısını görmek için{" "}
					<Link
						href={aracPath("obp-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						OBP hesaplama
					</Link>{" "}
					aracını kullanabilirsin.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
