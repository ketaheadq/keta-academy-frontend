# Google Ads: anahtar kelimeler ve kampanya yapısı

Aralık 2026. Arama hacimleri burada tahmin edilmedi: hacim ve tıklama başına maliyet için listeyi Google Ads → Araçlar → **Anahtar Kelime Planlayıcı**'ya yapıştır, hacmi sıfır görünenleri yine de tut (uzun kuyruk sorgular planlayıcıda düşük görünür).

## İlkeler

1. **Yalnızca ders verebildiğimiz konular.** Sitede Matematik (Çağlar Hoca) ve Fizik (Çağlar Hoca, Behzat Hoca) öğretmeni var; kimya, biyoloji ve fen bilimleri için yok. Reklam parası özel derse dönüşebilecek veliye harcanmalı: **Matematik 5–12 ve Fizik 9–12.** Diğer dersler organik trafikten gelmeye devam eder.
2. **Yazılı haftasına göre.** Sorgular yazılıdan 1–2 hafta önce zirve yapar. Her dönem ayrı kampanya; dönem bitince durdurulur.
3. **Dar eşleme.** Başta yalnızca tam ve sıralı eşleme (Exact, Phrase). Geniş eşleme bütçeyi alakasız aramalara harcar.
4. **Her reklam grubunun kendi sayfası.** "9. sınıf matematik 1. dönem 2. yazılı" arayan doğrudan `/yazili-sorulari/9-sinif/matematik/1-donem-2-yazili` sayfasına gider.

## Kampanyalar

| Kampanya                    | Ne zaman                                  | Reklam grubu                                                                                               | Dosya                                                                                       |
| --------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Yazılı – 1. Dönem 2. Yazılı | Şimdi → yarıyıl tatiline kadar (~16 Ocak) | 12 (Matematik 5–12, Fizik 9–12)                                                                            | [anahtar-kelimeler-1-donem-2-yazili.csv](google-ads/anahtar-kelimeler-1-donem-2-yazili.csv) |
| Yazılı – 2. Dönem 1. Yazılı | ~15 Şubat → ~10 Nisan                     | 9 (aşağıdaki eksikler hariç)                                                                               | [anahtar-kelimeler-2-donem-1-yazili.csv](google-ads/anahtar-kelimeler-2-donem-1-yazili.csv) |
| Yazılı – 2. Dönem 2. Yazılı | ~1 Mayıs → okul sonu                      | Sonra hazırlanacak                                                                                         | —                                                                                           |
| Özel ders (test)            | Yazılı kampanyası sonuç verdikten sonra   | "online matematik özel ders", "lgs matematik özel ders", "fizik özel ders online"; hedef: öğretmen profili | —                                                                                           |

**Mart için eksik denemeler:** 2. dönem 1. yazılıda 6. sınıf, 10. sınıf ve 11. sınıf matematik denemesi yok; reklam grubu da yok. Şubat ortasından önce yazılırsa (deneme-yazarı aracıyla) kampanyaya eklenir. 2. dönem 2. yazılıda eksik daha çok.

## Anahtar kelime kalıbı

Her reklam grubunda (ör. "9. Sınıf Matematik", 1. dönem 2. yazılı):

| Anahtar kelime                                 | Eşleme |
| ---------------------------------------------- | ------ |
| 9. sınıf matematik 1. dönem 2. yazılı soruları | Tam    |
| 9. sınıf matematik 1. dönem 2. yazılı          | Sıralı |
| 9. sınıf matematik 2. yazılı                   | Sıralı |
| 9. sınıf matematik yazılı soruları             | Sıralı |
| 9. sınıf matematik 1. dönem 2. yazılı test     | Sıralı |

Google noktalama ve Türkçe karakter farklarını ("9 sinif matematik 2 yazili") yakın varyant olarak eşler; ayrıca yazmaya gerek yok.

**Negatif anahtar kelimeler** (her iki kampanyaya, sıralı negatif): [negatif-kelimeler.csv](google-ads/negatif-kelimeler.csv). PDF/Word indirmek isteyenler, öğretmenlere yönelik aramalar (cevap anahtarı, zümre, yıllık plan, soru dağılım tablosu), e-Okul ve not hesaplama, başka sınavlar (LGS, TYT, KPSS…). İlk hafta **Arama terimleri** raporuna bakıp yenilerini ekle.

## Reklam metni (duyarlı arama reklamı)

`{g}` sınıf, `{D}` ders (Matematik/Fizik), `{d}` dönem, `{y}` yazılı. Tümü karakter sınırının içinde (başlık ≤30, açıklama ≤90; en uzun hâlleri denetlendi).

**Başlıklar**

