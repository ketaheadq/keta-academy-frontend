# 9. İlk ekranlar kime sesleniyor?

29 Aralık 2026'da canlı sitede okundu. Seçilen grup: **LGS'ye hazırlanan 8. sınıf öğrencileri ve velileri.** Bu liste, ana sayfa ile sınav sayfasının LGS için yeniden yazılmasından önceki adımdır (README, "One group, one sentence on the first screen").

## Özet

- Hiçbir genel sayfanın ilk ekranı önce LGS'ye seslenmiyor. LGS'ye seslenen sayfalar yalnızca LGS denemesinin kendisi ve üç LGS hesaplama aracı.
- Veliye seslenen tek ilk ekran `/ozel-ders`. Ana sayfada veli bölümü sayfanın altında.
- Site haritasındaki 55 denemenin 54'ü okul yazılısı, 1'i LGS (8. sınıf matematik). TYT ya da AYT denemesi yok.

## Değişecek sayfalar (öncelik sırasıyla)

| # | Sayfa | İlk ekranda ne yazıyor | Kime sesleniyor | Öneri |
| - | ----- | ---------------------- | --------------- | ----- |
| 1 | `/` | "Ücretsiz 5–12. sınıf dersleri ve deneme sınavları"; "Ders izle, deneme çöz, eksiğini gör."; 5–12. sınıf düğmeleri; ilk kart "Ders izle" | 5–12. sınıfın hepsi | LGS cümlesi ve LGS denemesi en üste. Sınıf düğmeleri ve "Ders izle" aşağıya |
| 2 | `/deneme-sinavlari` | "Sınavdan önce, kendini tanı."; hemen altında "Okul yazılısına mı hazırlanıyorsun?"; süzgeçler "Tümü" seçili; ilk görünen kart 11. sınıf fizik | Önce okul yazılısı, sonra herkes | LGS denemesi listenin başına, yazılı bağlantısı listenin altına |
| 3 | Menü ve sayfa altı (her sayfada) | "Dersler, Denemeler, Hesaplama, Özel Ders"; "5–12. sınıf öğrencileri için…" | 5–12. sınıf, özel ders arayan | Sayfa altı cümlesi yeni LGS cümlesiyle aynı olsun. "Özel Ders"in menüdeki yeri site sahibinin kararı (aşağıda) |
| 4 | `/kayit-ol`, `/hosgeldin` | "5–12. sınıf konu anlatımları"; "Kaçıncı sınıftasın?" | 5–12. sınıfın hepsi | Sınıf sorusu gerekli, kalsın. Yalnızca madde metni değişsin |
| 5 | `/sikca-sorulan-sorular` | "KetaLearn, 5–12. sınıf öğrencileri için…" | 5–12. sınıfın hepsi | İlk yanıt yeni cümleyle başlasın, kapsam ikinci cümlede kalsın |

## Başka gruba seslenen, ayrı işi olan sayfalar

| Sayfa | Grup | Öneri |
| ----- | ---- | ----- |
| `/yazili-sorulari` ve alt sayfaları | 5–12. sınıf, okul yazılısı | **Dokunma.** Ayrı arama işi |
| `/kurslar`, `/konular/…` | 5–12. sınıf | Kalsın; 8. sınıf dersleri öne alınabilir |
| `/hesaplama` | LGS, YKS ve okul notu | Kalsın; LGS araçları zaten ilk sırada |
| `/hesaplama/yks-…`, `/hesaplama/obp-hesaplama` | YKS adayı | Kalsın (arama trafiği). Aşağıdaki hataya bak |
| `/ozel-ders` ve öğretmen profilleri | Özel ders arayan veli | İzin sorusu açıkken öne çıkarma |
| `/sayfalar` ve blog | Karışık: YKS, üniversite, burs, meslek | Kalsın. Başlığında LGS geçen 2 yazı var; ana sayfadan bu ikisine bağlantı ver |

## LGS'ye zaten seslenenler

`/deneme-sinavlari/lgs-tarzi-8-sinif-matematik-denemesi-aralik`, `/hesaplama/lgs-puan-hesaplama`, `/hesaplama/lgs-net-hesaplama`, `/hesaplama/lgs-lise-tahmini`.

## Bu sırada bulunanlar

- [x] Sayfa altındaki bant "Bitirince netin ve konu raporun hazır" diyordu; rapor telefon formunun arkasında. "Bitirince netin hemen hazır" oldu.
- [ ] `/hesaplama/yks-net-hesaplama` ve `/hesaplama/yks-puan-hesaplama` "TYT ve AYT denemelerini online çöz" diyor, ama yayında hiç TYT ya da AYT denemesi yok. Çağrıyı kaldır ya da var olan bir sayfaya çevir.
- [ ] `/deneme-sinavlari` süzgecinde YKS, TYT ve AYT boş sonuç veriyor. Deneme gelene kadar gizle.
- [ ] `/ozel-ders` "Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın" diye başlıyor. İzin sorusu netleşene kadar menüde kalıp kalmayacağına site sahibi karar verir.

## Sıradaki adım

LGS cümlesini yazıp KetaLearn'ü tanımayan beş veliye ya da öğrenciye söylemek; sonra 1. ve 2. satırı o cümleyle değiştirmek.
