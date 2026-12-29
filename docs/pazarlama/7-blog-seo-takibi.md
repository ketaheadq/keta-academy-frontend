# Blog ve Search Console takibi

Kontrolü `blog-yazari` becerisi yapar (`.claude/skills/blog-yazari/SKILL.md`): Search Console'u okur, bulguları yorumlar ve buraya bir satır ekler. Sıklık: iki haftada bir yeterli; veri 2-3 gün geriden gelir.

## Kayıt

| Kontrol    | Dönem               | Tıklama | Gösterim | Blogdan tıklama | Dizin                                    | Not                                                             |
| ---------- | ------------------- | ------- | -------- | --------------- | ---------------------------------------- | --------------------------------------------------------------- |
| 22.12.2026 | 22 Eylül – 20 Aralık | 21      | 524      | 1               | Bakılan 9 yazının 6'sı dizinde, 3'ü değil | Günlük gösterim ay başında 0–7, 13–20 Aralık'ta 33–61; site haritası 210 adres, 0 hata |
| 28.12.2026 | 29 Kasım – 26 Aralık | 34      | 753      | 3               | Bakılmadı                                | Site toplamı tarih bazlıdır. Blog sayfaları 341 gösterim; en çok `deneme-sinavindan-sonra-ne-yapmali` (115, sıra 8,2). Günlük yayın ve konu planı (belge 8) bu gün kuruldu |

Tıklama ve gösterim, sayfa bazlı raporda dönen satırların toplamıdır.

## Bulgular (22 Aralık 2026)

- En çok tıklama alan sayfa bir 8. sınıf fen denemesi: 34 gösterimde 6 tıklama, sıra 3,4.
- `deneme-sinavindan-sonra-ne-yapmali` 60 gösterim, sıra 8,6. Gelen sorgular "yarın deneme var ne yapmalıyım" ve "yarın denemem var ne yapmalıyım": insanlar denemeden **önce** ne yapacağını soruyor, yazı sonrasını anlatıyor.
- "Türkiye Bursları 2027" tarih sorguları sıra 5–6'da.
- Taranmış ama dizine eklenmemiş: `lgs-puani-nasil-hesaplanir` (21 Aralık'ta yayınlandı, henüz erken), `lgs-2027-ornek-sorular-nasil-kullanilir`, `meb-dijital-ders-kitaplari-ucretsiz-kullanimi`.
- Klasördeki yazılarda neredeyse hiç site içi bağlantı yok; `blog_seo.py` hepsinde uyarıyor.
- Aylık arama (Türkiye, Keyword Planner): "lgs puan hesaplama" 673.000, "yks puan hesaplama" 368.000, "deneme puan hesaplama" 18.100, "ders çalışma programı" 8.100, "taban puanları" 8.100. İlk ikisinin sayfası `/hesaplama` altında var; yazılar ona bağlanmalı.

## Açık işler

- [ ] `deneme-sinavindan-sonra-ne-yapmali`: "denemeden önceki gün" bölümü ekle ya da ayrı yazı yaz ve ikisini bağla.
- [ ] Dizinde olmayan üç yazıya iç bağlantı ve özgün içerik ekle; ocak ortasında yeniden denetle.
- [x] Her yazının altında ilgili hesaplama, deneme ve yazılı sayfasına bağlantı var (29.12.2026); yazının adresinden ve başlığından kendiliğinden seçilir (`src/lib/blog-links.ts`).
- [x] Yayındaki 16 kapaksız yazıya kapak eklendi (28.12.2026).