1. {g}. Sınıf {D} {y}. Yazılı — 1. konuma sabitle
2. {d}. Dönem {y}. Yazılı Soruları
3. Ücretsiz Online Deneme
4. Kayıt Gerekmez, Hemen Çöz
5. Netini Hemen Gör
6. Eksik Konularını Öğren
7. Konu Konu Ücretsiz Rapor
8. Telefondan Rahatça Çöz
9. Öğretmenlerin Hazırladığı
10. Yazılıdan Önce Kendini Dene
11. 15 Dk Ücretsiz Değerlendirme

**Açıklamalar**

1. Yazılıdan önce kendini dene: kayıt olmadan çöz, netini ve eksik konularını hemen gör.
2. {g}. sınıf {d2} {d}. dönem {y}. yazılı konularında seviye tespit sınavı. Ücretsiz.
3. Sınav bitince konu konu ücretsiz rapor. İstersen 15 dakikalık ücretsiz değerlendirme.
4. Telefondan ya da bilgisayardan çöz, sonucu hemen gör. Üyelik ve ödeme yok.

**Görünen URL yolu:** `yazili-sorulari` / `9-sinif-matematik`

**Ek bilgiler:** Site bağlantıları ("Tüm yazılı soruları" → `/yazili-sorulari`, "Konu anlatımı videoları" → kurs sayfası, "Özel ders" → `/ozel-ders`), açıklama metni "Kayıt gerekmez", "Ücretsiz rapor", "Telefondan çöz".

## Ayarlar

- **Ağ:** yalnızca Google Arama. Arama ortakları ve Görüntülü Reklam Ağı **kapalı**.
- **Konum:** Türkiye; "konumda bulunan kişiler" (ilgi duyanlar değil).
- **Dil:** Türkçe.
- **Teklif:** ilk 2 hafta "Tıklamaları en üst düzeye çıkar" + tıklama başına üst sınır. 30 dönüşüm biriktikten sonra "Dönüşümleri en üst düzeye çıkar".
- **Bütçe:** iki kampanya ayrı günlük bütçeyle; ilk hafta küçük tut, rapor talebi başına maliyete göre artır.
- **Reklam programı:** 07:00–23:00 (öğrenciler akşam çalışıyor).

## Ölçüm

1. **GA4:** Yönetici → Etkinlikler → `rapor_talebi` ve `rapor_gorusme_tiklama` **Anahtar etkinlik** olarak işaretli olsun.
2. **Google Ads ↔ GA4 bağlantısı:** Google Ads → Araçlar → Bağlı hesaplar → Google Analytics; ardından Hedefler → Dönüşümler → İçe aktar → GA4 → bu iki etkinlik. Birincil dönüşüm: `rapor_talebi`.
3. **Son URL soneki** (hesap düzeyinde):
   `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}`
   Site rapor talebinde kaynağı ve UTM'yi kaydediyor. Sonek olmazsa reklamdan gelen veli "google.com" olarak, yani organik ile aynı görünür.
4. **Bakılacak sayılar:** rapor talebi başına maliyet, 15 dk görüşme başına maliyet ve en önemlisi **ders almaya başlayan öğrenci başına maliyet**. Bir öğrencinin aylık değerinin altında kalıyorsa bütçe artırılır.

## Sonra yapılacak: Google reklam izni (Consent Mode)

_14 Aralık 2026: ertelendi, henüz uygulanmadı._

`src/components/shared/analytics.tsx`, analitik çerezlere izin verilse bile `ad_storage`, `ad_user_data` ve `ad_personalization` değerlerini Google'a `denied` gönderiyor. Bu, Google Ads'in dönüşümü tıklamayla eşleştirmesini zayıflatabilir (etkisi ölçülmedi).

- Öneri: `ad_storage` ve `ad_user_data` izinlerini çerez bannerındaki isteğe bağlı **Pazarlama** onayına bağlamak (`src/lib/consent.ts`); onay geri çekilirse `denied` göndermek. Kişiselleştirilmiş reklam kullanılmadıkça `ad_personalization` kapalı kalır.
- Banner ve gizlilik metninde Meta'nın yanında Google'ın da geçtiği kontrol edilir; metin değişirse çerez metni sürümü artırılır.
- Pazarlama ya da ölçüm izni zorunlu çerezlere eklenmez, önceden işaretli getirilmez.

## Dosyalar

CSV dosyaları Google Ads Editor'a içe aktarılabilir (Hesap → İçe aktar → Dosyadan). Sütunlar: Campaign, Ad group, Keyword, Criterion Type, Final URL. Kampanyaları önce Editor'da oluştur, ayarları yukarıdaki gibi yap, sonra CSV'yi aktar; reklam metinlerini her reklam grubuna sınıf ve ders değiştirilerek ekle.
