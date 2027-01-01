# Blog betikleri

Bir markdown dosyasını blog yazısına çevirip siteye yükleyen, kapağını bulan ya da üreten, yayınlamadan önce denetleyen ve bunu düzenli olarak kendi kendine yapabilen beş betik. Hepsi Python 3 standart kitaplığıyla çalışır; yalnızca kapak işleri için Pillow gerekir (`py -m pip install pillow`).

```
../content/blogs/<slug>.md ──► blog_seo.py (denetim + yayın kapısı)
                              create-blog.py ──► blog_images.py (fotoğraf) ─┐
                                    │           yapay zekâ (Cloudflare/OpenAI) ├─► ../content/images/<slug>.jpg
                                    │           blog_cover.py (markalı kapak) ─┘
                                    ▼
                              /api/icerik/blogs  (site; veritabanına yazar, deploy gerekmez)
publish-blogs.py: klasörü siteyle karşılaştırır, create-blog.py'yi yazı yazı çalıştırır
```

Yazılar ve kapaklar `../content/` altındadır, git'e girmez. Komutlar `frontend/` klasöründen çalışır; Windows'ta `py`, çıktı için `PYTHONIOENCODING=utf-8`.

## Anahtarlar

`frontend/.env.local` dosyasına yazılır (git'e girmez). Hiçbiri sohbete ya da komut satırına yazılmaz.

| Ayar                                            | Ne için                                              | Nereden                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `ICERIK_API_TOKEN_PROD`                         | Canlı siteye yazmak. **Bu olmadan hiçbir şey yayınlanmaz** | Vercel → proje → Settings → Environment Variables → `ICERIK_API_TOKEN` ile aynı değer        |
| `PEXELS_API_KEY`                                | Kapak fotoğrafı (en iyi sonuç veren kaynak)          | <https://www.pexels.com/api/> → ücretsiz hesap → "Your API Key". Saatte 200, ayda 20.000 istek    |
| `PIXABAY_API_KEY`                               | Kapak fotoğrafı                                      | <https://pixabay.com/api/docs/> → ücretsiz hesap; anahtar sayfanın içinde görünür                 |
| `OPENVERSE_CLIENT_ID`, `OPENVERSE_CLIENT_SECRET` | İsteğe bağlı: Openverse'te günde 10 aramadan fazlası | <https://api.openverse.org/v1/> → "Register and Authenticate" (API'ye tek bir kayıt isteği); e-postayla doğrulanır |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | İsteğe bağlı: uygun fotoğraf yoksa yapay zekâ kapağı | <https://dash.cloudflare.com> → hesap kimliği; My Profile → API Tokens → "Workers AI" şablonu. Günde 10.000 "neuron" ücretsiz, bir kapak yaklaşık 100 |
| `OPENAI_API_KEY`                                | İsteğe bağlı, ücretli: Cloudflare yoksa yapay zekâ kapağı | <https://platform.openai.com/api-keys>                                                       |

Unsplash bilerek yok: API kuralları görselin kendi adresinden gösterilmesini ister, biz siteye kopyasını yüklüyoruz. Wikimedia ve NASA anahtarsız çalışır.

## Günlük kullanım

```
py scripts/blog_seo.py ../content/blogs/yazi.md             # denetim
py scripts/blog_seo.py --kapi ../content/blogs/yazi.md      # yayın kapısı (bağlantıları da açar)
py scripts/create-blog.py ../content/blogs/yazi.md --dry-run
py scripts/create-blog.py ../content/blogs/yazi.md --adaylar   # kapak adayları tek görselde
py scripts/create-blog.py ../content/blogs/yazi.md --aday 3    # 3 numarayı seç (0: markalı kapak)
py scripts/publish-blogs.py                                 # durum; yazmaz
py scripts/publish-blogs.py --yeni --yayinla --sadece yazi  # tek yazıyı yayınla
py scripts/publish-blogs.py --gunluk                        # günde en çok bir yazı, kapıdan geçerse
```

Varsayılan hedef **canlı sitedir**; betik ilk satırda hedefi yazar. Yerelde denemek için `--api-url http://localhost:3000`.

## Betikler ve işlevleri

### `create-blog.py`: markdown → blog yazısı

Ön bilgi bloğunu okur, gövdeyi sitenin "blocks" biçimine çevirir, SEO alanlarını üretir, kapağı hazırlar, yazıyı oluşturur ya da günceller. Bütün bayraklar ve ön bilgi alanları dosyanın başındaki açıklamadadır.

