# Stratejik değerlendirme (Aralık 2026)

Dışarıda hazırlatılan bir değerlendirmenin, kodun o günkü hâliyle karşılaştırılmış sürümü. "Kodda durum" sütunu, iddianın doğru olup olmadığını gösterir.

## Güçlü yönler

- **Değer öncelikli huni.** Öğrenci kayıt olmadan deneme çözer; velinin telefonu ancak rapor istenirken alınır (`src/components/features/deneme/veli-form.tsx`). Rapor zayıf konuları somut olarak gösterir, özel ders kararını kolaylaştırır.
- **Sürtünmesiz deneyim.** Kayıt zorunluluğu yok, reklam yok.
- **Altyapı.** Next.js + Postgres (canlıda Supabase). Rapor PDF'i (`src/server/deneme/pdf.ts`), yapay zekâ "hocanın notu" (`src/server/deneme/ai.ts`) ve video çözümler (`src/server/deneme/video.ts`) zaten var.
- **Çok kanallı öğretmen konumlandırması.** Armut, Superprof, ozelders.com gibi pazaryerleri, sitenin yanında ikinci bir talep kaynağı.

## İddialar ve kodda gerçek durum

| İddia                                                    | Kodda durum                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| robots.txt indekslemeyi engelliyor                       | **Yanlış.** `src/app/robots.ts` yalnızca `/api`, `/admin`, `/private`, `/dashboard`, `/derslerim` yollarını kapatır. Search Console'daki 404'ler büyük olasılıkla Strapi döneminden kalan eski adresler; gerçek liste Search Console'dan dışa aktarılıp `next.config.ts` `redirects()`'e 301 olarak eklenmeli. |
| sitemap güncel değil                                     | **Yanlış.** `src/app/sitemap.ts` deneme, kurs, konu, öğretmen, sayfa ve blogları dinamik ekler.                                                                                                                                                                                                                |
| Video çözüm / yapay zekâ açıklaması yok                  | **Kısmen yanlış.** İkisi de var ama yalnızca raporun içinde. Google'ın indeksleyebileceği, soru soru açık bir çözüm sayfası yok.                                                                                                                                                                               |
| Telefon alınmıyor, rapor e-postayla gidiyor              | **Kısmen yanlış.** Telefon alınıyor; rapor ekranında "WhatsApp'ta paylaş" (`rapor-hazir.tsx`) ve PDF'te WhatsApp düğmesi var. Eksik olan: veliye **otomatik** WhatsApp mesajı. Öğretmene yeni talep bildirimi yalnızca e-posta (`src/server/deneme/notify.ts`).                                                |
| Sosyal kanıt eksik                                       | **Doğru.** Öğretmen yorum bileşeni var (`tutor-reviews.tsx`), ama rapor ekranında gösterilmiyor.                                                                                                                                                                                                               |
| Sınıf / ders / dönem / yazılı bazlı açılış sayfaları yok | **Doğru, en önemli eksik.** `denemeler` tablosunda `sinif_id` ve `ders_id` var; `donem` ve `yazili_no` yok. Liste sayfasının başlığı yalnızca "Matematik Deneme Sınavı".                                                                                                                                       |

## Büyüme önerileri (özet)

- **Organik trafik.** Yazılı haftası odaklı açılış sayfaları; teknik SEO temizliği (eski adreslere 301).
- **Dönüşüm.** Rapor ekranında eksik konuya uygun öğretmen kartı ve veli yorumları; "rapordaki 3 eksik konuyu birlikte inceleyelim" diyen 15 dakikalık ücretsiz ön ders teklifi; WhatsApp üzerinden kişiselleştirilmiş rapor teslimi (WhatsApp Business Cloud API: şablon onayı, işletme doğrulaması ve mesaj başına ücret gerekir; bu bir iş kararıdır).
- **Pazaryeri ve yerel.** Armut/Superprof talebinde ilk görüşmeden önce veliye KetaLearn deneme linki göndermek; ders verilen bölgede Google İşletme Profili ve yorumlar.
