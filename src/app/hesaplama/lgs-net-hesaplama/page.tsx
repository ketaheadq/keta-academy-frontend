import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { LgsHesaplayici } from "@/components/features/hesaplama/lgs-hesaplayici";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("lgs-net-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "LGS'de net nasıl hesaplanır?",
		cevap:
			"Her test için doğru sayısından yanlış sayısının üçte biri çıkarılır. Örneğin 15 doğru ve 3 yanlışı olan öğrencinin neti 15 − 1 = 14'tür. Boş sorular hesaba katılmaz.",
	},
	{
		soru: "Ağırlıklı net nedir?",
		cevap:
			"Ağırlıklı net, netlerin LGS katsayılarıyla çarpılıp toplanmasıdır: Türkçe, matematik ve fen netleri 4 ile, inkılap tarihi, din kültürü ve yabancı dil netleri 1 ile çarpılır. En yüksek ağırlıklı net 270'tir. Puanı asıl belirleyen ise testlerin standart puanlarıdır.",
	},
	{
		soru: "Toplam net en fazla kaç olabilir?",
		cevap:
			"LGS'de 90 soru olduğu için toplam net en fazla 90'dır: sözel oturumda 50, sayısal oturumda 40.",
	},
	{
		soru: "Netim eksi çıkabilir mi?",
		cevap:
			"Evet, bir testte yanlış sayısı doğru sayısının üç katından fazlaysa o testin neti eksi çıkar.",
	},
];

export default function LgsNetHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("lgs-net-hesaplama")}
			hesaplayici={<LgsHesaplayici mod="net" />}
			sss={SSS}
			uyari="Netler MEB'in kuralına göre hesaplanır: her testte üç yanlış bir doğruyu götürür."
			cta={{
				metin:
					"Netlerini düzenli ölçmek için LGS denemesi çöz, hangi konularda net kaybettiğini gör.",
				href: "/deneme-sinavlari",
				etiket: "LGS denemelerine git",
			}}
		>
			<Bolum baslik="LGS net hesaplama nasıl yapılır?">
				<p>
					Her testte doğru ve yanlış sayını gir. Araç her test için doğru − yanlış ÷ 3 işlemini
					yapar, test netlerini ve toplam netini gösterir. Doğru ve yanlış toplamı o testin soru
					sayısını geçerse seni uyarır.
				</p>
				<p>
					Netlerinin hangi puana karşılık gelebileceğini görmek için{" "}
					<Link
						href={aracPath("lgs-puan-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						LGS puan hesaplama
					</Link>{" "}
					aracına geç.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