| İşlev / sınıf                    | Ne yapar                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `parse_frontmatter(raw)`         | `---` arasındaki ön bilgiyi ayırır: `(meta, gövde)`. PyYAML gerektirmez                            |
| `slugify(text)`                  | Türkçe harfleri çevirerek adres parçası üretir                                                    |
| `markdown_to_blocks(...)`        | Başlık, paragraf, liste, alıntı, görsel → blok listesi (`BlockParser`)                            |
| `build_seo(...)`                 | Verilmeyen `metaTitle`, `metaDescription`, `keywords` alanlarını metinden üretir                  |
| `SiteClient(base_url, token)`    | İçerik API'si: `request`, `find_one`, `upload`, `find_file_by_url`                                |
| `connect_site(args)`             | Hedefi ve anahtarı seçer; yerelin anahtarını canlıya göndermez                                    |
| `resolve_cover(...)`             | Kapak sırası: verilen görsel → hazır dosya → `cover: marka` → fotoğraf araması → yapay zekâ → markalı kapak |
| `CoverUploader`                  | `from_stock`, `from_ai`, `from_brand`, `from_source`: kapağı bulur/üretir, kaydeder, yükler       |
| `generate_ai_image(prompt)`      | Cloudflare anahtarları varsa `generate_cloudflare_image` (ücretsiz kota), yoksa OpenAI            |
| `resolve_page(site, slug)`       | Yazının bölümü sitede var mı, türü "Bloglar" mı                                                   |
| `save_post(...)`                 | Oluşturur ya da `--update` ile günceller; `--draft` yayınlamaz                                    |
| `record_upload(...)`             | Yüklenen dosyanın özetini `../content/blogs/.yayin.json` dosyasına yazar                          |

`--kalite`: yayın kapısını çalıştırır; engel varsa siteye hiçbir şey yazmadan çıkış kodu 2 ile durur.

### `publish-blogs.py`: klasörü siteyle eşitler

| İşlev                         | Ne yapar                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `local_posts()`               | Klasördeki yazılar: `slug → {path, meta, body, hash}`                                        |
| `site_posts(site, api_url)`   | Sitedeki yazılar; anahtar yoksa yalnızca yayındakiler                                        |
| `run_create_blog(path, ...)`  | Bir yazı için `create-blog.py` çalıştırır                                                    |
| `add_cover(...)`              | Sitedeki yazıya kapak ekler; metne dokunmaz (`--kapaklar`)                                   |
| `published_today(remote)`     | Bugün (Türkiye saati) yayınlanan yazılar                                                     |
| `page_opens(url)`             | Yayınlanan sayfa 200 dönüyor mu                                                              |
| `daily(...)`                  | `--gunluk`: aşağıda                                                                          |
| `finish_daily(...)`           | Tek satırlık `SONUÇ: …`; aynı satırı `../content/blogs/.gunluk.log` dosyasına ekler          |

`--gunluk` kimse bakmadan çalışsın diye yazıldı:

1. Bugün bir yazı yayınlandıysa durur (günde en çok bir yazı).
2. Sitede olmayan yazıları en eski dosyadan başlayarak yayın kapısından geçirir; bölümü (`page`) sitede olmayan yazı da geçemez.
3. Geçen ilk yazıyı yayınlar, sayfasının açıldığını doğrular ve durur. Geçemeyen yazı siteye hiç yüklenmez.
4. Çıkış kodu: `0` yayınlandı ya da yapacak iş yok, `2` bekleyen yazı var ama hiçbiri geçmedi, `1` hata (anahtar yok, site yanıt vermedi).

### `blog_seo.py`: denetim ve yayın kapısı

| İşlev                                             | Ne yapar                                                                                |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `check(slug, title, seo, body, alt, folder)`      | Öneriler: başlık/açıklama uzunluğu, kelime sayısı, anahtar kelime, iç bağlantı, benzer yazı. Hiçbir şeyi durdurmaz |
| `blockers(slug, title, body, folder, site_url)`   | **Yayın kapısı.** Engeller: 600 kelimeden kısa, 3'ten az ara başlık, gövdede `#` başlık, 2'den az site içi bağlantı, unutulmuş yer tutucu (`TODO`, `[kaynak …]`), söylenmemesi gereken ifade, tarih var ama resmî kaynağa (`gov.tr`, `edu.tr`) bağlantı yok, aynı konuda yazı var, kırık bağlantı, `blog_dil.py` bulguları |
| `check_links(body, site_url)`                     | `(kırık, doğrulanamayan)`. Site içi bağlantı 200 dönmeli; dışta yalnızca 404/410 ve açılmayan alan adı kırık sayılır |
| `link_status(url, site_url)`                      | Tek bağlantının HTTP durumu                                                             |
| `similar_posts(slug, title, folder)`              | Başlığı büyük ölçüde örtüşen yazılar                                                    |
| `has_phrase(phrase, text)`, `plain(text)`         | Türkçe eklere dayanıklı kelime araması                                                  |

