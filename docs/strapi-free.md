# Strapi'siz KetaLearn: tek Next.js uygulaması

Site artık Strapi'ye bağlı değil. İçerik, üyeler, denemeler ve yönetim paneli tek bir Next.js
uygulamasında; veri doğrudan Postgres'te (yerelde Docker, canlıda Supabase). Ayrı bir backend
sunucusu çalıştırmak gerekmiyor: Vercel'in ücretsiz planında tek proje olarak yayınlanabilir.

## Ne nereye taşındı

| Önce (Strapi)                                                                                                                                  | Şimdi                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Strapi admin paneli                                                                                                                            | `/admin` (tek ortak şifre: `ADMIN_PASSWORD`)                       |
| Strapi REST (`/api/courses?populate=…`)                                                                                                        | Sunucu bileşenleri veriyi `src/lib/content.ts` ile doğrudan okur   |
| Strapi REST (`/api/courses`, `/api/lessons`…, skill'lerin yazdığı yer)                                                                         | `/api/icerik/*` (aynı sorgu biçimi, `ICERIK_API_TOKEN` ile)        |
| Özel uçlar (`/api/learning/*`, `/api/denemeler/*`, `/api/raporlar/*`, `/api/tutor-reviews/*`, `/api/iletisim-mesajlari`, `/api/soru-yazari/*`) | Aynı adreslerle `src/app/api/*` altında                            |
| users-permissions (giriş, kayıt, `/api/users/me`, Google)                                                                                      | `src/app/api/auth/*`, `src/app/api/users/me`, `src/app/api/profil` |
| Medya kütüphanesi                                                                                                                              | `files` tablosu + Cloudinary (`/api/admin/upload`)                 |
| Strapi cron (veri saklama süresi)                                                                                                              | `/api/cron/temizlik` + `vercel.json`                               |
| `strapi.documents.use` (PDF önbelleği)                                                                                                         | Admin kaydı PDF'i siler; indirmede içerik özeti kontrol edilir     |

Uçlar Strapi ile aynı JSON'u döndürür (`{ data }`, hatalarda `{ error: { status, name, message } }`),
bu yüzden tarayıcı tarafı kod değişmeden çalışır. Mobil uygulamanın içerik uçları (`/api/courses?populate=…`
gibi herkese açık Strapi adresleri) ise taşınmadı; yerlerini `/api/mobile/*` aldı (bkz. [BACKEND.md](../BACKEND.md)).

## Veri modeli

- Şema: `src/server/db/schema.sql`. Her içerik türü bir tablo; Strapi bileşenleri (SEO, quiz
  soruları, deneme soruları, arama notları) ve zengin metin (blocks) JSONB sütunlarında.
- Taslak/yayın: tek satır, `published_at` boşsa taslak. Site yalnızca yayındakini gösterir.
- İlişkiler: çoğa-bir için yabancı anahtar sütunu (`course_id`), çoğa-çok için birleştirme tablosu
  (`courses_grades`).
- Model tanımı: `src/server/content/model.ts`. Veri katmanı (`repo.ts`), admin paneli ve aktarma
  aracı bu dosyaya göre çalışır. Yeni alan eklemek için: `schema.sql`'e sütun (bir `alter table`
  ile canlıya da), `model.ts`'e alan tanımı. Panel formu kendiliğinden günceller.
- Gizli alanlar (`private: true`: quiz doğru cevapları ve açıklamaları, deneme cevap anahtarı)
  siteye gönderilen verilerden otomatik çıkarılır.

## Yönetim paneli (`/admin`)

- `ADMIN_PASSWORD` ile girilir (en az 8 karakter). Rol yok: şifreyi bilen her şeyi düzenler.
  Şifre değişince açık oturumlar kapanır.
- Her içerik türü için liste, arama, oluşturma, düzenleme, silme ve "Yayında" anahtarı.
- Zengin metin Markdown olarak düzenlenir (gerekirse "JSON (gelişmiş)").
- Quiz soruları, deneme soruları ve SEO gibi bileşenler form içinde eklenip sıralanır.
- Kaydetmek siteyi hemen yeniler; quiz ve denemelerin PDF'i bir sonraki indirmede yeniden üretilir.
- Ana sayfada aranacak rapor talepleri ve yeni iletişim mesajları sayılır.

## Strapi'den veriyi aktarma

`scripts/strapi-export/export.ts` Strapi'nin Postgres'ini okur, dönüştürür ve yeni şemaya yazar.

