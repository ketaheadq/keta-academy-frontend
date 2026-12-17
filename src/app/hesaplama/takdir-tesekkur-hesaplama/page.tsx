import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { TakdirHesaplayici } from "@/components/features/hesaplama/takdir-hesaplayici";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("takdir-tesekkur-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "Takdir ve teşekkür kaç ortalamayla alınır?",
		cevap:
			"Ağırlıklı ortalaması 85,00 ve üzeri olan öğrenci takdir, 70,00 ile 84,99 arasında olan öğrenci teşekkür belgesine aday olur. Lisede ayrıca tüm derslerden başarılı olmak ve davranış şartlarını sağlamak gerekir.",
	},
	{
		soru: "Ağırlıklı ortalama nasıl hesaplanır?",
		cevap:
			"Her dersin puanı o dersin haftalık ders saatiyle çarpılır, bu çarpımlar toplanır ve toplam haftalık ders saatine bölünür. Bu yüzden haftada 6 saat olan bir dersin notu, 2 saatlik bir dersin notundan üç kat fazla etkiler.",
	},
	{
		soru: "Haftalık ders saatlerini nereden öğrenirim?",
		cevap:
			"Haftalık ders saatlerini karnende, e-Okul'da ya da okulunun ders programında görebilirsin.",
	},
	{
		soru: "Ortaokulda takdir ve teşekkür hâlâ veriliyor mu?",
		cevap:
			"Belge koşulları kademeye ve yönetmelik değişikliklerine göre farklılık gösterebilir. Kendi okulunda geçerli kuralı okul idaresinden öğrenmeni öneririz.",
	},
];

export default function TakdirTesekkurHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("takdir-tesekkur-hesaplama")}
			hesaplayici={<TakdirHesaplayici />}
			sss={SSS}
			uyari="Sonuç yalnızca ortalamaya göredir. Belge verilip verilmeyeceğine davranış ve diğer şartlarla birlikte okul karar verir."
			cta={{
				metin: "Ortalamanı yükseltmek için önce eksiklerini bul: yazılı sorularını online çöz.",
				href: "/yazili-sorulari",
				etiket: "Yazılı sorularına git",
			}}
		>
			<Bolum baslik="Takdir teşekkür hesaplama nasıl yapılır?">
				<p>
					Listeye derslerini ve her dersin haftalık ders saatini yaz, karşısına o dersin puanını
					gir. Ders ekleyip silebilirsin. Araç ağırlıklı ortalamanı hesaplar, takdir ya da teşekküre
					ulaşıp ulaşmadığını ve bir sonraki belge için kaç puan kaldığını gösterir.
				</p>
				<p>
					Bir dersin puanını yazılı ve performans notlarından hesaplamak için{" "}
					<Link
						href={aracPath("ders-ortalamasi-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						ders ortalaması hesaplama
					</Link>{" "}
					aracını kullan.
				</p>
			</Bolum>
		</HesaplamaSayfasi>
	);
}
