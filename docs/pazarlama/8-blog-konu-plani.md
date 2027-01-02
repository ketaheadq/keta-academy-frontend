# 8. Blog konu planı

Günlük blog görevinin okuduğu sıra. Görev iki günde bir **sıradaki ilk işaretsiz konuyu** yazar, satırını işaretler (`[x]`, tarih ve slug ile) ve en az 10 konu kalsın diye pazartesi günleri sırayı Search Console ile Keyword Planner'dan tamamlar. Nasıl yazıldığı: `.claude/skills/blog-yazari/SKILL.md`. Betikler: `scripts/README-blog.md`.

## Kurallar

- Bir konu, sitede ya da `../content/blogs` içinde aynı soruyu cevaplayan yazı varsa **yazılmaz**; o yazı güncellenir ve satır "güncellendi" diye işaretlenir.
- Büyük hesaplama aramalarının sayfası `/hesaplama/…` altında var. Yazı o sayfayla yarışmaz; nasıl hesaplandığını anlatır ve sayfaya bağlanır.
- Tarih, kontenjan, puan, ücret: yalnızca yazıldığı gün resmî kaynaktan (ÖSYM, MEB, YÖK) okunan değer yazılır ve kaynağa bağlantı verilir. Doğrulanamayan konu atlanır, satırına neden yazılır.
- "Zaman" sütunu dolu olan konu, o tarihten en çok üç hafta önce yazılır; günü geçtiyse atlanır.
- Hacim, Türkiye'de aylık ortalama aramadır (Keyword Planner, Aralık 2026). Sıranın garantisi değildir.
- Rakip adı, öğrenci adı, sonuç vaadi yok; KetaLearn için "kurs", "dershane", "etüt" denmez (bkz. `AGENTS.md` → Marketing).

## Sıra

