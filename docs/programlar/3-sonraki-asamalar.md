# Sonraki aşamalar

Bu belge, ilk parçadan (program sayfaları ve ön kayıt) sonra gelen işleri anlatır: her aşamanın hedefi, şimdiden verilmiş kararlar, bağımlılıklar ve henüz verilmemiş kararlar. Terimler [GLOSSARY.md](../../GLOSSARY.md) ile aynıdır.

Kural: **bir aşama yayınlanmadan sonrakine başlanmaz.** Her aşama başlamadan önce kendi soru turunu alır; aşağıdaki "Açık sorular" o turun başlangıç listesidir. Hukuki bağlantılar için [2-hukuki-yapilacaklar.md](2-hukuki-yapilacaklar.md) belgesine bakın.

## Nerede duruyoruz

| Aşama | Konu                                                               | Durum                                  |
| ----- | ------------------------------------------------------------------ | -------------------------------------- |
| 1     | Program sayfaları, sınıf ve tür filtresi, kamp tarihleri, ön kayıt | Yazıldı; birleştirme ve yayın bekliyor |
| 2     | Canlı ders                                                         | Tasarlanmadı                           |
| 3     | Testler ve veli takibi                                             | Tasarlanmadı                           |
| 4     | Sitede ödeme                                                       | Tasarlanmadı; isteğe bağlı             |

İlk parçada bilerek yapılmayanlar: kontenjan sayacı, canlı ders, veli takibi, sitede ödeme, mezunlar için ayrı sınıf, otomatik SMS ya da e-posta, test altyapısı.

## Aşama 2: Canlı ders

**Hedef.** Kesin kaydı olan öğrenci sitede grubunu, haftalık ders günlerini ve saatlerini görür; ders saatinde "Derse katıl" bağlantısıyla derse girer. Dersin kaydı varsa sonradan aynı yerde durur.

**Şimdiden verilmiş kararlar.**

- Dersler canlıdır ve harici bir araçla yapılır (Zoom ya da Google Meet). Sitede kendi yayın altyapımız olmaz.
- Site yalnızca takvimi ve bağlantıyı gösterir.
- Canlı ders her program türü için aynı altyapıyla çalışır (kamp, paket, tek ders).

**Yeni kavramlar.** İlk parçada **Grup** yalnızca bir sözcüktü ("4–6 kişilik grup"). Bu aşamada gerçek bir kayıt olur: hangi programın grubu, öğretmeni kim, hangi öğrenciler var, haftanın hangi gün ve saatlerinde toplanıyor, toplantı bağlantısı ne. "Ders planı" (haftada hangi dersten kaç saat) ile grubun gün ve saatleri ayrı şeylerdir; ikincisine bir ad vermek gerekecek.

**Bağımlılıklar.**

- **Üyelik zorunlu hale gelir.** Ön kayıt hesap istemiyor; ama ders bağlantısını yalnızca o grubun öğrencisi görmeli. Kesin kaydın bir üyelikle eşleşmesi gerekir.
- **Kesin kayıt gerçek bir adım olur.** Bugün "Kesinleşti" yalnızca paneldeki bir durumdur. Bu aşamada öğrenciyi bir gruba yerleştirmek o durumun parçası olur.

**Açık sorular.**

1. Öğrenci derse siteden mi girecek, yoksa bağlantı WhatsApp grubunda paylaşılıp site yalnızca takvimi mi gösterecek?
2. Kesin kayıt üyelikle nasıl eşleşecek: öğretmen panelden mi bağlar, öğrenciye tek kullanımlık bir davet bağlantısı mı gider, yoksa aynı telefon ya da e-posta ile mi eşlenir?
3. Toplantı bağlantısı grup başına sabit mi olacak, her ders için ayrı mı?
4. Ders kayıtları nerede duracak (Zoom bulutu, liste dışı YouTube, Drive), kim görebilecek, ne kadar süre saklanacak?
5. Yoklama tutulacak mı? Tutulacaksa kim işaretler ve veli takibinde görünür mü?
6. Öğretmenler yönetim panelinde mi çalışacak, yoksa sitede bir öğretmen ekranı mı gerekecek? Birden çok öğretmen olursa her biri yalnızca kendi gruplarını mı görmeli?
7. Ders iptali ya da saat değişikliği öğrenciye ve veliye nasıl duyurulacak? Bugün sistemde SMS ya da WhatsApp gönderimi yok.
8. Grup dolmadan (4 kişinin altında) dersler başlar mı? Başlamazsa ön kaydı kesinleşen aileye ne söylenir?
9. Bir öğrenci aynı anda iki programın grubunda olabilir mi (ör. paket ve kamp)? Takvim çakışması nasıl görünür?
10. Hangi araç seçilecek? Ücretsiz planlardaki süre sınırı, kayıt özelliği ve katılımcıların hesap açma zorunluluğu karşılaştırılmalı.

