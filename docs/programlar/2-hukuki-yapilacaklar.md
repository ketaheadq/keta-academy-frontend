# Hukuki yapılacaklar

> **Bu belge hukuki tavsiye değildir.** 30 Kasım 2026 tarihinde mevzuatın resmî metinlerinden (mevzuat.gov.tr, resmigazete.gov.tr, kvkk.gov.tr, bakanlık sayfaları) derlenmiş bir yapılacaklar listesidir. Amacı, avukat ve mali müşavirle yapılacak görüşmeye hazırlıklı gitmenizdir. Tutarlar 2026 yılı içindir ve her yıl yeniden değerlenir. "Belirsiz" yazan yerlerde resmî bir açıklama bulunamamıştır; "ikincil kaynak" yazan bilgiler resmî metinden değil, hukuk bürosu ya da basın yorumundan alınmıştır.

## Özet: öncelik sırası

| #   | Konu                                                                         | Ne zaman                           | Kimle                      |
| --- | ---------------------------------------------------------------------------- | ---------------------------------- | -------------------------- |
| 1   | Ücretli grup dersi için Millî Eğitim izni gerekip gerekmediği (bölüm 2)      | **Tahsilattan ve tanıtımdan önce** | Eğitim hukuku bilen avukat |
| 2   | Gizlilik politikası ve hizmet şartlarının güncellenmesi (bölüm 1)            | **Yayından önce**                  | Avukat                     |
| 3   | Üstü çizili eski fiyatların kaldırılması (bölüm 3)                           | **Yayından önce**                  | Siz, panelden              |
| 4   | Vergi kaydı, fatura ve KDV oranı (bölüm 6)                                   | İlk tahsilattan önce               | Mali müşavir               |
| 5   | Telefonda kurulan satış için ön bilgilendirme ve cayma (bölüm 5)             | İlk tahsilattan önce               | Avukat                     |
| 6   | Tanıtım araması ve mesajı için izin, İYS (bölüm 4)                           | Tanıtım yapmadan önce              | Avukat                     |
| 7   | Formlardaki onay kutularının yeni KVKK ilke kararına uydurulması (bölüm 8.1) | **Yayından önce**                  | Avukat, geliştirici        |
| 8   | Yurt dışındaki servislere veri aktarımı (bölüm 8.4)                          | En kısa zamanda                    | Avukat                     |
| 9   | Çerez onayı (bölüm 8.7)                                                      | En kısa zamanda                    | Geliştirici                |
| 10  | Sitede ödeme: ETBİS ve zorunlu bilgiler (bölüm 7)                            | Ödeme eklenmeden önce              | Avukat, mali müşavir       |

## 1. Yayından önce: sitedeki metinler

Bu maddeler sitenin koduna ve yayındaki metinlere bakılarak tespit edildi.

1. **Gizlilik politikası ön kayıtla çelişiyor.** Yayındaki metin (panelde "Gizlilik Politikası", yürürlük 24/11/2026) şunları söylüyor:
   - 4. madde: ad soyad, telefon numarası ve veliye ait bilgilerin talep edilmediği ve toplanmadığı.
   - 2. madde: platformda ücretlendirme ya da satış yürütülmediği.
   - 5. madde: deneme raporlarının veli iletişim verisi toplanmadan paylaşıldığı.

   Ön kayıt formu öğrencinin adını ve sınıfını, velinin adını ve cep telefonunu topluyor ve "KVKK aydınlatma metni" olarak bu sayfaya bağlanıyor; program sayfaları ücret gösteriyor. Metin güncellenmeden form yayına girerse aydınlatma yükümlülüğü yerine getirilmemiş olur.
   - **Yapılacak:** metne şunları ekletin: toplanan veriler; amaç (ön kaydı tamamlamak için aramak, gruba yerleştirmek); hukuki sebep; verinin kimlere ulaştığı (öğretmen, e-posta ve barındırma sağlayıcıları); saklama süresi (kesinleşmeyen ön kayıt 365 gün, kesin kayıt süresiz tutuluyor: bu sürenin de gerekçesi olmalı); başvuru yolu.
   - Aynı çelişki bugün de var: deneme raporu formu ad soyad ve telefon, veli sayfası veli numarası topluyor.
2. **Hizmet şartları ücretli programları anlatmıyor.** "Hizmetin tanımı" yalnızca ücretsiz dersleri, denemeleri ve özel ders profillerini sayıyor.
   - **Yapılacak:** grup programları, ön kaydın bağlayıcı bir sözleşme olmadığı, ödemenin nasıl alındığı ve vazgeçme koşulları eklensin.
3. **Formdaki metinler taslaktır.** Formda tek bir zorunlu kutu var ("aydınlatma metnini okudum ve anladım") ve altında bir bilgilendirme cümlesi: "Ön kaydınızı tamamlamak için sizi bu numaradan arayacağız. Numara başka bir amaçla kullanılmaz."
   - İkinci cümle bir taahhüttür: bu numaralar tanıtım ya da kampanya için aranmamalı, mesaj da gönderilmemelidir (bölüm 4).
   - Metin değişirse sitedeki `ON_KAYIT_ONAY_SURUMU` değeri (`src/lib/programlar.ts`) de değişmeli; her ön kayıt o günkü sürümü saklar.