| Durum | Konu (ana sorgu)                                              | Hacim            | Bölüm (`page`)                   | Bağlanacak sayfa                                             | Zaman                  |
| ----- | ------------------------------------------------------------- | ---------------- | -------------------------------- | ------------------------------------------------------------ | ---------------------- |
| [x] 29 Aralık 2026 `deneme-sinavindan-onceki-gun-ne-yapmali` | Deneme sınavından önceki gün ne yapmalı | Search Console¹  | `sinavlar`                       | `/deneme-sinavlari`, `deneme-sinavindan-sonra-ne-yapmali`    | —                      |
| [x] 31 Aralık 2026 `yariyil-tatili-2027-ne-zaman` | Yarıyıl tatili 2027 ne zaman; tatilde çalışma planı           | 90.500 + 74.000  | `lise`                           | `/deneme-sinavlari`, `yks-2027-haftalik-calisma-plani`       | Ocak başı (MEB takvimi) |
| [x] 2 Ocak 2027 `msu-2027-basvurusu-tarihler-ve-adimlar` | MSÜ 2027 başvurusu: tarihler ve adımlar | 74.000           | `yuksekogretim-kurumlari-sinavi` | `/hesaplama/yks-net-hesaplama`, YKS başvuru yazısı           | Başvuru öncesi (ÖSYM)  |
| [ ]   | Karne notu ve dönem puanı nasıl hesaplanır                    | 8.100            | `lise`                           | `/hesaplama/ders-ortalamasi-hesaplama`                       | Karne öncesi           |
| [ ]   | Takdir ve teşekkür belgesi kaç puanla alınır                  | —                | `lise`                           | `/hesaplama/takdir-tesekkur-hesaplama`                       | Karne öncesi           |
| [ ]   | TYT matematik konuları ve soru dağılımı                       | 27.100 + 12.100  | `yuksekogretim-kurumlari-sinavi` | `/hesaplama/yks-net-hesaplama`, TYT matematik yazısı         | —                      |
| [ ]   | AYT matematik konuları ve soru dağılımı                       | 18.100 + 22.200  | `yuksekogretim-kurumlari-sinavi` | `ayt-matematik-zayif-konu-analizi`, `/deneme-sinavlari`      | —                      |
| [ ]   | YKS'de net nasıl hesaplanır; kaç yanlış bir doğruyu götürür   | 246.000 (araç)   | `yuksekogretim-kurumlari-sinavi` | `/hesaplama/yks-net-hesaplama`                               | —                      |
| [ ]   | OBP nedir, YKS puanını nasıl etkiler                          | 74.000 (araç)    | `yuksekogretim-kurumlari-sinavi` | `/hesaplama/obp-hesaplama`, `/hesaplama/yks-puan-hesaplama`  | —                      |
| [ ]   | TYT konuları ve soru dağılımı (bütün dersler)                 | 18.100 + 14.800  | `yuksekogretim-kurumlari-sinavi` | ders yazıları, `/deneme-sinavlari`                           | —                      |
| [ ]   | Bursluluk sınavı (İOKBS) 2027: başvuru ve hazırlık            | 40.500 + 33.100  | `burslar`                        | `/deneme-sinavlari`, `/yazili-sorulari/…`                    | Başvuru öncesi (MEB)   |
| [ ]   | LGS 2027 başvurusu ve takvimi                                 | 49.500           | `sinavlar`                       | `/hesaplama/lgs-puan-hesaplama`, LGS örnek sorular yazısı    | Başvuru öncesi (MEB)   |
| [ ]   | İkinci dönem ne zaman başlıyor; ikinci döneme başlangıç planı | 5.400            | `lise`                           | `/yazili-sorulari/…`, çalışma planı yazısı                   | Ocak sonu              |
| [ ]   | TYT fizik konuları ve soru dağılımı                           | 14.800           | `yuksekogretim-kurumlari-sinavi` | `/deneme-sinavlari`, `ayt-fizikte-hatalar-neden-tekrarlanir` | —                      |
| [ ]   | TYT kimya konuları                                            | 14.800           | `yuksekogretim-kurumlari-sinavi` | `/yazili-sorulari/…/kimya`, `/deneme-sinavlari`              | —                      |
| [ ]   | TYT biyoloji konuları                                         | 14.800           | `yuksekogretim-kurumlari-sinavi` | `/yazili-sorulari/…/biyoloji`, `/deneme-sinavlari`           | —                      |
| [ ]   | TYT Türkçe konuları ve soru dağılımı                          | 12.100           | `yuksekogretim-kurumlari-sinavi` | `tyt-turkce-dogru-yanlis-cozum-yontemi`                      | —                      |
| [ ]   | Ders çalışma programı nasıl hazırlanır                        | 8.100            | `sinavlar`                       | `yks-2027-haftalik-calisma-plani`, `pomodoro-teknigi-yks-calismasi` | —               |
| [ ]   | YKS başarı sırası nasıl okunur                                | 90.500 (araç)    | `yuksekogretim-kurumlari-sinavi` | `/hesaplama/yks-puan-hesaplama`, `taban-puanlari-nasil-okunur` | —                    |
| [ ]   | Lise taban puanları ve yüzdelik dilim nasıl okunur            | 8.100 + 5.400    | `lise`                           | `/hesaplama/lgs-lise-tahmini`                                | —                      |
| [ ]   | Fen lisesi nedir, nasıl girilir                               | 14.800           | `lise`                           | `/hesaplama/lgs-puan-hesaplama`, `/hesaplama/lgs-lise-tahmini` | —                    |
| [ ]   | AYT fizik konuları                                            | 14.800           | `yuksekogretim-kurumlari-sinavi` | `ayt-fizikte-hatalar-neden-tekrarlanir`                      | —                      |
| [ ]   | AYT biyoloji konuları                                         | 12.100           | `yuksekogretim-kurumlari-sinavi` | `/yazili-sorulari/…/biyoloji`                                | —                      |
| [ ]   | AYT kimya konuları                                            | 9.900            | `yuksekogretim-kurumlari-sinavi` | `/yazili-sorulari/…/kimya`                                   | —                      |
| [ ]   | Deneme puanı nasıl yorumlanır                                 | 18.100           | `sinavlar`                       | `/hesaplama/yks-puan-hesaplama`, deneme yazıları             | —                      |
| [ ]   | İki yıllık bölümler: önlisans nedir, TYT ile nasıl girilir    | 33.100           | `universite`                     | `/hesaplama/yks-puan-hesaplama`, bölüm seçimi yazısı         | —                      |
| [ ]   | LGS matematik konuları                                        | 4.400            | `sinavlar`                       | `/hesaplama/lgs-net-hesaplama`, `/deneme-sinavlari`          | —                      |
| [ ]   | LGS konuları ve soru dağılımı                                 | 3.600            | `sinavlar`                       | `/hesaplama/lgs-puan-hesaplama`                              | —                      |
| [ ]   | YKS tercih kılavuzu nasıl okunur                              | 27.100           | `universite`                     | `taban-puanlari-nasil-okunur`, bölüm seçimi yazısı           | Temmuz (kılavuz çıkınca) |

¹ "yarın deneme var ne yapmalıyım" sorguları `deneme-sinavindan-sonra-ne-yapmali` yazısını sıra 10–11'de getiriyor (29 Kasım – 26 Aralık: 10 gösterim).

## Güçlendirilecek yazılar (yeni yazı değil)

Pazartesi kontrolünde ele alınır; değişiklik `--update` ile yüklenir.

- [ ] `yks-calisirken-yapay-zeka-kullanimi`: "yks yapay zeka araçları" 19 gösterim, sıra 16,9. Sorguyu bir H2'ye ve ilk paragrafa koy, araçları karşılaştıran bir bölüm ekle.
- [ ] Sitede iç bağlantısı olmayan eski yazılar (`py scripts/blog_seo.py` listeler): her birine en az iki site içi bağlantı.
- [ ] `page: demo-yazilar` yazan eski dosyalar: yeniden yüklenecekse önce gerçek bölüm yazılmalı.
