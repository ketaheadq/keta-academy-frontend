import type { Metadata } from "next";
import Link from "next/link";
import {
	Bolum,
	HesaplamaSayfasi,
	type Soru,
} from "@/components/features/hesaplama/hesaplama-sayfasi";
import { YksPuanHesaplayici } from "@/components/features/hesaplama/yks-puan-hesaplayici";
import { aracMetadata, aracPath, getArac } from "@/lib/hesaplama/araclar";
import { sayi } from "@/lib/hesaplama/lgs";
import { netBasinaPuanlar, YKS_VERI_YILI } from "@/lib/hesaplama/yks-puan";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = aracMetadata("yks-puan-hesaplama", canonicalUrl);

const SSS: Soru[] = [
	{
		soru: "YKS puanı nasıl hesaplanır?",
		cevap:
			"ÖSYM önce her testteki ham puanını bulur: doğru sayısından yanlış sayısının dörtte biri çıkarılır. Bu ham puan, o yıl lise son sınıftaki adayların ortalamasına ve standart sapmasına göre standart puana çevrilir. Standart puanlar puan türünün ağırlıklarıyla toplanır ve en düşüğü 100, en yükseği 500 olacak şekilde ölçeklenir.",
	},
	{
		soru: "Puan türlerinde TYT ve AYT'nin ağırlığı ne kadar?",
		cevap:
			"TYT puanında Türkçe ve temel matematik yüzde 33'er, sosyal ve fen bilimleri yüzde 17'şer ağırlığa sahiptir. SAY, EA, SÖZ ve DİL puanlarında TYT yüzde 40, ilgili AYT ya da YDT testleri yüzde 60 ağırlık taşır.",
	},
	{
		soru: "TYT puanının hesaplanması için kaç net gerekir?",
		cevap:
			"ÖSYM'nin kuralına göre Türkçe ya da temel matematik testlerinden en az birinde 0,5 ham puan gerekir. SAY, EA, SÖZ ve DİL puanları için ayrıca puan türünün AYT ya da YDT testlerinden en az birinde 0,5 ham puan gerekir.",
	},
	{
		soru: "Bu araç kesin puanımı ve sıralamamı gösterir mi?",
		cevap: `Hayır. Araç ${YKS_VERI_YILI} YKS'nin ortalamalarına ve standart sapmalarına göre tahmin yapar. Gerçek puan, sınava giren adayların o yılki sonuçlarına göre hesaplanır; aynı netler her yıl biraz farklı puana karşılık gelir. Sıralama da ${YKS_VERI_YILI}'daki puan dağılımına göre yaklaşık bir değerdir.`,
	},
	{
		soru: "Yerleştirme puanı ile sınav puanı arasındaki fark ne?",
		cevap:
			"Yerleştirme puanı, sınav puanına Ortaöğretim Başarı Puanının (OBP) 0,12 ile çarpılmış hâli eklenerek bulunur. Önceki yıl bir programa yerleşenlerde bu katsayı 0,06'dır. Tercihlerde yerleştirme puanı kullanılır.",
	},
];

const AGIRLIK_SATIRLARI = [
	{ test: "TYT (dört test birlikte)", say: 40, ea: 40, soz: 40, dil: 40 },
	{ test: "AYT Matematik", say: 30, ea: 30, soz: null, dil: null },
	{ test: "AYT Fizik, Kimya, Biyoloji", say: "10'ar", ea: null, soz: null, dil: null },
	{ test: "AYT Türk Dili ve Edebiyatı", say: null, ea: 18, soz: 18, dil: null },
	{ test: "AYT Tarih-1", say: null, ea: 7, soz: 7, dil: null },
	{ test: "AYT Coğrafya-1", say: null, ea: 5, soz: 5, dil: null },
	{ test: "AYT Tarih-2, Coğrafya-2", say: null, ea: null, soz: "8'er", dil: null },
	{ test: "AYT Felsefe Grubu", say: null, ea: null, soz: 9, dil: null },
	{ test: "AYT Din Kültürü / Ek Felsefe", say: null, ea: null, soz: 5, dil: null },
	{ test: "YDT", say: null, ea: null, soz: null, dil: 60 },
] as const;

const SAY_KATSAYI = netBasinaPuanlar("SAY");

const SAY_ORNEK = [
	{ id: "tyt-turkce", ad: "TYT Türkçe" },
	{ id: "tyt-matematik", ad: "TYT Temel Matematik" },
	{ id: "ayt-matematik", ad: "AYT Matematik" },
	{ id: "ayt-fizik", ad: "AYT Fizik" },
	{ id: "ayt-kimya", ad: "AYT Kimya" },
	{ id: "ayt-biyoloji", ad: "AYT Biyoloji" },
] as const;

const hucre = (deger: number | string | null) => (deger === null ? "–" : `%${deger}`);

