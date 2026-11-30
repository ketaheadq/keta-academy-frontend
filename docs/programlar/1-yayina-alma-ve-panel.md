# Yayına alma ve panel kullanımı

İlk parça iki değişiklikten oluşur: Strapi'de **Program** ve **Ön Kayıt** içerik türleri ile ön kayıt adresi; sitede `/programlar`, program sayfaları, ön kayıt formu ve ana sayfadaki kamp bölümü. İkisi de `programlar-sayfasi` dalında, mevcut PR'ların içindedir (Strapi #26, frontend #18).

## 1. Yayından önce

- [ ] [2-hukuki-yapilacaklar.md](2-hukuki-yapilacaklar.md) belgesinde **"yayından önce"** işaretli maddeler tamam. En önemlisi: yayındaki gizlilik politikası bugün "ad soyad, telefon ve veli bilgisi toplanmaz" diyor; ön kayıt formu tam bunları topluyor.
- [ ] İki PR gözden geçirildi.
- [ ] Varsayılan programların fiyatları ve sınıf aralıkları doğru. Strapi ilk açılışta, program listesi boşsa on programı kendisi ekler (liste Strapi reposunda `src/program/` altındadır). Yanlış bir fiyat varsa ya o dosyada ya da yayından hemen sonra panelde düzeltin.
- [ ] Canlı Strapi'de e-posta ayarları tanımlı (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL`). Deneme raporu bildirimleri geliyorsa tanımlıdır; ön kayıt aynı ayarları kullanır.

## 2. Yayın sırası

**Önce Strapi, sonra site.** Site programları `/api/programlar` adresinden okur. Strapi yayında değilken site hata vermez, "Programlar şu an hazırlanıyor" yazısını gösterir; ama ön kayıt da alınamaz.

1. Strapi PR'ını `main` ile birleştirin, ardından GitHub'da **Actions → Deploy → Run workflow**. Açılışta kendiliğinden olanlar:
   - `programlar` ve `on_kayitlar` tabloları oluşur. Eski `ders_programlari` tablosu yalnızca bu dalı daha önce çalıştırdığınız ortamlarda vardır; canlıda yoktur.
   - Herkese açık okuma izni programlara verilir; ön kayıtlar herkese kapalıdır, yalnızca form gönderme adresi açıktır.
   - Program listesi boşsa on varsayılan program eklenir.
2. Panelde kontrol edin: **Program** listesinde on kayıt var mı, fiyatlar doğru mu? Kamplara tarih girin (bölüm 4).
3. Site PR'ını `main` ile birleştirin, ardından **Actions → Verify and Deploy → Run workflow**.
4. Canlıda deneyin: bir program sayfasını açın, kendi numaranızla ön kayıt gönderin; panelde kaydı ve gelen e-postayı görün; sonra deneme kaydını silin.

## 3. Panelde programlar

Her program **Content Manager → Program** altında bir kayıttır. Değişiklikler sitede en geç beş dakika içinde görünür (sayfalar önbellekten sunulur).

| Alan                                | Ne işe yarar                                                                                                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ad`, `slug`                        | Programın adı ve adresi: `/programlar/<slug>`. Slug yayınlandıktan sonra değiştirilirse paylaşılmış bağlantılar kırılır.                                                          |
| `tur`                               | `tek_ders`, `paket` ya da `kamp`. Sitedeki tür filtresi ve rozet.                                                                                                                 |
| `kademe`, `sinav`                   | Rozette görünür ("Ortaokul · LGS").                                                                                                                                               |
| `minSinif`, `maxSinif`              | Programın açık olduğu sınıflar (5–12). Sınıf filtresi ve ön kayıt formundaki sınıf seçenekleri buradan gelir. Boş bırakılırsa kademenin tamamı sayılır (ortaokul 5–8, lise 9–12). |
| `aciklama`                          | Kartta ve program sayfasında adın altındaki cümle.                                                                                                                                |
| `dersler`                           | Ders planı: ders adı ve haftalık saat.                                                                                                                                            |
| `fiyat`                             | Tek ders ve pakette aylık, kampta toplam ücret (TL).                                                                                                                              |
| `eskiFiyat`                         | Doluysa üstü çizili gösterilir. Hukuki belgedeki indirim kuralını okumadan doldurmayın.                                                                                           |
| `sureHafta`                         | Kampın süresi. Doluysa fiyat "tek sefer" olarak, boşsa "aylık" olarak gösterilir.                                                                                                 |
| `baslangicTarihi`, `sonKayitTarihi` | Yalnızca kamp için (bölüm 4).                                                                                                                                                     |
| `minKisi`, `maxKisi`                | "4–6 kişilik grup" yazısı.                                                                                                                                                        |
| `ozellikler`                        | Her satır bir madde. Burada verilen sözler (deneme, rapor, veliye özet) tutulabilir olmalı.                                                                                       |
| `etiket`, `oneCikan`                | Karttaki renkli etiket ve vurgulu çerçeve.                                                                                                                                        |
| `sira`                              | Küçük sayı önce gelir.                                                                                                                                                            |
| `aktif`                             | Kapalıysa program sitede görünmez ve ön kayıt alınmaz.                                                                                                                            |

Sayfanın başlıkları, deneme kutusu, WhatsApp numarası ve sık sorulan sorular **Programlar Sayfası** kaydındadır; boş bırakılan alanda sitedeki varsayılan metin görünür.

## 4. Kamp açmak

1. Yeni bir Program kaydı açın, `tur` alanını `kamp` seçin.
2. `sureHafta`, `fiyat`, `minSinif`, `maxSinif` ve ders planını girin.
3. `baslangicTarihi` ve `sonKayitTarihi` alanlarını girin.

Sitede olanlar:

| Durum                                    | Sitede görünen                                                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Başlangıç tarihi boş                     | "Tarih yakında"; ön kayıt açık.                                                                                                                 |
| Tarihler girili, son kayıt günü geçmemiş | Tarih aralığı ve "son kayıt" günü; ön kayıt açık. Kamp ana sayfadaki **Kamplar** bölümünde ve o sınıftaki üyenin "Senin için" kartında görünür. |
| Son kayıt günü geçmiş                    | "Kayıt kapandı"; form kapanır, sunucu da ön kaydı reddeder. Ana sayfadan düşer.                                                                 |
| Kamp bitmiş (başlangıç + süre)           | Listelerden düşer; eski bağlantısı "Bu kamp sona erdi" der.                                                                                     |

Son kayıt günü dahildir: 12 Ocak yazdıysanız 12 Ocak gece yarısına kadar ön kayıt alınır (Türkiye saatiyle).

## 5. Ön kayıtları takip

Her form **Content Manager → Ön Kayıt** altında bir kayıt açar ve öğretmene bir e-posta gider. Panelin ana sayfasındaki **"Arama listesi: ön kayıtlar ve deneme raporları"** kutusu aranacak ön kayıt sayısını ve son on ön kaydı gösterir; "Kaydı aç" bağlantısı durumu ve arama notunu girdiğiniz ekrana götürür.

| Alan                                    | Açıklama                                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ogrenciAdSoyad`, `sinif`               | Öğrenci.                                                                                                          |
| `veliAdSoyad`, `veliTelefonu`           | Aranacak kişi. Numara her zaman velinindir.                                                                       |
| `mesaj`                                 | Ailenin eklediği not (uygun gün ve saatler gibi).                                                                 |
| `program`, `programAdi`, `fiyat`        | Hangi program ve formun gönderildiği andaki fiyat. Program sonradan silinse ya da fiyatı değişse de burada kalır. |
| `denemeBaslik`, `net`, `raporLinki`     | Aile daha önce deneme çözdüyse sonucu. Grubu seviyeye göre önermek için.                                          |
| `durum`                                 | Aşağıdaki akış.                                                                                                   |
| `aramaNotlari`                          | Her arama için tarih ve not.                                                                                      |
| `kvkkOnayi`, `aramaOnayi`, `onaySurumu` | Formda işaretlenen onaylar ve o günkü onay metninin sürümü.                                                       |
| `bildirimHatasi`                        | Öğretmene e-posta gönderilemediyse nedeni.                                                                        |

**Durum akışı**

1. **Aranacak**: yeni gelen ön kayıt.
2. **Arandi** ya da **Ulasilamadi**: arama yapıldı; notu `aramaNotlari` alanına yazın.
3. **Kesinlesti**: ödeme alındı, öğrenci bir gruba yerleşti. Bu artık bir **kesin kayıt**tır.
4. **Vazgecti**: aile vazgeçti ya da uygun grup bulunamadı.

**Bilmeniz gereken kurallar**

- Aynı telefon, aynı program ve aynı öğrenci adıyla ikinci kez gelen form yeni kayıt açmaz; mevcut kayıt güncellenir ve durumu yeniden **Aranacak** olur. Kesinleşmiş bir kayda dokunulmaz.
- Bir telefondan 24 saatte en çok 3 yeni ön kayıt alınır.
- Kesinleşmeyen ön kayıtlar 365 gün sonra kendiliğinden silinir; kesin kayıtlar silinmez.
- Aileye otomatik SMS ya da e-posta gitmez. Aile yalnızca ekrandaki "ön kaydınız alındı" yazısını görür; sözü verilen arama **bir iş günü içinde** yapılmalıdır.
- Sitede ödeme alınmaz. Ödeme ve belgesi (fatura) site dışında yürür; hukuki belgede ilgili bölüme bakın.

## 6. Sık karşılaşılanlar

| Belirti                            | Bakılacak yer                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Program sitede görünmüyor          | `aktif` açık mı? Kaydettikten sonra beş dakika geçti mi?                                        |
| Sınıf filtresinde program çıkmıyor | `minSinif` ve `maxSinif` o sınıfı kapsıyor mu?                                                  |
| Kamp "Kayıt kapandı" diyor         | `sonKayitTarihi` geçmiş. Uzatmak için tarihi ileri alın.                                        |
| Ön kayıt geldi, e-posta gelmedi    | Kayıttaki `bildirimHatasi` alanı; ardından SMTP ayarları.                                       |
| Aile "çok fazla istek" hatası aldı | Aynı telefondan o gün 3 ön kayıt yapılmış. Ertesi gün deneyebilir ya da WhatsApp'tan yazabilir. |
| Formda sınıf seçeneği yanlış       | Programın `minSinif` ve `maxSinif` alanları.                                                    |

## 7. Yerelde çalıştırma (geliştirici)

Üst klasördeki `Start-Keta.ps1`, Docker ile veritabanını, Strapi'yi ve siteyi birlikte kaldırır (site `http://localhost:43000`, Strapi `http://localhost:41337/admin`). Sitenin `.env.local` dosyası canlı Strapi'yi gösterdiği için `pnpm dev` ile açılan site **canlı** veriyi okur; form denemelerini canlıya göndermemek için yerel yığını kullanın.