4. **Kartlardaki sözler.** "Ayda 1 deneme ve konu bazlı rapor", "veliye aylık gelişim özeti", "önce/sonra net karşılaştırması" şu an elle tutulacak sözlerdir. Tutulamayacak olanı panelden kaldırın.

## 2. Millî Eğitim izni: en büyük risk

**Kural.** 5580 sayılı Özel Öğretim Kurumları Kanunu'na göre:

- Bir kurumda öğretime başlamak için kurum açma izni zorunludur ve hangi ad altında olursa olsun eğitim ve öğretim sunma amacıyla yürütülen faaliyetler Bakanlığın izin ve denetimine tabidir (madde 3).
- Okullar ve özel öğretim kursları dışında hiç kimse, ilköğretim ve ortaöğretim müfredatının tamamını ya da bir kısmını uygulayan, bununla ilgili deneme ya da seviye sınavı yapan kurum ya da yer açamaz, program oluşturamaz. Hüküm bunu **"yüz yüze veya uzaktan öğretim yöntemi ile"** diye açıkça yazar (ek madde 2).
- İzinsiz faaliyetin yaptırımı brüt asgari ücretin 20 katı idari para cezası (2026 için 660.600 TL) ve valilikçe kapatmadır.

**Neden bizi ilgilendiriyor.** 5–12. sınıf öğrencilerine ücretli, 4–6 kişilik gruplarla, okul derslerini ve LGS/TYT/AYT'yi anlatan çevrim içi dersler bu yasağın sözüne uyuyor. Bakanlık 2026 içinde izinsiz faaliyetlere karşı genelge ve yazılar yayımladı; denetimde internetteki tanıtımların da incelendiğini duyurdu.

**Belirsiz olanlar.**

- Yalnızca çevrim içi çalışan bir işletme için açık bir izin türü bulunamadı. "Özel öğretim kursu" (9–12. sınıf ve mezunlar; tek bilim grubu; fiziksel bina koşulları) ve 5–8. sınıflar için "sosyal etkinlik ve gelişim merkezi" fiziksel mekân ister. "Uzaktan öğretim yapan kurs" türü var, ama onaylı programlarla sınırlı.
- Yalnızca internette çalışan sağlayıcılara verilmiş yayımlanmış bir ceza örneği bulunamadı.
- Birebir özel ders kanunda ayrıca düzenlenmemiş; tek öğrenciye ders veren bir öğretmen uygulamada kurum sayılmıyor. Ama markası, takvimi ve öğretmen kadrosu olan grup dersi "özel ders"ten çok "kurs"a benzer.

**Yapılacaklar.**

- [ ] Eğitim hukuku bilen bir avukattan yazılı görüş alın: bu model izne tabi mi, hangi izinle yürütülebilir?
- [ ] Seçenekleri değerlendirin: izin almak, izinli bir kurumla ortak çalışmak, modeli birebir özel derse yaklaştırmak.
- [ ] Görüş gelene kadar sitede ve tanıtımlarda "kurs", "dershane", "etüt" sözcüklerinden ve sınav sonucu vaatlerinden kaçının.
- [ ] Bu soru yanıtlanmadan tahsilat yapmayın ve programları reklamla duyurmayın.

### Özel ders: ilan modeli (Aralık 2026)

Ücretli grup programları 10 Aralık 2026'da kaldırıldı. Şimdi ücretli olan tek hizmet birebir özel ders. Model şu: bağımsız öğretmenler başvuruyor, KetaLearn onları listeliyor ve veliyle buluşturuyor. Ücreti öğretmen belirliyor, profilinde yazıyor; veli öğretmene WhatsApp'tan ya da telefonla doğrudan ulaşıyor.

Bu modelin korunması, yazının gerçekle aynı olmasına bağlı. Sitedeki metinler 15 Aralık 2026'da buna göre düzeltildi ("öğretmenlerimiz" yerine "listelenen bağımsız öğretmenler"; ücretsiz ilk ders ve rapora göre plan öğretmenin kararı olarak; özel ders sayfasında "KetaLearn özel ders vermez" notu).

- [ ] Avukata sorun: bu model 5580 kapsamında "kurum" ya da "program" sayılır mı? Deneme raporunun özel derse yönlendirmesi bunu değiştirir mi?
- [x] KetaLearn öğretmenden komisyon ya da ücret alıyor mu, ödemeyi kim tahsil ediyor? **Karar (15 Aralık 2026): KetaLearn ne öğretmenden ne veliden ücret ya da komisyon alır ve almayacak; ödeme veli ile öğretmen arasında yapılır.** Site bunu özel ders sayfasında ve SSS'de söylüyor. Bu değişirse o metinler, bu belge ve mali müşavirle fatura konusu yeniden ele alınmalı.
- [ ] Öğretmenlerle yazılı bir listeleme sözleşmesi: bağımsız oldukları, ücreti ve faturayı kendilerinin düzenlediği, ilk dersi ücretsiz verdikleri (sitede bu söz veriliyor).
- [ ] Hizmet şartlarına (panel) avukat onayından sonra eklenecek taslak:

  > **Özel ders.** KetaLearn özel ders vermez. Özel Ders sayfasında, KetaLearn ile işçi ya da temsil ilişkisi olmayan bağımsız öğretmenler listelenir. Ders ücretini her öğretmen kendisi belirler. Dersin konusu, saati, ücreti ve ödemesi veli ile öğretmen arasında kararlaştırılır; özel ders sözleşmesi veli ile öğretmen arasında kurulur ve KetaLearn bu sözleşmenin tarafı değildir. KetaLearn, öğretmen profillerinde yer alan bilgileri yayımlamadan önce kontrol eder; şikâyetlerinizi [e-posta] adresine iletebilirsiniz.

