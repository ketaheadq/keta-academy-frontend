# Yol haritası

Öncelik sırasıyla. Her madde ayrı bir branch ve PR olarak ilerler.

1. **Yazılı haftası açılış sayfaları** — yapıldı (`feature/yazili-haftasi-landing-pages`)
   - `/yazili-sorulari` → `/9-sinif` → `/matematik` → `/1-donem-2-yazili`. Sınıf, ders, dönem ve yazılı denemenin başlığından/slug'ından okunur (`src/lib/yazili.ts`); yeni alan veya migration gerekmez. Başlıkta "X. Dönem Y. Yazılı" geçmeyen denemeler (LGS tarzı) bu sayfalara girmez.
   - Ana sayfa: konular, sınavın ilk 3 sorusu (cevapsız), nasıl çalışır, SSS (`FAQPage`), aynı dersin diğer yazılıları, aynı yazılının diğer dersleri, ilgili kurs ve özel ders bağlantısı; `BreadcrumbList` ve `ItemList`.
   - Sitemap, footer, `llms.txt`, deneme listesi ve deneme sayfasının breadcrumb'ı yazılı sayfalarına bağlandı.
   - Yeni yazılı eklemek için: denemenin başlığını "9. Sınıf Matematik – 2. Dönem 2. Yazılı Seviye Tespit Sınavı" düzeninde yazmak yeterli.
2. **Teknik SEO temizliği.** Search Console'dan hata veren URL listesi → `next.config.ts` 301 yönlendirmeleri; sitemap'i yeniden göndermek.
3. **Rapora sosyal kanıt.** Rapor ekranında eksik konuya uygun öğretmen kartı ve 2–3 veli yorumu.
4. **15 dakikalık ücretsiz analiz dersi teklifi.** Rapor CTA'sı ve WhatsApp mesaj metni.
5. **WhatsApp bildirimi.** Önce öğretmene yeni talep bildirimi; sonra (iş kararı verilirse) veliye otomatik rapor teslimi.
6. **Açık çözüm sayfaları.** Deneme sonrası soru soru metin çözüm, `VideoObject` ile video çözüm.

## Search Console bulguları (12 Aralık 2026)

Ayrıntılı listeler: "Alternatif sayfa", "404" ve "Tarandı, dizine eklenmedi" dışa aktarımları.

| Bulgu                                                                                        | Neden                                                                                                                | Yapılan                                                                                                                                         |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 31 alternatif sayfa                                                                          | `www.` adresleri, `/kurslar?sinif=…&ders=…` filtreleri, `/programlar` adresleri                                      | Sorun değil. `www` zaten `ketalearn.cloud`'a 308 ile yönleniyor (canlıda denendi); Google zamanla "yönlendirmeli sayfa"ya taşır.                |
| 6 adet 404: eski kategori altındaki `.md` kopyalar (ör. `/sayfalar/burslar/…-ilk-30-gun.md`) | Yazı başka sayfaya taşınmış; HTML eski adreste 200 + canonical verirken `.md` 404 veriyordu                          | Eski adres artık hem HTML hem `.md` için yazının kendi adresine **308** ile yönleniyor.                                                         |
| 2 adet 404: `/$` ve `/saat`                                                                  | Google'ın sayfa metninden ("₺…/saat") ve betiklerden URL sanıp tahmin ettiği adresler                                | Gerçek sayfa değil; zararı yok, bir şey yapılmadı.                                                                                              |
| 27 "tarandı, dizine eklenmedi"                                                               | 24'ü blog yazılarının `.md` kopyası, 2'si `feed.xml`, 1'i favicon, **1'i gerçek sayfa: `/kurslar/9-sinif-biyoloji`** | `.md` ve `feed.xml` yanıtlarına `X-Robots-Tag: noindex` eklendi (AI asistanları okumaya devam eder). `/giris` ve `/kayit-ol` `noindex, follow`. |

### İçerik işi: kurs sayfaları

`/kurslar/9-sinif-biyoloji` Google'a göre yeterince değerli değil. Sayfa metni büyük ölçüde şablon: kurs açıklaması "9. Sınıf Biyoloji | Tüm Dönem", her ders "9. Sınıf Biyoloji dersinde “…” konusu anlatılıyor", videolar başka kanaldan gömülü ve "Toplam Süre: 0m" görünüyor. Yapılacaklar:

- Her kursa özgün, 150–300 kelimelik açıklama: üniteler, MEB kazanımları, kime göre, hangi yazılıya hazırlar, kısa SSS.
- Ders açıklamalarını şablon cümle yerine 1–2 cümlelik özgün özetle değiştirmek (playlist-aktar becerisi bunu üretebilir).
- ~~Süre verisi yoksa "Toplam Süre" satırını gizlemek.~~ Yapıldı; süre "sa/dk" olarak yazılıyor.
- ~~Kursu, ilgili yazılı açılış sayfasına ve denemeye bağlamak.~~ Yapıldı: kurs sayfasının altında sınıfın ve dersin yazılı kartları.