**Hukuki bağlantılar.** Ders kaydı çocukların görüntü ve sesini içerir; kayıt alınacaksa ayrı bir rıza ve saklama süresi gerekir. Toplantı aracı yurt dışında veri işliyorsa yurt dışına aktarım kuralları devreye girer.

**Teknik notlar.**

- Grup, ders oturumu ve gruba üyelik kayıtları kişisel veri taşır; ön kayıtta olduğu gibi arka uçta özel (herkese kapalı) içerik türü olmalı.
- Öğrenciye özel veriler için mevcut `learning` API'sindeki kalıp kullanılabilir: JWT ile kimlik, her sorguda sahiplik denetimi.
- Tarih ve saatlerde tek saat dilimi: Europe/Istanbul.

## Aşama 3: Testler ve veli takibi

**Hedef.** Programdaki öğrencinin deneme sonuçlarını veli izleyebilir. Program kartlarında bugün verilen sözler bu aşamanın asgari kapsamıdır: ayda bir deneme ve konu bazlı rapor, veliye aylık gelişim özeti, kampın başında ve sonunda deneme ile önce/sonra net karşılaştırması, konu sonu mini testler.

> Bu sözler şu an elle tutuluyor (öğretmen denemeyi yaptırır, raporu paylaşır). Site bunu otomatikleştirene kadar kartlardaki metinler doğru kalmalı; tutulamayacak bir söz varsa panelden kaldırın.

**Elde olanlar.** Deneme sınavı altyapısı (süreli sınav, otomatik puanlama, doğru/yanlış/net, konu bazlı oranlar), sonucun üyeliğe kaydı, konu bazlı PDF rapor, raporun tahmin edilemez bir anahtarla açılan bağlantısı, velinin numarasını eklediği sayfa, panelde arama listesi. Ön kayıt, varsa deneme sonucunu zaten kendine bağlıyor.

**Öneri (henüz karar değil).** Veli için hesap açılmaz. Her kesin kayıt için tahmin edilemez anahtarlı bir veli sayfası olur; öğretmen bağlantıyı veliye iletir. Bu, deneme raporunda zaten çalışan kalıptır ve rol, parola, parola sıfırlama gibi işleri gerektirmez. Bedeli: bağlantıyı elinde tutan herkes sayfayı açabilir, bu yüzden bağlantının iptal edilebilmesi ve süresinin olması gerekir.

**Açık sorular.**

1. Veli nasıl erişir: anahtarlı bağlantı mı, veli üyeliği mi? (Bu karar bir ADR ister: geri dönmesi zor ve gerekçesi koddan okunmaz.)
2. Hangi testler izlenir: yalnızca programa atanmış denemeler mi, öğrencinin çözdüğü bütün denemeler mi, ders içi quizler de mi?
3. Denemeler programa nasıl atanır: kampın ilk ve son günü, paketlerde her ayın belirli haftası? Atanan denemeyi çözmeyen öğrenci için ne olur?
4. Öğrencinin deneme sonucu kesin kayda nasıl bağlanır? Üyelik şart mı, yoksa öğretmen sonucu elle de girebilmeli mi (kâğıt üzerinde yapılan deneme)?
5. "Aylık gelişim özeti"ni kim yazar: şablondan otomatik mi çıkar, yapay zekâ taslak hazırlayıp öğretmen mi onaylar, yoksa öğretmen mi yazar?
6. Özet veliye nasıl ulaşır: öğretmenin elle paylaştığı bağlantı mı, SMS mi, e-posta mı? Otomatik gönderim bir mesaj sağlayıcısı ve ticari ileti izinleri gerektirir.
7. Veli sayfasında neler görünür: netler, konu bazlı başarı, önce/sonra karşılaştırması, yoklama, öğretmen notu? Öğrenci aynı sayfayı görür mü?
8. Bağlantı ne kadar geçerli, nasıl iptal edilir, iki çocuğu olan veli iki ayrı bağlantı mı alır?
9. Grup ortalamasıyla karşılaştırma gösterilecek mi? 4–6 kişilik grupta ortalama, diğer öğrencilerin sonucunu ele verebilir.
10. Program bittiğinde ya da öğrenci ayrıldığında veli sayfası ve veriler ne olur?

