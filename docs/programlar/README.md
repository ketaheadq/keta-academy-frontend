# Programlar: yapılanlar ve yapılacaklar

> **Kaldırıldı (8 Aralık 2026).** Ücretli grup programları, Millî Eğitim izni sorusu nedeniyle ([2-hukuki-yapilacaklar.md](2-hukuki-yapilacaklar.md), bölüm 2) siteden kaldırıldı. `/programlar` adresleri `/ozel-ders`'e yönlenir. Bu klasör geçmiş kayıt olarak duruyor; aşağıdakiler kaldırılmadan önceki durumu anlatır.

Bu klasör, KetaLearn'ün ücretli grup programları (tek ders, paket, kamp) için yapılan ilk parçayı ve bundan sonra yapılması gerekenleri anlatır. Terimler [GLOSSARY.md](../../GLOSSARY.md) ile aynıdır.

| Belge                                                  | Ne zaman okunur                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| [1-yayina-alma-ve-panel.md](1-yayina-alma-ve-panel.md) | PR'ları birleştirip yayına almadan önce; panelde program, kamp ve ön kayıt yönetirken |
| [2-hukuki-yapilacaklar.md](2-hukuki-yapilacaklar.md)   | Yayından önce mutlaka; ödeme almaya başlamadan önce yeniden                           |
| [3-sonraki-asamalar.md](3-sonraki-asamalar.md)         | Canlı ders, veli takibi ya da ödeme işine başlamadan önce                             |

## İlk parçada ne var

- **Program modeli.** arka uçta tek bir **Program** içerik türü; türü tek ders, paket ya da kamp. Her programın açık olduğu sınıflar, kampın başlangıç ve son kayıt tarihi var.
- **`/programlar` sayfası.** Sınıf ve tür filtresi; üyenin kendi sınıfı seçili gelir. Kartta "Ön kayıt yap" ve ikincil WhatsApp "Soru sor" düğmesi.
- **Program sayfası.** Her programın kendi adresi (`/programlar/<program>`): fiyat, ders planı, kamp tarihleri ve ön kayıt formu.
- **Ön kayıt.** Hesap ve ödeme istemeyen form: öğrencinin adı ve sınıfı, velinin adı ve telefonu, isteğe bağlı not ve aydınlatma metnini okuduğu beyanı. Kayıt panele "Aranacak" olarak düşer, öğretmene e-posta gider. Aile daha önce deneme çözdüyse sonucu kayda eklenir.
- **Kamplar öne çıkar.** Ana sayfada deneme bölümünün altında, yalnızca kaydı açık kamp varken görünen "Kamplar" bölümü; üyenin sınıfına açık kamp "Senin için" bölümünde.
- **Varsayılan programlar.** On program arka uç ilk açılışta, liste boşsa kendiliğinden eklenir. Fiyatların tek kaynağı paneldir.

## Alınan kararlar

| Konu           | Karar                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kavram         | Kaydolunan şey **Program**; **Kamp** onun bir türü ([ADR 0001](../adr/0001-kamp-bir-program-turu.md)). Küçük öğrenci topluluğu **Grup**, haftalık saat dağılımı **ders planı**. |
| Sınıf          | Program bir ya da birden çok sınıfa açık olabilir; sayfa önce sınıfa göre süzülür.                                                                                              |
| Kamp tarihleri | Başlangıç ve son kayıt tarihi; bitiş süreden hesaplanır. Tarihsiz kamp "Tarih yakında" der ve ön kayıt alır. Tek ders ve paket tarihsizdir.                                     |
| Ön kayıt       | Hesap gerekmez, telefon her zaman velinin. Sitede ödeme yok: ekip veliyi arayıp kaydı ve ödemeyi kesinleştirir.                                                                 |
| Takip          | Aranacak → Arandı / Ulaşılamadı → Kesinleşti / Vazgeçti. Ödemesi alınıp gruba yerleşen ön kayıt **kesin kayıt**tır.                                                             |
| Yinelenen form | Aynı telefon, program ve öğrenci adı yeni kayıt açmaz. Bir telefondan günde en çok 3 yeni ön kayıt.                                                                             |
| Saklama        | Kesinleşmeyen ön kayıtlar 365 gün sonra silinir.                                                                                                                                |
| Kontenjan      | Sayaç yok. Kamp son kayıt tarihiyle, diğer programlar panelden kapanır.                                                                                                         |
| Canlı ders     | Canlı, harici araçla; ayrıntısı sonraki aşamada.                                                                                                                                |
| Veli takibi    | Sonraki aşamada.                                                                                                                                                                |
| Üyelik         | Hesap açmanın adı "üyelik"; "kayıt" yalnızca programlar için.                                                                                                                   |

## Kod nerede

| Yer          | Dosyalar                                                                                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eski arka uç | `src/api/program/`, `src/api/on-kayit/`, `src/program/` (kurallar, ön kayıt, varsayılan programlar), `config/cron-tasks.ts` (silme), `src/admin/widgets/` (arama listesi)                                 |
| Site         | `src/lib/programlar.ts`, `src/app/programlar/`, `src/components/features/programlar/`, `src/components/features/home/home-sections.tsx` (Kamplar bölümü), `src/components/onboarding/grade-shortcuts.tsx` |