Kapının bakamadığı şey **doğruluktur**: bir tarihin doğru olup olmadığını değil, kaynağının gösterilip gösterilmediğini denetler.

### `blog_dil.py`: dil denetimi

Bütün yazılarda tekrar eden kalıpları sayar ("X değil, Y", "Sonuç" kapanışı, tekdüze cümle boyu, çok "-ebilir", uydurma deneyim, başka yazıyla aynı cümle) ve geçtikleri cümleyi gösterir. Parametresiz çalışınca bütün yazıların özetini verir. Sınırlar `PATTERNS` içindedir. Nasıl düzeltileceği `blog-yazari` becerisinin "İnsanlaştır" bölümündedir.

### `blog-sorulari.py`: yazı sonundaki sürpriz soru

`../content/blog-sorulari.json` dosyasındaki soruları denetler (kanıt cümlesi yazıda aynen geçiyor mu, doğru şık uzunluğuyla belli oluyor mu) ve `--yukle` ile siteye ekler. Dosya cevapları içerdiği için git dışındadır. Günlük yayın, yazısının sorusunu kendisi ekler.

### `blog_images.py`: ücretsiz fotoğraf arama

| İşlev                               | Ne yapar                                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| `find_photos(query, used, limit)`   | Bütün kaynaklarda arar, puanlar: `(adaylar, notlar)`. Sorgu: `"desk planner \| open notebook"` |
| `search_pexels/pixabay/openverse/wikimedia/nasa(query)` | Tek kaynak; hepsi `Photo` listesi döner                                    |
| `score(photo, query, bonus)`        | 0-100 uygunluk: sorgu eşleşmesi, yatay biçim, çözünürlük, kaynak. `MIN_SCORE` (50) altı kullanılmaz |
| `download(photo)`, `to_cover(raw)`  | İndirir, 1600x1000 JPEG'e kırpar, gömülü verileri siler                                        |
| `contact_sheet(photos, path)`       | Adayları numaralı tek görselde toplar                                                          |
| `record(...)`, `read_manifest(...)`, `used_photos(...)` | Kaynak ve atıf kaydı: `../content/images/kaynaklar.json`; aynı fotoğraf iki yazıda kullanılmaz |
| `Photo.attribution()`               | Görselin altına yazılacak atıf                                                                 |

Arama sonuçları bir hafta önbellekte tutulur (günlük hak boşa gitmesin). Dış servislere sitenin adı gönderilmez.

### `blog_cover.py`: markalı kapak

`render(title, eyebrow, subtitle, sections, minutes)` → 1600x1000 JPEG. Renkler, yazı tipi ve logo `marketing/brand-kit` klasöründen gelir. Fotoğraf da yapay zekâ da olmadığında yazı kapaksız kalmasın diye vardır.

## Kendi kendine günlük yayın

Claude masaüstü uygulamasında zamanlanmış görev `ketalearn-blog-gunluk` iki günde bir (ayın tek günleri, 29'una kadar) çalışır: `docs/pazarlama/8-blog-konu-plani.md` sırasındaki konuyu `blog-yazari` becerisiyle yazar, resmî kaynaktan doğrular, `py scripts/publish-blogs.py --gunluk` ile yayınlar. Uygulama açık ve bilgisayar uyanıkken çalışır. Elle aynı şey:

```
py scripts/publish-blogs.py --gunluk
```

Yazı veritabanına yazıldığı için Vercel'de deploy gerekmez; site yeni yazıyı kendisi gösterir. Vercel yalnızca mesajında `[deploy]` geçen bir commit `main` dalına gönderilince yeniden kurar.

## Başka projede kullanmak

| Dosya                 | Taşınabilirlik                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `blog_images.py`      | Olduğu gibi taşınır; siteye bağlı hiçbir şeyi yok. `find_photos`, `download`, `record` yeter             |
| `blog_seo.py`         | `SITE`, `SENSITIVE` (söylenmeyecek ifadeler) ve `OFFICIAL` (resmî kaynak alan adları) değiştirilir        |
| `blog_cover.py`       | `marketing/brand-kit` yolu, renkler ve yazı tipi değiştirilir                                             |
| `create-blog.py`      | Siteye bağlı kısım `SiteClient` (uç noktalar `/api/icerik/…`, Strapi biçimli sorgular) ve `markdown_to_blocks` çıktısıdır. Başka bir CMS için bu ikisi yeniden yazılır; kapak, SEO ve ön bilgi kısmı aynı kalır |
| `publish-blogs.py`    | `create-blog.py`'nin üstünde durur; `site_posts` ve yazının adresi (`/blog/<page>/<slug>`) değiştirilir |

Yapay zekâ kapağını tek başına kullanmak için `create-blog.py` içindeki `generate_cloudflare_image(prompt, account, token)` 20 satırdır ve yalnızca `urllib` kullanır.
