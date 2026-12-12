# Yol haritası

Öncelik sırasıyla. Her madde ayrı bir branch ve PR olarak ilerler.

1. **Yazılı haftası açılış sayfaları** (`feature/yazili-haftasi-landing-pages`)
   - Migration: `denemeler` tablosuna `donem` (1, 2) ve `yazili_no` (1, 2) kolonları; panelde ve soru-yazari API'sinde bu alanlar.
   - `/deneme-sinavlari/[sinif]/[ders]/[donem-yazili]` hiyerarşik sayfalar: başlık, açıklama, konu dağılımı, denemeler, SSS, JSON-LD.
   - Sitemap'e yeni sayfalar; liste sayfasının başlığını genişletmek.
   - Hedef: 2. dönem 1. yazılı (mart) sayfaları ocak sonuna kadar yayında.
2. **Teknik SEO temizliği.** Search Console'dan hata veren URL listesi → `next.config.ts` 301 yönlendirmeleri; sitemap'i yeniden göndermek.
3. **Rapora sosyal kanıt.** Rapor ekranında eksik konuya uygun öğretmen kartı ve 2–3 veli yorumu.
4. **15 dakikalık ücretsiz analiz dersi teklifi.** Rapor CTA'sı ve WhatsApp mesaj metni.
5. **WhatsApp bildirimi.** Önce öğretmene yeni talep bildirimi; sonra (iş kararı verilirse) veliye otomatik rapor teslimi.
6. **Açık çözüm sayfaları.** Deneme sonrası soru soru metin çözüm, `VideoObject` ile video çözüm.
