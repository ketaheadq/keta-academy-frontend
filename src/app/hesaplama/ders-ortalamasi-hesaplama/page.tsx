import type { Metadata } from "next";
import Link from "next/link";
import { DersOrtalamasiHesaplayici } from "@/components/features/hesaplama/ders-ortalamasi-hesaplayici";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("ders-ortalamasi-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "Lisede dönem puanı nasıl hesaplanır?",
		cevap:
			"Lisede bir dersin dönem puanı, o dönem alınan yazılı, performans görevi ve proje puanlarının aritmetik ortalamasıdır. Her not eşit ağırlıkla hesaba girer.",
	},
	{
		soru: "Ortaokulda dönem puanı nasıl hesaplanır?",
		cevap:
			"6, 7 ve 8. sınıflarda önce proje ve ders etkinliklerine katılım (performans) puanlarının ortalaması alınır. Bu değer tek bir not gibi yazılı puanlarına eklenir ve hepsinin ortalaması dönem puanını verir.",
	},
	{
		soru: "Yıl sonu puanı nasıl bulunur?",
		cevap: "Bir dersin yıl sonu puanı, 1. ve 2. dönem puanlarının aritmetik ortalamasıdır.",
	},
	{
		soru: "Lisede bir dersten geçmek için kaç puan gerekir?",
		cevap:
			"Lisede bir dersin yıl sonu puanı en az 50 ise ders geçilmiş sayılır. 2. dönem puanı en az 70 olan öğrenci de, yıl sonu puanına bakılmadan o dersten başarılı sayılır.",
	},
];

export default function DersOrtalamasiHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("ders-ortalamasi-hesaplama")}
			hesaplayici={<DersOrtalamasiHesaplayici />}
			sss={SSS}
			uyari="Hesap MEB yönetmeliklerindeki genel kurala göre yapılır. Okulundaki not sayısı ve yuvarlama farklı olabilir; kesin puanın e-Okul'da yazandır."
			cta={{
				metin:
					"Bir sonraki yazılıya hazırlan: sınıfına ve dersine göre yazılı sorularını online çöz.",
				href: "/yazili-sorulari",
				etiket: "Yazılı sorularına git",
			}}
		>
			<Bolum baslik="Ders ortalaması hesaplama nasıl yapılır?">
				<p>
					Önce kademeni seç. Yazılı, performans ve proje notlarını gir; araç o dönemin puanını
					hesaplar. İki dönemin puanını girdiğinde yıl sonu puanını ve dersten geçip geçmediğini
					görürsün.
				</p>
				<p>
					Bütün derslerinin ağırlıklı ortalamasını ve belge durumunu görmek için{" "}
					<Link
						href={aracPath("takdir-tesekkur-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						takdir teşekkür hesaplama
					</Link>{" "}
					aracına geç.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
