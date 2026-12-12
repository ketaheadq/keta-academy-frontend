# AI asistanlarında görünürlük takibi

ChatGPT, Perplexity, Gemini ve Copilot'un KetaLearn'ü kaynak gösterip göstermediğini ayda bir kontrol etmek için. Ne beklediğimiz [2-rakip-analizi-ve-seo.md](2-rakip-analizi-ve-seo.md) ve [3-yol-haritasi.md](3-yol-haritasi.md) belgelerinde; kısaca:

- **Belirli sorular** (sınıf, ders, dönem ve yazılı belli): canlı aramayla cevaplanır, kaynak gösterilir. Bing dizinine girdikten sonraki haftalarda çıkmayı bekliyoruz.
- **Niş sorular** (seviye tespit, veliye rapor): 1–3 ay.
- **Genel sorular** ("en iyi deneme sitesi"): modelin hafızasından gelir, büyük oyuncular çıkar; 6 ay ve üzeri.

## Nasıl yapılır

1. Ayın ilk haftası, **gizli pencerede ve oturum açmadan** (kişiselleştirme sonucu değiştirmesin).
2. Her soruyu olduğu gibi yapıştır. Soruyu değiştirme; ay ay karşılaştırabilmek için aynı kalmalı.
3. ChatGPT'de arama açık değilse soru sonunda "web'de ara" de.
4. Aşağıdaki tabloya yaz:
   - **K**: KetaLearn kaynak/link olarak verildi.
   - **A**: KetaLearn adı geçti ama link yok.
   - **—**: Hiç geçmedi.
   - Yanına ilk sıradaki kaynağı yaz (rakibi görmek için).
5. Google Analytics → Edinme → Trafik edinme: `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com` kaynaklarından gelen oturum sayısını not et.

## Sabit sorular

| #   | Soru                                                                                                           | Tür     |
| --- | -------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | 9. sınıf matematik 1. dönem 2. yazılı soruları online çözebileceğim bir site var mı?                           | Belirli |
| 2   | 10. sınıf kimya 2. dönem 1. yazılıda hangi konular çıkar? Online test önerir misin?                            | Belirli |
| 3   | 8. sınıf fen bilimleri 2. dönem 1. yazılıya nasıl hazırlanırım, deneme çözebileceğim yer var mı?               | Belirli |
| 4   | 11. sınıf fizik 1. dönem 2. yazılı için ücretsiz deneme sınavı                                                 | Belirli |
| 5   | 12. sınıf biyoloji 2. dönem 1. yazılı senaryo soruları nerede bulunur?                                         | Belirli |
| 6   | Çocuğumun matematikte hangi konularda eksik olduğunu ücretsiz öğrenebileceğim bir seviye tespit sınavı var mı? | Niş     |
| 7   | Kayıt olmadan çözülen, sonunda konu konu rapor veren ücretsiz online deneme sitesi                             | Niş     |
| 8   | Ortaokul öğrencisi için yazılıya hazırlık ve veliye rapor veren platform önerir misin?                         | Niş     |
| 9   | Ücretsiz online deneme sınavı çözebileceğim en iyi siteler hangileri?                                          | Genel   |
| 10  | Lise öğrencisi için ücretsiz konu anlatımı videoları ve deneme sınavları olan site                             | Genel   |

## Sonuçlar

| Ay      | Araç       | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  | AI'dan gelen oturum | Not |
| ------- | ---------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ------------------- | --- |
| 2027-01 | ChatGPT    |     |     |     |     |     |     |     |     |     |     |                     |     |
| 2027-01 | Perplexity |     |     |     |     |     |     |     |     |     |     |                     |     |
| 2027-01 | Gemini     |     |     |     |     |     |     |     |     |     |     |                     |     |
| 2027-01 | Copilot    |     |     |     |     |     |     |     |     |     |     |                     |     |

## Sonuçlar kötüyse bakılacaklar

- Soru 1–5'te hiç çıkmıyorsak: Bing Webmaster → URL Inspection ile ilgili yazılı sayfası Bing dizininde mi? Değilse "Request indexing".
- Kaynak gösterilen rakip sayfa neyi bizden iyi yapıyor (daha net cevap, tarih, tablo)? Yazılı sayfasının SSS'ine o soruyu ekle.
- Soru 6–8'de çıkmıyorsak: "seviye tespit" ve "veliye rapor" ifadeleri ana sayfada ve deneme sayfalarında açıkça geçiyor mu?