**Hukuki bağlantılar.** Çocukların sınav sonuçlarının sürekli izlenmesi, yapay zekâ ile yorum üretilmesi ve bu verinin yurt dışındaki bir servise gönderilmesi ayrı ayrı değerlendirilmeli. Ayrıntı hukuki belgede.

## Aşama 4: Sitede ödeme (isteğe bağlı)

**Ne zaman.** Telefonla tahsilat yetmediğinde: ön kayıt sayısı elle takip edilemeyecek kadar arttığında ya da aileler kartla ödemek istediğinde.

**Gerekenler.**

- Bir ödeme sağlayıcısıyla üye iş yeri sözleşmesi; bunun için şirket ve vergi kaydı.
- Sitede ön bilgilendirme formu ve mesafeli satış sözleşmesi; cayma ve iade akışı.
- Fatura (e-Arşiv) düzeni.
- Aylık programlar otomatik yenilenecekse abonelik kuralları.

**Açık sorular.**

1. Tek çekim mi, taksit mi? Aylık programlarda otomatik yenileme olacak mı, yoksa her ay elle mi ödenecek?
2. Ödeme alındığında kesin kayıt kendiliğinden mi oluşur, yoksa öğretmen grubu netleştirdikten sonra mı ödeme bağlantısı gider?
3. Cayma ve iade: ders başladıktan sonra iade kuralı ne olacak?
4. İndirim ve kardeş indirimi nasıl tanımlanacak?
5. Ödeme ekranını veli mi görür, öğrenci mi? Reşit olmayan kullanıcı ödeme adımına gelebilir mi?

## Küçük işler ve ertelenenler

- **Kontenjan.** "Son 2 yer" gibi bir sayaç, Grup gerçek bir kayıt olduğunda (aşama 2) anlamlı olur.
- **Mezun öğrenciler.** Üyelikte sınıf 5–12 ile sınırlı. Mezunlar için seçenek eklenirse sınıf filtresi, ön kayıt formu ve üyelik birlikte değişmeli.
- **Ön kayıt onayı.** Bugün aileye yalnızca ekrandaki onay görünüyor. SMS ya da e-posta ile onay, bir sağlayıcı ve ilgili izinler gerektirir.
- **Spam koruması.** Formda görünmez tuzak alan ve telefon başına günlük sınır var; IP başına sınır ve doğrulama (Turnstile benzeri) yok. Sahte kayıt görülürse eklenmeli.
- **Panel kolaylıkları.** Ön kayıtları programa ve duruma göre süzmek, dışa aktarmak, uzun süre "Aranacak" kalanları hatırlatmak.
- **Üstü çizili eski fiyat.** Fiyat geçmişi tutulmuyor; gösterimin kuralları hukuki belgede. Kural netleşene kadar eski fiyat alanını boş bırakmak en güvenlisi.
- **Metin tutarlılığı.** Sözlükte hesap açmak "üyelik". Sitedeki eski "kayıt ol" metinleri bu işte değiştirilmedi.
- **Arama motorları.** Program sayfalarına yapılandırılmış veri ve paylaşım görseli.
- **Test altyapısı.** İki repoda da otomatik test yok. İlk adaylar: "kayıt açık mı" tarih kuralı, sınıf aralığı, telefon doğrulaması ve yinelenen ön kayıt kuralı.
