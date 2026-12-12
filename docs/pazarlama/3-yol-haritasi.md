# Yol haritası

Öncelik sırasıyla. Her madde ayrı bir branch ve PR olarak ilerler.

## Durum (12 Aralık 2026)

**Yayında (PR #22–#25):**

- Yazılı açılış sayfaları (`/yazili-sorulari`, sitemap'te 113 adres) ve kurs sayfalarından bağlantı.
- Taşınmış blog yazıları için 308; `.md` kopyalar, `feed.xml`, `/giris`, `/kayit-ol` dizin dışı.
- Deneme sayfasında tüm sorular cevapsız, görünür HTML olarak ("Bu sınavdaki N soru"). Cevap ve çözümler sunucuda kalır. Karar: amaç görünürlük; botlar (arama ve AI) açık kalır, sorular kopyalanabilir, bu kabul edildi.
- IndexNow: `/api/cron/indexnow` her gece 01:15 UTC'de son 26 saatte değişen adresleri Bing ve Yandex'e gönderir (`?tumu=1` hepsini). Anahtar: `/indexnow-key.txt`.
- Arama motorları: Google Search Console, Bing Webmaster (GSC'den içe aktarıldı, site haritası ekli), Yandex Webmaster (doğrulandı; site haritası `robots.txt` üzerinden, Yandex'in site haritası aracı salt okunur).

**Kararlar:**

- Yazılı sayfalarındaki "öğretmenlerimizin hazırladığı" ifadesi olduğu gibi kalacak.

**Site sahibinin yapacakları:**

- [ ] Search Console → Sayfalar → Bulunamadı (404) → "Düzeltmeyi doğrula".
- [ ] Search Console → URL denetimi → 3–4 yazılı sayfası için "Dizine eklenmesini iste" (önce 2. dönem 1. yazılı).
- [ ] Kurs açıklamalarını panele gir: [4-kurs-aciklamalari-taslak.md](4-kurs-aciklamalari-taslak.md). Aynı belgedeki notlar: eksik kurslar (10. ve 11. sınıf matematik), konu anlatımı olmayan dersler, 6. sınıf matematikte tekrar eden dersler.
- [ ] YouTube (videolar kendi kanalındaysa): açıklamanın ilk satırına ilgili yazılı sayfasının linki.
- [ ] İsteğe bağlı: tüm adresleri bir kez IndexNow'a gönder: `curl -H "Authorization: Bearer $CRON_SECRET" "https://ketalearn.cloud/api/cron/indexnow?tumu=1"`.

**Değerlendirme (26 Aralık 2026 civarı):** Search Console "Sayfalar" dışa aktarımı, "Performans → Sorgular" ekran görüntüsü, Bing Webmaster "Search Performance". Beklenti: 1–2 haftada yazılı sayfaları dizine girer, 2–4 haftada yazılı aramalarında gösterim başlar, asıl trafik mart başındaki 2. dönem 1. yazılı haftasında.

**Sıradaki kod işleri (onay bekliyor):**

- "En çok yanlış yapılan konular" veri sayfası: yeterli sonucu olan yazılılar için toplu istatistik, kişisel veri olmadan. Google ve AI asistanları için özgün içerik.
- Ders sayfalarına kendi indekslenebilir adresi ve `VideoObject` (kurs ve ders açıklamaları özgünleştikten sonra).
- ChatGPT/Perplexity takibi: ayda bir sorulacak 10 sabit soru listesi.

1. **Yazılı haftası açılış sayfaları** — yapıldı (`feature/yazili-haftasi-landing-pages`)
   - `/yazili-sorulari` → `/9-sinif` → `/matematik` → `/1-donem-2-yazili`. Sınıf, ders, dönem ve yazılı denemenin başlığından/slug'ından okunur (`src/lib/yazili.ts`); yeni alan veya migration gerekmez. Başlıkta "X. Dönem Y. Yazılı" geçmeyen denemeler (LGS tarzı) bu sayfalara girmez.
   - Ana sayfa: konular, sınavın ilk 3 sorusu (cevapsız), nasıl çalışır, SSS (`FAQPage`), aynı dersin diğer yazılıları, aynı yazılının diğer dersleri, ilgili kurs ve özel ders bağlantısı; `BreadcrumbList` ve `ItemList`.
   - Sitemap, footer, `llms.txt`, deneme listesi ve deneme sayfasının breadcrumb'ı yazılı sayfalarına bağlandı.
   - Yeni yazılı eklemek için: denemenin başlığını "9. Sınıf Matematik – 2. Dönem 2. Yazılı Seviye Tespit Sınavı" düzeninde yazmak yeterli.
2. **Teknik SEO temizliği** — yapıldı (PR #22). Ayrıntı aşağıda, "Search Console bulguları".
3. **Rapora sosyal kanıt.** Rapor ekranında eksik konuya uygun öğretmen kartı ve 2–3 veli yorumu.
4. **15 dakikalık ücretsiz analiz dersi teklifi.** Rapor CTA'sı ve WhatsApp mesaj metni.
5. **WhatsApp bildirimi.** Önce öğretmene yeni talep bildirimi; sonra (iş kararı verilirse) veliye otomatik rapor teslimi.
6. **Açık çözüm sayfaları.** Deneme sonrası soru soru metin çözüm, `VideoObject` ile video çözüm.
7. **IndexNow ve görünür sorular** — yapıldı (PR #24).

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