- [ ] Yazılı sayfalarında "öğretmenlerimizin hazırladığı seviye tespit sınavı" ifadesi var (`src/app/yazili-sorulari/[sinif]/page.tsx`). Ek madde 2 "deneme ya da seviye sınavı" sözünü açıkça sayıyor; avukatın deneme sınavı görüşüne göre bu ifade de gözden geçirilmeli.

Kaynaklar: [5580 sayılı Kanun](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5580&MevzuatTur=1&MevzuatTertip=5), [Özel Öğretim Kurumları Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=15970&MevzuatTur=7&MevzuatTertip=5), [Bakanlık sık sorulan sorular](https://ookgm.meb.gov.tr/www/sss.php), [izinsiz faaliyet genelgesi haberi](https://www.meb.gov.tr/izinsiz-egitim-faaliyetlerine-yonelik-genelge-illere-gonderildi/haber/39844/tr).

## 3. İndirimli fiyat ve reklam

**Kural.**

- İlan edilen fiyat, bütün vergiler dahil toplam fiyat olmalıdır.
- İndirimli fiyatın yanında gösterilen önceki fiyat, hizmetlerde **indirimden hemen önce gerçekten uygulanmış fiyat** olmalıdır (Fiyat Etiketi Yönetmeliği madde 11, 11/10/2025'ten beri; Ticari Reklam Yönetmeliği madde 14, 1/8/2026'dan beri). Eski "son 30 günün en düşük fiyatı" kuralı artık geçerli değil.
- İndirim duyurusunda indirimin başlangıç ve bitiş tarihi yazmalıdır. Önceki fiyatın gerçekten uygulandığını ispat yükü satıcıdadır.
- Hiç uygulanmamış bir fiyatı üstü çizili göstermek aldatıcı indirim sayılır.
- İnternetteki aldatıcı reklamın 2026 cezası 1.083.706 TL ile 10.837.065 TL arasındadır; durdurma ve erişim engeli de verilebilir.
- Eğitim reklamlarında başarı ve puan garantisi, "en iyi" gibi ispatlanamayan iddialar yaptırıma konu oluyor: Reklam Kurulu Eylül 2026'da çevrim içi bir sınav hazırlık platformunun "puan garantili" reklamlarını durdurdu.

**Sitedeki durum.** Varsayılan programların beşinde eski fiyat dolu (örneğin 7.500 TL yerine 6.750 TL) ve bu programlar eski fiyattan hiç satılmadı.

**Yapılacaklar.**

- [ ] Yayından önce panelde bu beş programın `eskiFiyat` alanını boşaltın. Açılış fiyatını vurgulamak istiyorsanız üstü çizili fiyat yerine `etiket` alanına "Tanıtım fiyatı" yazın.
- [ ] İleride gerçek bir indirim yaparsanız önceki fiyatı fatura ya da tarihli fiyat listesiyle belgeleyin ve indirimin tarihlerini yazın.
- [ ] Fiyatların KDV dahil olduğundan emin olun (bölüm 6: oran lisans durumuna göre değişir).
- [ ] Garanti, sıralama ve puan artışı vaadi kullanmayın; öğrenci adı, fotoğrafı ya da sonucu paylaşmayın.

Kaynaklar: [Fiyat Etiketi Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=19819&MevzuatTur=7&MevzuatTertip=5), [Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20435&MevzuatTur=7&MevzuatTertip=5), [Reklam Kurulu 373. toplantı bülteni](https://ticaret.gov.tr/data/5d1c9edd13b87615344cd4c8/_373_Reklam_Kurulu_Basin_Bulteni.pdf).

## 4. Arama, SMS ve WhatsApp: ticari ileti ve İYS

**Kural.** 6563 sayılı Kanun ve Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik'e göre:

- Tanıtım amaçlı arama ve SMS ticari elektronik iletidir ve önceden onay ister. WhatsApp mevzuatta adıyla geçmez; liste açık uçlu olduğundan tanıtım mesajlarının kapsamda sayılması çok olasıdır (belirsiz).
- Onay önceden işaretli olamaz, hizmetin şartı yapılamaz. İnternetten alınan onay 24 saat içinde alıcıya teyit edilir ve 3 iş günü içinde İleti Yönetim Sistemi'ne (İYS) kaydedilir; kaydedilmeyen onay geçersizdir. İspat yükü işletmededir.
- Onay gerekmeyen hâller: devam eden abonelik ya da üyeliğe ilişkin bildirimler, tahsilat, borç hatırlatma ve teslimat bilgileri. Bunlar hiç tanıtım içermemelidir.
- **Formdan sonra yapılan arama gri alandır.** Velinin kendi isteğiyle bıraktığı numaranın ön kayıt için bir kez aranması uygulamada düşük risklidir; ama mevzuat bunu açıkça istisna saymaz.
- Aynı numaraya sonradan tanıtım ya da kampanya için arama ve mesaj, İYS'ye kayıtlı pazarlama onayı olmadan yapılamaz.
- 2026 cezası: onaysız ileti başına 2.859 TL ile 14.309 TL; toplu gönderimde on katına kadar.

**Sitedeki durum.**

- Ön kayıt formu, numaranın yalnızca ön kaydı tamamlamak için aranacağını söylüyor. Pazarlama onayı alınmıyor.
- Deneme raporu ve veli formlarında 10 Aralık 2026'dan beri iki ayrı kutu var: rapor için aranma ve isteğe bağlı, işaretsiz pazarlama izni (özel ders önerisi, kampanya; arama, SMS, WhatsApp). Onaylar metin sürümüyle (`ILETISIM_ONAY_SURUMU`) saklanıyor ama İYS'ye kaydedilmiyor; kaydedilmeyen onay geçersiz olduğundan bu numaralar İYS kaydına kadar tanıtım için kullanılamaz.

**Yapılacaklar.**

- [ ] Ön kayıt numaralarını yalnızca o ön kayıt için arayın; tanıtım içeriği eklemeyin. WhatsApp yanıtlarını da soruyla sınırlı tutun.
- [ ] Tanıtım yapmak istiyorsanız: İYS'ye kaydolun, formlara ayrı, isteğe bağlı ve işaretsiz bir pazarlama onayı ekletin, onayları 3 iş günü içinde İYS'ye işleyin.
- [x] Deneme raporu formundaki birleşik kutuyu ikiye ayırtın: rapor için arama ve kampanya izni.
- [ ] Aramalarda işletmenin adını söyleyin; her form gönderiminin kaydını saklayın.

Kaynaklar: [6563 sayılı Kanun](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6563&MevzuatTur=1&MevzuatTertip=5), [Ticari İletişim Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20914&MevzuatTur=7&MevzuatTertip=5), [İYS sık sorulan sorular](https://iys.org.tr/iys/sss).

## 5. Telefonla satış: mesafeli sözleşme, cayma ve abonelik

**Kural.** Sitede program listesi, formla ön kayıt ve telefonda ya da mesajla kurulan anlaşma, 6502 sayılı Kanun ve Mesafeli Sözleşmeler Yönetmeliği anlamında mesafeli sözleşmedir.

- **Ön bilgilendirme.** Aileye hizmetin temel nitelikleri, satıcının adı ve vergi ya da MERSİS numarası, adres ve telefon, vergiler dahil toplam fiyat, ödeme ve ifa koşulları, cayma hakkı ve nasıl kullanılacağı, uyuşmazlıkta başvuru yolları bildirilmelidir.
- **Telefonla satışta:** aramanın başında kimlik ve ticari amaç söylenir; siparişten hemen önce temel nitelikler, toplam fiyat ve cayma koşulları sözlü olarak anlatılır; tam metin ve cayma formu hizmet başlamadan önce kalıcı bir ortamla (e-posta, SMS) gönderilir ve ailenin teyidi alınır. Teyit yoksa sözleşme kurulmamış sayılır.
- **Cayma hakkı** 14 gündür ve hizmetlerde sözleşmenin kurulduğu gün başlar. Cayma doğru anlatılmadıysa süre bir yıla kadar uzar.
- **Cayma hakkının düşmesi.** Ders, ailenin onayıyla 14 gün dolmadan başlarsa cayma hakkı kullanılamaz; bunun için önceden bilgi verilmiş ve onay kayda geçmiş olmalıdır. "Belirli tarihte yapılan hizmet" istisnası eğitim için sayılmamıştır; kamplarda buna dayanmayın.
- **Abonelik.** Kendiliğinden yenilenen aylık paket abonelik sözleşmesidir: belirli süreli abonelikte otomatik yenileme şartı konamaz, iptal etmek kaydolmaktan zor olamaz, kullanılmayan ön ödeme iade edilir. Her ay ayrıca satın alınan paket için bu nitelendirme belirsizdir.
- Bu yükümlülüklere aykırılığın 2026 cezası sözleşme başına 3.973 TL'dir.

**Yapılacaklar.**

- [ ] Kısa bir ön bilgilendirme metni, mesafeli sözleşme ve cayma formu hazırlatın.
- [ ] Arama için bir metin yazın: kimlik, amaç, fiyat, cayma.
- [ ] Belgeleri ilk dersten önce e-posta ya da SMS ile gönderin; ailenin "aldım, kabul ediyorum" yanıtını saklayın.
- [ ] Ders 14 gün dolmadan başlayacaksa, cayma hakkının düşeceği uyarısıyla birlikte ailenin açık onayını alın ve saklayın.
- [ ] Aylık programlar kendiliğinden yenilenecek mi, karar verin. Sitedeki sık sorulan sorular bugün "ödeme aylık; devam etmek istemezseniz yenilemezsiniz" diyor; uygulama bununla aynı olmalı.
- [ ] Kayıtları 3 yıl saklayın.

Kaynaklar: [6502 sayılı Kanun](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5), [Mesafeli Sözleşmeler Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20237&MevzuatTur=7&MevzuatTertip=5), [Abonelik Sözleşmeleri Yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20480&MevzuatTur=7&MevzuatTertip=5).

## 6. Vergi ve fatura

**Kural.**

- Ücret almak vergi mükellefiyeti gerektirir. Öğretmen kadrosuyla ders düzenleyen işletmenin kazancı ticari kazançtır (şahıs işletmesi ya da şirket); tek başına ders veren öğretmenin kazancı serbest meslek kazancıdır.
- 1 Ocak 2026'dan beri e-Arşiv sistemine kayıtlı olmayan mükelleflerin de bütün faturaları, tutarı ne olursa olsun, e-Arşiv Fatura olarak düzenlenir (işletme hesabı ve basit usulde 2026 sonuna kadar 3.000 TL eşiği geçerlidir).
- Kendi sitesinden satış yapanlarda brüt satış 500.000 TL'yi geçince e-Fatura zorunluluğu doğar.
- Fatura düzenlememenin 2026 cezası ilk tespitte en az 17.000 TL'dir.
- **KDV.** 5580 sayılı Kanun kapsamında verilen eğitim hizmetlerinde oran %10'dur; bu kapsam dışındaki eğitim hizmetlerinde genel oran, yani %20 uygulanır. İzinsiz bir sağlayıcı %10 uygulayamaz.

**Sitedeki durum.** Gizlilik politikası platformun şirket kurulmadan, gerçek kişi tarafından yürütüldüğünü söylüyor. Program fiyatlarının KDV dahil olup olmadığı belirtilmiyor.

**Yapılacaklar (mali müşavirle).**

- [ ] İşletme türü ve defter usulü.
- [ ] Site dışında alınan her ödeme için veli adına e-Arşiv Fatura.
- [ ] Doğru KDV oranı ve sitedeki fiyatların KDV dahil olduğunun teyidi.
- [ ] Öğretmenlerle çalışma biçimi (bordro ya da serbest meslek makbuzu).

Kaynaklar: [Katma değer vergisi oranları kararı](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=33905&MevzuatTur=9&MevzuatTertip=5), [Gelir Vergisi Kanunu](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=193&MevzuatTur=1&MevzuatTertip=4).

## 7. Sitede ödeme başladığında

Bugün site sipariş ya da ödeme almadığı için Elektronik Ticaret Bilgi Sistemi'ne (ETBİS) kayıt zorunlu değildir. Sitede ödeme başladığı anda işletme "elektronik ticaret hizmet sağlayıcı" olur:

- [ ] Faaliyete başlamadan ETBİS kaydı (e-Devlet üzerinden, ücretsiz).
- [ ] Ana sayfadan tek tıkla ulaşılan bir "iletişim" bölümünde: ad ya da unvan, vergi ya da MERSİS numarası, adres, KEP adresi, e-posta, telefon.
- [ ] Ödeme bilgisi girilmeden önce vergiler dahil toplam fiyat ve sözleşme koşulları; sipariş özeti ve geri alma olanağı; siparişin gecikmeden teyidi.
- [ ] Ön bilgilendirmenin onaylatılması, düğmede ödeme yükümlülüğünün açıkça yazması, iadenin aynı ödeme aracıyla yapılması.
- [ ] Kayıtların 10 yıl saklanması.
- [ ] Faturalarda internet satışı bilgileri (site adresi, ödeme şekli ve tarihi).

Kaynaklar: [Elektronik ticaret yönetmeliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=39927&MevzuatTur=7&MevzuatTertip=5), [ETBİS tebliği](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=23842&MevzuatTur=9&MevzuatTertip=5), [Bakanlık sık sorulan sorular](https://ticaret.gov.tr/ic-ticaret/sikca-sorulan-sorular/elektronik-ticaret).

## 8. Kişisel veriler (KVKK)

### 8.1 Hukuki sebep ve onay kutuları

**Kural.**

- Açık rıza, KVKK madde 5'teki işleme şartlarından yalnızca biridir. Başka bir şart varken açık rıza istemek Kurul'a göre yanıltıcıdır ve hakkın kötüye kullanılmasıdır.
- **2026/347 sayılı ilke kararı** (Resmî Gazete 24.03.2026): başka bir işleme şartı varsa yalnızca aydınlatma yapılır, ayrıca rıza metni sunulmaz. Aydınlatma metni "kabul edilen" bir şey değildir: "okudum ve kabul ediyorum", "okudum ve onaylıyorum" hatalıdır; **"okudum ve anladım"** şimdilik uygun sayılmıştır. Aydınlatma ile açık rıza aynı sayfadaysa ayrı başlıklar ve ayrı beyanlarla sunulur.
- Ön kayıt ve velinin istediği arama için en uygun şart "sözleşmenin kurulmasıyla doğrudan ilgili olması"dır (madde 5/2-c). Açık nokta: bu hüküm "sözleşmenin taraflarına ait" veriyi kapsar; velinin temsil ettiği öğrencinin taraf sayılıp sayılmayacağı net değildir. Yedek: meşru menfaat (yazılı bir denge değerlendirmesiyle).

**Sitedeki durum.**

- Ön kayıt formunun ilk kutusu "aydınlatma metnini okudum ve anladım" diyor: karara uygun.
- Arama için rıza kutusu yok. İlk tasarımdaki zorunlu "aranmayı kabul ediyorum" kutusu, velinin kendi istediği arama için zorunlu rıza anlamına geldiğinden kaldırıldı; yerinde bir bilgilendirme cümlesi var.
- Deneme raporu ve veli formlarındaki aydınlatma kutusu 15 Aralık 2026'dan beri "okudum ve anladım" diyor (önceden "okudum, onaylıyorum", kararın hatalı saydığı kalıp).
- Kayıt (e-posta ya da Google) ve Google ile giriş, sitede de mobil uygulamada da iki zorunlu kutu istiyor: "Hizmet Şartları'nı okudum ve kabul ediyorum" (sözleşme) ve "aydınlatma metnini okudum ve anladım". Açık rıza istenmiyor. Onaylanan metin sürümü (`HESAP_METNI_SURUMU`) kullanıcı kaydında `onaySurumu` olarak, zamanı `onayTarihi` olarak arka uçta saklanıyor; zamanı sunucu yazıyor.
- Yalnızca e-posta ve şifreyle giriş yapan, bu değişiklikten önce açılmış hesapların kaydında onay sürümü yok; bu kullanıcılar Google ile girene kadar boş kalır.

**Yapılacaklar.**

- [ ] Ön kayıt için dayanılan işleme şartını (sözleşmenin kurulması, yedek olarak meşru menfaat) avukata teyit ettirin ve aydınlatma metnine yazdırın.
- [x] Deneme raporu ve veli formlarındaki "okudum, onaylıyorum" ifadesini "okudum ve anladım" yaptırın; kampanya iznini ayrı ve isteğe bağlı bir kutuya ayırtın (bölüm 4).
- [ ] Not alanı serbest metindir: formda "sağlık gibi özel bilgiler yazmayın" uyarısı var. Özel nitelikli veri sözleşme ya da meşru menfaate dayanarak işlenemez.
- [ ] Bu numaraları tanıtım için kullanmayın: Kurul 2026'da geri arama için alınan numaraları pazarlamada kullanan bir şirkete 1.000.000 TL ceza verdi (ikincil kaynak).

### 8.2 Aydınlatma metni

**Kural.** Aydınlatma, hukuki sebep ne olursa olsun en geç verinin toplandığı anda yapılır ve beş unsuru içerir (madde 10): veri sorumlusunun kimliği, işleme amaçları, verinin kimlere hangi amaçla aktarılabileceği, toplama yöntemi ve hukuki sebebi, ilgili kişinin madde 11'deki hakları. Yapıldığını ispat yükü veri sorumlusundadır. Kurul'un rehberi katmanlı aydınlatmayı kabul eder: toplama anında kısa metin, tam metne bağlantı. Birçok konuyu karıştıran genel bir gizlilik politikası aydınlatma sayılmayabilir.

**Yapılacaklar.**

- [ ] Ön kayıt formuna özel, kısa ve sade bir aydınlatma metni yazdırın; formun hemen üstünde kısa katman, bağlantıda tam metin.
- [ ] Metinde hangi madde 5 şartına dayanıldığı açıkça yazsın; gerçekte yapılan yurt dışı aktarımlar alıcı gruplarıyla belirtilsin.
- [ ] Metni sürümleyin ve tarihleyin; eski sürümleri saklayın. Site her ön kayıtla birlikte onay metninin sürümünü kaydediyor.

### 8.3 Çocuklar

- KVKK'da çocuklara özel bir madde ya da dijital rıza yaşı yoktur. Medeni Kanun'a göre erginlik 18'dir ve veli yasal temsilcidir. Kurul, ayırt etme gücü olan çocuğun da velinin de hakları kullanabileceğini kabul eder; yaş sınırı belirleyen bir Kurul metni bulunamadı.
- Kurul'un Haziran 2025 tarihli broşürü çocuk verisinde veri azaltma, çocuğa uygun dilde aydınlatma ve güçlü güvenlik ister.
- Adalet Bakanlığı'nın KVKK'yı güncelleyen bir taslak üzerinde çalıştığı ve taslakta dijital rıza yaşının bulunduğu bildiriliyor; metin kamuya açık değil (ikincil kaynak).

**Sitedeki durum.** Formu öğrenci de doldurabilir; "öğrenciysen formu velinle birlikte doldur" uyarısı var ama velinin bilgisi doğrulanmıyor.

**Yapılacaklar.**

- [ ] Aramada ilk iş velinin ön kayıttan haberdar olduğunu teyit etmek olsun.
- [ ] Öğrenciden yalnızca ad ve sınıf toplamaya devam edin.
- [ ] İleride öğrenciye ilişkin bir rıza gerekirse doğrulanmış veli iletişimi üzerinden alın.

### 8.4 Yurt dışına aktarım

**Kural.** 1 Haziran 2024'ten beri (7499 sayılı Kanun) yurt dışına aktarım için bir işleme şartının yanında şu üçünden biri gerekir: yeterlilik kararı (henüz hiçbir ülke için yok), uygun güvence (küçük işletme için Kurul'un standart sözleşmesi) ya da arızi istisnalar. Standart sözleşme imzadan sonra **beş iş günü içinde** Kurum'a bildirilir; bildirmemenin 2026 cezası 90.308 TL ile 1.806.177 TL arasındadır. Açık rıza yolu 1 Eylül 2024'ten beri yalnızca arızi, yani süreklilik göstermeyen aktarımlar için kullanılabilir. Sunucusu yurt dışında olan e-posta ve depolama hizmetini kullanmak da aktarım sayılır.

**Sitedeki durum.** Analitik, görsel barındırma, deneme raporundaki yapay zekâ yorumu ve (sağlayıcısına göre) öğretmene giden e-posta yurt dışındaki servislerle çalışıyor olabilir. Ön kayıt e-postası öğrencinin adını, velinin adını ve telefonunu içeriyor.

**Yapılacaklar.**

- [ ] Her servis için karar verin: veriyi Türkiye'de tutmak, kişisel veri göndermemek ya da standart sözleşme imzalayıp bildirmek. Büyük sağlayıcıların değiştirilmemiş Türkçe metni küçük bir müşteriyle imzalamaması avukata sorulacak asıl sorudur.
- [ ] Ön kayıt e-postasını yalnızca "yeni ön kayıt var, panele bakın" biçimine indirmeyi değerlendirin; e-posta sağlayıcısı yurt dışındaysa en kolay çözüm budur.
- [ ] Yapay zekâ servisine giden deneme verisi "adsız" olsa da, işletme sonucu kişiyle eşleyebiliyorsa kendiliğinden anonim sayılmaz. Aydınlatma metninde yapay zekâ kullanımını belirtin.

### 8.5 VERBİS

Yıllık çalışan sayısı 50'den az **ve** yıllık mali bilanço toplamı 100 milyon TL'den az olan, ana faaliyeti özel nitelikli veri işlemek olmayan veri sorumluları kayıttan muaftır (Kurul kararı 2025/1572). Muafiyet yalnızca kaydı ve ona bağlı yazılı envanter ve politika zorunluluğunu kaldırır; diğer bütün yükümlülükler sürer.

- [ ] Her yıl çalışan sayısını ve bilanço toplamını kontrol edip bir sayfalık muafiyet notu tutun.
- [ ] Muaf olsanız da basit bir envanter tutun: hangi veri, hangi amaç, hangi hukuki sebep, kime gidiyor, ne kadar saklanıyor.

### 8.6 Saklama ve silme

**Kural.** İşleme sebebi ortadan kalkınca veri silinir. Yazılı politika zorunluluğu olmayan (VERBİS'ten muaf) veri sorumlusu, silme yükümlülüğü doğduktan sonra **üç ay içinde** siler. Silme işlemleri kayda geçirilir ve kayıtlar en az üç yıl saklanır.

**Sitedeki durum.** Kesinleşmeyen ön kayıtlar 365 gün sonra kendiliğinden siliniyor; kesin kayıtlar silinmiyor. 365 gün bir üst sınırdır; amaç daha önce bitiyorsa (aile vazgeçti, ulaşılamadı, kamp başladı) silme yükümlülüğü o anda doğar.

- [ ] "Vazgeçti" ve "Ulaşılamadı" durumundaki ön kayıtlar için daha kısa bir süre belirleyin (ör. 90 gün) ve geliştiriciye uygulatın.
- [ ] Kesin kayıtlar için vergi ve sözleşme kayıtlarına göre bir saklama süresi belirleyin.
- [ ] Silme, öğretmenin posta kutusundaki bildirim e-postalarını ve yedekleri de kapsamalı.

### 8.7 Çerezler ve analitik

**Kural.** Kurul'un güncel Çerez Uygulamaları Rehberi (Temmuz 2025) reklam ve davranışsal çerezler için her durumda önceden açık rıza ister. Birinci taraf analitik, katı koşullarla (IP maskeleme, yalnızca anonim istatistik, verinin üçüncü tarafa iletilmemesi) rızadan muaf sayılabilir; yurt dışındaki bir üçüncü tarafın barındırdığı analitik bu koşulları büyük olasılıkla karşılamaz ve ayrıca yurt dışına aktarımdır. Rıza gereken çerezler varsayılan olarak kapalı olmalı; "kabul et", "reddet" ve "tercihler" düğmeleri eşit görünürlükte sunulmalıdır.

**Sitedeki durum (Aralık 2026).** Her sayfada bir çerez bildirimi var (`src/components/shared/feedback/cookie-consent.tsx`): "Reddet", "Tercihler" ve "Kabul et" eşit görünürlükte. 29 Aralık 2026'dan beri bildirim sol alt köşede küçük bir kart: ilk ekranda yalnızca amaç, reddetmenin siteyi değiştirmediği ve gizlilik politikası bağlantısı yazıyor; Google ve Vercel'in adları ile yurt dışına aktarım "Tercihler" > "Ayrıntılar" altında. Google Tag Manager, Google Analytics ve (28 Aralık 2026'dan beri) çerezsiz Vercel Web Analytics ile Speed Insights yalnızca "Analitik" açıldıktan sonra yükleniyor; o zamana kadar bu araçlara hiçbir istek gitmiyor. Tercihler bölümü sitenin tarayıcıda tuttuğu her kaydı adı, amacı, süresi ve sağlayıcısıyla listeliyor. Seçim 12 ay ya da metin sürümü (`CEREZ_METNI_SURUMU`) değişene kadar saklanıyor. Sayfa altındaki "Çerez tercihleri" bağlantısı bildirimi yeniden açıyor; onayı geri almak `_ga` çerezlerini siliyor.

- [x] Analitik etiketini, ziyaretçi onay verene kadar çalıştırmayacak biçimde düzelttirin; onay kutusunu sayfaya ekletin.
- [ ] Çerez adı, amacı, süresi ve birinci/üçüncü taraf bilgisini içeren ayrı bir çerez bildirimi yayımlayın. Liste şimdilik bildirimin "Tercihler" bölümünde; gizlilik politikasına ya da ayrı bir sayfaya da eklenmeli.
- [ ] Ders sayfaları ve mobil uygulamadaki ders ekranı YouTube oynatıcısını sayfa açılır açılmaz yüklüyor (`youtube.com`); YouTube (Google, ABD) kendi çerezlerini kullanıyor. Bildirimde "Ders videoları" olarak listeleniyor ama onaya bağlı değil. Avukata sorun: hizmetin parçası sayılıp onaysız kalabilir mi, yoksa oynatıcı yalnızca dokununca ve `youtube-nocookie.com` ile mi yüklenmeli?
- [ ] Deneme sınavına geliş kaynağını ve oturum numarasını (`keta-deneme-kaynak`, `keta-deneme-oturum`) tutan sekme kayıtlarının onaysız kullanılabileceğini avukata teyit ettirin; bildirimde "zorunlu" grubunda listeleniyor.
- [ ] Alternatif: Türkiye'de barındırılan, IP maskeleyen birinci taraf analitik.
- [ ] Mobil uygulama: kullanım istatistiği Firebase Analytics (Google, ABD) ile, sitedekiyle aynı GA4 mülküne gidiyor. Açılışta bir kez soruluyor ("İzin verme" ve "İzin ver" eşit), izin verilmeden hiçbir şey gönderilmiyor; reklam kimliği ve reklam sinyalleri hiç açılmıyor; Profil → Cihazda Saklananlar'dan kapatılınca cihazın analitik kimliği siliniyor. Avukata sorun: istem metni yeterli mi; aydınlatma metnine uygulamadaki analitiği ve yurt dışı aktarımı (bölüm 8.4) ekletin. App Store ve Google Play veri formlarında da beyan edin.

### 8.8 Veri ihlali, başvurular ve cezalar

- **İhlal:** öğrenildikten sonra gecikmeksizin ve en geç **72 saat** içinde Kurul'a bildirilir; etkilenen kişilere de makul sürede haber verilir.
- **Başvurular:** ilgili kişinin başvurusu en geç **30 gün** içinde, yazılı ya da elektronik olarak yanıtlanır. Telefonla verilen yanıt geçerli sayılmaz.
- **2026 idari para cezaları (madde 18):**

| Aykırılık                                  | 2026 tutarı (TL)     |
| ------------------------------------------ | -------------------- |
| Aydınlatma yükümlülüğü (madde 10)          | 85.437 – 1.709.200   |
| Veri güvenliği (madde 12)                  | 256.357 – 17.092.242 |
| Kurul kararlarına uymama                   | 427.263 – 17.092.242 |
| VERBİS (madde 16)                          | 341.809 – 17.092.242 |
| Standart sözleşmeyi bildirmeme (madde 9/5) | 90.308 – 1.806.177   |

Hukuki dayanağı olmayan işleme için ayrı bir ceza kalemi yoktur; Kurul bunu veri güvenliği kalemi üzerinden cezalandırır.

- [ ] Bir sayfalık ihlal planı yazın: kim karar verir, 72 saat, bildirim formu, velilere haber.
- [ ] Aydınlatma metninde bir başvuru kanalı gösterin; başvuruları e-postayla yanıtlayıp gönderim kanıtını saklayın.
- [ ] Barındırma sağlayıcısıyla veri işleme koşullarını yazılı hâle getirin.

Kaynaklar: [KVKK](https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6698.pdf), [2026/347 sayılı ilke kararı](https://www.resmigazete.gov.tr/eskiler/2026/03/20260324-3.pdf), [Aydınlatma Tebliği](https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig), [Yurt dışına aktarım yönetmeliği](https://www.resmigazete.gov.tr/eskiler/2024/07/20240710-2.htm), [standart sözleşmeler](https://www.kvkk.gov.tr/Icerik/7929/Standart-Sozlesmeler), [VERBİS kararı 2025/1572](https://www.resmigazete.gov.tr/eskiler/2025/10/20251001-4.pdf), [silme yönetmeliği](https://www.resmigazete.gov.tr/eskiler/2017/10/20171028-10.htm), [Çerez Rehberi](https://kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber), [veri ihlali bildirimi](https://www.kvkk.gov.tr/Icerik/5362/Veri-Ihlali-Bildirimi), [2026 ceza tutarları](https://www.kvkk.gov.tr/Icerik/8145/6698-sayili-kisisel-verilerin-korunmasi-kanunu-kapsaminda-idari-para-cezasi-tutarlari).

## 9. Sonraki aşamaların hukuki etkisi

| Aşama                       | Önceden çözülmesi gereken                                                                                                                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canlı ders                  | Ders kaydı çocukların görüntü ve sesini içerir: ayrı rıza, saklama süresi, erişim. Toplantı aracı yurt dışında veri işliyorsa aktarım kuralları.                                                                              |
| Veli takibi                 | Çocukların sınav sonuçlarının sürekli izlenmesi ve yapay zekâ ile yorumlanması için aydınlatma ve hukuki sebep. Gelişim özetleri tanıtım içermezse onay gerektirmeyen bildirim sayılabilir; içerirse pazarlama onayı gerekir. |
| SMS ya da e-posta bildirimi | Mesaj sağlayıcısı, İYS kaydı, bilgilendirme ile tanıtımın ayrılması.                                                                                                                                                          |
| Sitede ödeme                | Bölüm 7'nin tamamı; ödeme görünürlüğü artırdığı için bölüm 2'deki izin sorusu daha önce çözülmüş olmalı.                                                                                                                      |