export default function YksPuanHesaplamaPage() {
	return (
		<HesaplamaSayfasi
			arac={getArac("yks-puan-hesaplama")}
			hesaplayici={<YksPuanHesaplayici />}
			sss={SSS}
			uyari={`Sonuçlar ${YKS_VERI_YILI} YKS verilerine göre yapılmış tahminlerdir, ÖSYM'nin resmî puanı değildir. Gerçek puanın ve sıralaman sınava girenlerin o yılki sonuçlarına göre belirlenir.`}
			cta={{
				metin:
					"Netlerini bilmiyorsan önce bir TYT ya da AYT denemesi çöz, netin ve eksik konuların hemen çıksın.",
				href: "/deneme-sinavlari",
				etiket: "Denemelere git",
			}}
		>
			<Bolum baslik="Bu araç puanı nasıl hesaplıyor?">
				<p>
					Araç, ÖSYM'nin YKS kılavuzunda anlattığı yöntemi uygular. Her testteki netini (doğru −
					yanlış ÷ 4) {YKS_VERI_YILI} YKS'de lise son sınıftaki adayların standart sapmasına göre
					standart puana çevirir, puan türünün ağırlıklarıyla toplar ve 100–500 arasına ölçekler.
					Ortalama ve standart sapma değerleri ÖSYM'nin yayımladığı {YKS_VERI_YILI} YKS sayısal
					bilgilerinden alındı.
				</p>
				<p>
					Hiç neti olmayan biri yaklaşık 100, bütün soruları doğru yapan biri 500 puan alır.{" "}
					{YKS_VERI_YILI} ortalamalarındaki netlerle hesaplanan puanlar, o yılın ortanca puanlarına
					yakın çıkar. Yine de bu bir tahmindir; gelecek sınavın soruları ve adayları değiştikçe
					puanlar da değişir.
				</p>
			</Bolum>

			<Bolum baslik="Puan türlerinde testlerin ağırlıkları">
				<p>ÖSYM'nin YKS kılavuzundaki ağırlıklar şöyledir:</p>
				<div className="overflow-x-auto">
					<table className="w-full max-w-xl text-left text-sm">
						<thead>
							<tr className="border-b">
								<th className="py-2 pr-4 font-semibold">Test</th>
								<th className="py-2 pr-3 font-semibold">SAY</th>
								<th className="py-2 pr-3 font-semibold">EA</th>
								<th className="py-2 pr-3 font-semibold">SÖZ</th>
								<th className="py-2 font-semibold">DİL</th>
							</tr>
						</thead>
						<tbody>
							{AGIRLIK_SATIRLARI.map((satir) => (
								<tr key={satir.test} className="border-b last:border-0">
									<td className="py-2 pr-4">{satir.test}</td>
									<td className="py-2 pr-3 tabular-nums">{hucre(satir.say)}</td>
									<td className="py-2 pr-3 tabular-nums">{hucre(satir.ea)}</td>
									<td className="py-2 pr-3 tabular-nums">{hucre(satir.soz)}</td>
									<td className="py-2 tabular-nums">{hucre(satir.dil)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p>
					TYT puanının kendisinde Türkçe ve temel matematik %33'er, sosyal ve fen bilimleri %17'şer
					ağırlığa sahiptir.
				</p>
			</Bolum>

			<Bolum baslik="Sayısalda bir net kaç puan eder?">
				<p>
					Bu aracın modeline göre SAY puanında bir netin yaklaşık katkısı aşağıdadır. AYT
					testlerinin neti, TYT testlerininkinden yaklaşık iki kat fazla puan getirir.
				</p>
				<div className="overflow-x-auto">
					<table className="w-full max-w-md text-left text-sm">
						<thead>
							<tr className="border-b">
								<th className="py-2 pr-4 font-semibold">Test</th>
								<th className="py-2 font-semibold">1 net ≈</th>
							</tr>
						</thead>
						<tbody>
							{SAY_ORNEK.map((test) => (
								<tr key={test.id} className="border-b last:border-0">
									<td className="py-2 pr-4">{test.ad}</td>
									<td className="py-2 tabular-nums">{sayi(SAY_KATSAYI[test.id] ?? 0)} puan</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Bolum>

			<Bolum baslik="Sıralama tahmini nasıl yapılıyor?">
				<p>
					ÖSYM, {YKS_VERI_YILI} YKS'de her puan türünde belirli puanların üstünde kaç aday olduğunu
					yayımladı. Araç, senin tahmini puanını bu dağılıma yerleştirip o yıl aynı ya da daha
					yüksek puan alan yaklaşık aday sayısını gösterir. Bu sayı OBP eklenmemiş sınav puanına
					göredir; tercihlerde kullanılan başarı sırası yerleştirme puanıyla belirlenir.
				</p>
				<p>
					Yalnızca netlerini görmek istersen{" "}
					<Link
						href={aracPath("yks-net-hesaplama")}
						className="text-primary font-semibold underline underline-offset-4"
					>
						TYT ve AYT net hesaplama
					</Link>
					, diploma katkını ayrıca görmek istersen{" "}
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