```powershell
$env:SOURCE_DATABASE_URL = "postgres://…strapi veritabanı…"
$env:DATABASE_URL = "postgres://…yeni veritabanı…"
node scripts/strapi-export/export.ts --dry-run   # yalnızca sayar
node scripts/strapi-export/export.ts --reset     # şemayı kurar ve aktarır
```

- Taslak/yayın: yayındaki satır alınır, yoksa taslak. Satır id'leri korunur, böylece üyelerin
  oturumları (JWT) geçerli kalır.
- Üyeler şifre hash'leriyle aktarılır (bcrypt, aynı biçim): herkes eski şifresiyle girer.
- Bileşenler JSON'a, medya dosya JSON'una, ilişkiler documentId üzerinden yabancı anahtara çevrilir.
- Strapi'nin kendi tabloları (admin kullanıcıları, API token'ları, geçmiş) aktarılmaz.
- `--reset` hedefteki tabloları silip yeniden kurar; tekrar çalıştırmak güvenlidir.

`src/server/db/schema.sql` ve `src/server/content/model.ts`, Strapi şemalarından
`scripts/strapi-export/generate-model.py` ile bir kez üretildi; artık elle düzenleniyor.

## Yerelde çalıştırma

1. Postgres: `docker compose -f docker-compose.dev.yml up -d db` (port 55432; şemayı kendisi kurar) ya da herhangi bir Postgres.
2. Başka bir Postgres kullanıyorsanız şemayı kurun ya da aktarma aracını `--reset` ile çalıştırın:
   `psql "$DATABASE_URL" -f src/server/db/schema.sql`
3. `.env.local`: en az `DATABASE_URL`, `JWT_SECRET`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`,
   `NEXT_PUBLIC_FRONTEND_URL` (tamamı `.env.example`'da).
4. `pnpm dev` → site `http://localhost:3000`, panel `/admin`.

Cloudinary ayarı yoksa yerelde yüklenen dosyalar `public/uploads`'a yazılır (git'e girmez).

## Canlıya geçiş (Supabase + Vercel)

1. **Supabase:** yeni proje → SQL Editor'da `src/server/db/schema.sql`'i çalıştırın (ya da aktarma
   aracını `--reset` ile Supabase'e karşı çalıştırın). Bağlantı için "Transaction pooler"
   (port 6543) adresini kullanın.
2. **Veri:** Strapi'nin canlı veritabanına `SOURCE_DATABASE_URL`, Supabase'e `DATABASE_URL`
   vererek aktarma aracını çalıştırın. Bu sırada panelde içerik düzenlemeyin.
3. **Vercel:** repoyu bağlayın; `.env.example`'daki değişkenleri girin. Mutlaka:
   - `DATABASE_URL` (pooler adresi)
   - `JWT_SECRET` (Strapi'deki ile aynı)
   - `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`
   - `CLOUDINARY_*`, `SMTP_*`, `NOTIFY_EMAIL`, `GEMINI_API_KEY`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
   - `NEXT_PUBLIC_FRONTEND_URL=https://ketalearn.cloud`
4. **Google girişi:** Google Cloud Console → OAuth istemcisi → yetkili yönlendirme adreslerine
   `https://ketalearn.cloud/api/auth/google/callback` ekleyin (eski Strapi adresi kalabilir).
5. **Mobil uygulama:** API adresi `https://ketalearn.cloud`; içerik `/api/mobile/*` üzerinden okunur. Google girişi `/api/mobile-auth`
   üzerinden aynı şekilde çalışır.
6. **Skill'ler** (`.claude/skills`): hepsinde `KETA_API_URL` artık sitenin adresi (canlı: `https://ketalearn.cloud`).
   deneme-yazari `SORU_YAZARI_TOKEN`, playlist-aktar ve quiz-yazari `ICERIK_API_TOKEN` kullanır; ikisi de Vercel'de tanımlı olmalı.
7. Alan adını Vercel'e yönlendirip birkaç gün izledikten sonra Strapi sunucusunu kapatın.

## Strapi'den farklar

- E-posta doğrulama adımı yok: kayıt olan hemen girer (Strapi'de de kapalıydı).
- Soru yazarı API'si yayındaki bir denemeyi değiştirmez (409). Tek satır modelde taslak kopya
  olmadığından değişiklik sitede hemen görünürdü. Önce panelden yayından kaldırın.
- Rapor hazırlama ve e-postalar yanıt gönderildikten sonra `after()` ile çalışır (Vercel'de
  `waitUntil`); Strapi'deki `setImmediate`'in karşılığı.
