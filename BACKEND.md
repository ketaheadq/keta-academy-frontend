# Backend

This Next.js app is the whole backend: the site's content, members, mock exams, the admin panel
and the mobile app's API.

|             | Where                                                                                |
| ----------- | ------------------------------------------------------------------------------------ |
| Code        | `src/app/api/**` (endpoints), `src/server/**` (logic), `src/lib/content.ts` (reads)  |
| Database    | Postgres: Supabase in production, Docker locally. Schema: `src/server/db/schema.sql` |
| Files       | Cloudinary; without its settings (local only) `public/uploads`                       |
| Admin panel | `/admin`                                                                             |
| Production  | Vercel, <https://ketalearn.cloud>. The API is the same address plus `/api`           |

## Run it locally

Needs Node 22+, pnpm and Docker.

```powershell
pnpm install
docker compose -f docker-compose.dev.yml up -d db   # Postgres on localhost:55432, schema included
```

Create `.env.local` (every setting is explained in `.env.example`; these are the minimum):

```env
DATABASE_URL=postgres://keta:keta@localhost:55432/keta
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
JWT_SECRET=any-long-random-text
ADMIN_PASSWORD=at-least-8-characters
ADMIN_SESSION_SECRET=any-random-text-of-at-least-32-characters
ICERIK_API_TOKEN=any-random-text-of-at-least-32-characters
```

```powershell
pnpm dev        # site http://localhost:3000, panel http://localhost:3000/admin
```

The database starts empty: add content in the panel or with the [scripts](#scripts). To start over:
`docker compose -f docker-compose.dev.yml down -v`.

Put the production database's address in `DATABASE_URL` only when you mean to: local edits would be live.

## Admin panel

`/admin`, one shared password (`ADMIN_PASSWORD`), no roles. Every content type can be listed,
searched, created, edited, deleted and switched between draft and "Yayında". A document has a
single copy: editing a published one changes the site immediately, and drafting it takes it off the site.

### When a change shows on the site

Vercel keeps each page as it was built for up to 30 days (7 where exams are listed). A save in the
panel or through the content API refreshes the pages that show what changed, at once;
`src/server/content/refresh.ts` has the rule for each type. An edit made in Supabase itself refreshes
nothing: save **Site ayarları** in the panel afterwards, which refreshes every page.

## API

Answers are `{ "data": … }`; errors are `{ "data": null, "error": { status, name, message } }`.

### Signing in

| Endpoint                               | What it does                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| `POST /api/auth/local`                 | `{ identifier, password }` → `{ jwt, user }`                                           |
| `POST /api/auth/local/register`        | `{ username, email, password, … }` → `{ jwt, user }`; the address is verified later    |
| `GET /api/auth/google`                 | Starts Google sign-in. The app adds `mobile=true&redirect=ketaakademi://…`             |
| `GET /api/auth/google/callback`        | Google returns here; the site continues to `/auth/callback`, the app to its `redirect` |
| `POST /api/auth/change-password`       | `{ currentPassword, password, passwordConfirmation }` → `{ jwt, user }`                |
| `POST`, `PUT /api/auth/sifre-sifirla`  | `{ email }` e-mails a code; `{ email, kod, password }` → `{ jwt, user }`               |
| `GET /api/users/me`, `PUT /api/profil` | The signed-in member; their grade and goal                                             |
| `GET /api/hesap`, `PUT /api/hesap`     | The account as `/ayarlar` shows it; `{ username }` or `{ email, password }` (a code)   |
| `POST`, `PUT /api/hesap/eposta-kodu`   | E-mails a code to the account's address; `{ kod }` verifies it or moves the account    |
| `DELETE /api/hesap`                    | `{ password }`, or `{ onay: "<e-mail>" }` for a Google account: deletes the account    |
| `GET /api/hesap/veri`                  | Everything stored about the member, as a JSON file                                     |

Send the token as `Authorization: Bearer <jwt>`. It lasts 30 days and is signed with `JWT_SECRET`
(changing that signs everyone out). Google's console must list
`https://ketalearn.cloud/api/auth/google/callback` as a redirect address.

An address is verified by a six-digit code e-mailed to it (`server/eposta-kodu.ts`: 15 minutes,
five tries, limits per member, per IP address and per day), or by signing in with Google. A first
Google sign-in to a password account whose address was never verified removes the password and
closes its open sessions: someone else may have opened it on that address. These are the only
e-mails members get; they go through their own SMTP account (`UYE_SMTP_*`, `UYE_MAIL_FROM`),
and while developing without those settings the code is printed in the server's console.

A forgotten password is replaced the same way (`/sifremi-unuttum`): a code of its own kind goes to
the account's address, and the right code sets the new password, counts the address as verified
and closes the sessions opened before. Asking for a code answers the same whether or not the
address has an account. Run `migrations/2026-12-30-sifre-sifirlama.sql` before deploying.

### Members (token needed)

| Endpoint                                                 | What it does                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `GET /api/learning/courses`                              | Courses the member started                                             |
| `POST /api/learning/courses/:documentId/start`           | Starts a course                                                        |
| `GET /api/learning/course-progress/:documentId`          | Completed lessons, status, last quiz score                             |
| `GET /api/learning/lesson-progress`, `PUT …/:documentId` | Finished lessons; `{ isCompleted }`                                    |
| `POST /api/learning/quizzes/:documentId/attempts`        | `{ answers, submissionId }` → the scored result, with `puan`           |
| `GET /api/puan`                                          | Points, this week, streak and invitation code                          |
| `GET, POST /api/blog-sorusu/:documentId`                 | A post's surprise question; `{ secenek }` answers it, once             |
| `GET` / `PUT` / `DELETE /api/tutor-reviews/:id[/mine]`   | Reviews are closed: GET is empty, PUT answers 409; members can delete their own |
| `GET /api/denemeler/benim`                               | The member's exam results                                              |

### Public

| Endpoint                                           | What it does                                |
| -------------------------------------------------- | ------------------------------------------- |
| `GET /api/mobile/…`                                | Content for the mobile app, below           |
| `GET /api/denemeler`, `GET /api/denemeler/:slug`   | Mock exams, without the answer key          |
| `GET /api/denemeler/:slug/pdf`                     | Printable exam, its answer key on the last page |
| `POST /api/denemeler/:slug/sonuc`                  | Scores an exam and prepares its report      |
| `POST /api/denemeler/:slug/hata-bildirimi`         | Anonymous report of a faulty question       |
| `POST /api/denemeler/rapor-talebi`                 | The app's form: name, phone and consent     |
| `GET /api/raporlar/:key[/pdf]`, `POST …/:key/veli` | The report by its own or its result's key; a parent's number for a call |
| `GET /api/tutor-reviews/summary`                   | Every tutor's rating (empty while reviews are closed) |
| `POST /api/iletisim-mesajlari`                     | The contact form                            |
| `POST /api/hata`                                   | A page crashed in the browser: e-mails the team, stores nothing |

**Errors.** On the live site every server error and browser crash is e-mailed to `NOTIFY_EMAIL`
(`src/server/error-report.ts`): the route, the error's name and a masked message, never what a
visitor typed. The same error comes at most once an hour, and at most 10 server and 5 browser
errors an hour per server instance.

**Reports.** Each finished exam gets its report right after the answer is sent, in `sinav_raporlari`
(`prepareReport` in `src/server/deneme/service.ts`); it opens at `/rapor/<sonuc_anahtari>` without a
form. The AI comment is written only for 5 answers or more, at most 5 times a day for one browser
visit and `YORUM_GUNLUK_SINIRI` times a day for the whole site (default 300). Past a limit, or when
the AI fails, the report opens without comments; a report not ready after two minutes does too.

**Trial runs.** An exam solved in a browser signed in to `/admin`, or opened with
`?utm_source=test`, is stored with the source `test`. The conversion funnel and the comparison
in the report leave it out.

#### Mobile content: `GET /api/mobile/<path>`

The app has no server of its own, so what web pages read in server components is offered here as
JSON. Read-only, published documents only, no private fields (quiz answers, explanations).
Code: `src/server/mobile-api.ts`; add a line to `ROUTES` there for anything new the app needs.

| Path                                                     | Returns                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| `courses` (`?limit=3`, `?subject=<slug>`, `?ids=a,b`)    | Course cards                                                |
| `courses/:slug`, `courses/:slug/lessons`                 | A course; its lessons in order with their quizzes           |
| `courses/:slug/lessons/:lesson/channel`                  | Name and address of the YouTube channel of a lesson's video |
| `lesson-search?q=`                                       | Lessons of every course whose title matches, at most 60     |
| `yazili/:sinif/:ders/:yazili/topics`                     | A yazılı's topics: question count and lessons to watch      |
| `subjects`, `page-categories`                            | Lists                                                       |
| `pages/:slug` + `/admission-scores`, `/videos`, `/blogs` | A page; what it lists                                       |
| `admission-scores/:slug[/table]`, `videos/:slug`         | One document; the score table as CSV                        |
| `blogs`, `blogs/:slug`                                   | Posts (lists carry only the first paragraphs); a whole post |
| `tutors`, `tutors/:slug`                                 | Tutors                                                      |
| `slides`, `contact-page`, `privacy-policy`, `terms`      | Site content                                                |

Vercel caches these answers for a minute, so an edit in the panel reaches the app after that.
The app's endpoints also send CORS headers (`next.config.ts`), for its web build.

### Scripts and Claude skills (secret needed)

| Endpoint             | Secret                                     | Used by                                            |
| -------------------- | ------------------------------------------ | -------------------------------------------------- |
| `/api/icerik/…`      | `Authorization: Bearer <ICERIK_API_TOKEN>` | The scripts below, `playlist-aktar`, `quiz-yazari`, `blog-yazari` |
| `/api/soru-yazari/…` | `x-soru-yazari-token: <SORU_YAZARI_TOKEN>` | `deneme-yazari`                                    |

`/api/icerik/<collection>` takes the REST query syntax the scripts use (filters, populate,
sort, pagination, `status=draft`), for GET, POST, PUT and DELETE. Collections and syntax are at the top
of `src/server/content-api.ts`. Both secrets have at least 32 characters; without one, that API is off.
They can read drafts and write anything, so never put one in the app, the site's client code or a chat.

```powershell
$h = @{ Authorization = "Bearer $env:ICERIK_API_TOKEN" }
Invoke-RestMethod "http://localhost:3000/api/icerik/courses?status=draft&sort=title" -Headers $h
```

## Scripts

Run from this folder. The Python ones read `.env.local` and `.env`, here or in the
parent folder; `import-lessons.ts` needs its settings in the shell.

| Setting                                       | Used for                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------- |
| `KETA_API_URL` + `ICERIK_API_TOKEN`           | Local site (`http://localhost:3000`)                                             |
| `KETA_API_URL_PROD` + `ICERIK_API_TOKEN_PROD` | Live site. The address may be left out; the token is Vercel's `ICERIK_API_TOKEN` |
| `PEXELS_API_KEY`, `PIXABAY_API_KEY`           | Blog covers (free keys). Without them most posts get the drawn, branded cover    |
| `OPENVERSE_CLIENT_ID` + `…_SECRET`            | Optional: more than Openverse's 10 anonymous searches a day                      |
| `CLOUDFLARE_ACCOUNT_ID` + `…_API_TOKEN`       | Optional: AI cover (Workers AI free quota) when no photo fits and the post has `aiImage` |

| Script                                                  | What it does                                                                                                     | Target                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `py scripts/create-blog.py post.md`                     | Markdown → blog post, with cover image and SEO (`scripts/blog-template.md` is an example)                        | **Live** unless `KETA_API_URL` or `--api-url` says otherwise |
| `py scripts/publish-blogs.py`                           | Compares `../content/blogs` with the site; `--yeni` (drafts; `--yayinla` publishes), `--degisen`, `--kapaklar`   | **Live**, as above; without a flag it writes nothing         |
| `py scripts/publish-blogs.py --gunluk`                  | Unattended: publishes at most one new post a day, only if it passes the publish gate                             | **Live**, as above                                           |
| `py scripts/blog_seo.py`                                | SEO check of the posts in `../content/blogs`, or of the files given; `--kapi` runs the publish gate too          | None                                                         |
| `py scripts/import-playlist.py --course … --playlist …` | YouTube playlist (or `--csv`) → lessons; also `--list-courses`, `--check-course`, `--konular`                    | Local; live with `--canli --yes`                             |
| `py scripts/aktar-canli.py`                             | Every `<course-slug>.csv` in `../content/ders-listeleri` → live lessons ([notes](scripts/README-aktar-canli.md)) | **Live**                                                     |
| `node scripts/import-lessons.ts --course … --csv …`     | A simple CSV → lessons                                                                                           | `KETA_API_URL`                                               |

The blog scripts, their functions, where the keys come from and the daily automation are described in
[scripts/README-blog.md](scripts/README-blog.md).

Every one of them has a trial run: `--dry-run` (for `aktar-canli.py`, `--sadece-kontrol`). Use it first.
The Python scripts need Python 3.10+; the playlist ones also `pip install yt-dlp`.

```powershell
py scripts/create-blog.py ..\content\blogs\yazim.md --dry-run
py scripts/create-blog.py ..\content\blogs\yazim.md --adaylar    # numbered cover candidates; --aday 3 picks one
py scripts/create-blog.py ..\content\blogs\yazim.md --draft
py scripts/create-blog.py ..\content\blogs\yazim.md --update     # publishes it
```

## Tests

`pnpm test` runs them. The ones that need a database are skipped unless `TEST_DATABASE_URL` names one
on this computer, with the current `schema.sql`; they remove their own rows.

```powershell
$env:TEST_DATABASE_URL = "postgres://keta:keta@localhost:55432/keta"; pnpm test
```

## Changing the content model

1. Add the column to `src/server/db/schema.sql`, and the `alter table` for existing databases to a
   dated file in `src/server/db/migrations/`. Run that file on Supabase **before** deploying.
   A new table also needs `alter table <name> enable row level security;` in that file: it keeps
   Supabase's web API out, and the site needs no policies.
2. Add the field to `src/server/content/model.ts`. The panel's form and the content API follow it.
   Mark it `private: true` if it must never reach the site or the app.

## Deploying

A push to `main` deploys on Vercel only when a commit since the last deployment has `[deploy]` in its
message (`ignoreCommand` in `vercel.json`); any other push is skipped. Every deployment empties the page
cache, and filling it again is metered ("ISR Writes"), so let finished work wait and go out together:

```powershell
git commit --allow-empty -m "[deploy] Put the latest work live"
git push
```

To deploy a skipped commit as it is: Vercel → Deployments → Redeploy, with "Use project's Ignore Build
Step" unticked.

The build prerenders pages from the database, so it needs `DATABASE_URL`
(GitHub's `verify` check builds against an empty one of its own). Settings (`.env.example`) live in Vercel → Project → Settings →
Environment Variables; a changed one needs a new deployment. `NEXT_PUBLIC_*` values are public.
A nightly job (`vercel.json` → `/api/cron/temizlik`, needs `CRON_SECRET`) deletes old personal data.

The mobile app is released apart from the site: an installed app keeps calling the endpoints it was
built with. Add to them freely, but don't rename or remove what a released app uses.

## When something is wrong

| What you see                                              | Likely cause                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| A push does not show on the site                          | No commit in it has `[deploy]` in its message (see "Deploying")                      |
| Error mail: "module factory is not available"             | A page opened before the last deploy; it now reloads itself once (lib/stale-build.ts) |
| An edit made in Supabase does not show on the site        | Pages refresh on a save in the panel: save "Site ayarları" there                     |
| `DATABASE_URL is not set`                                 | No `.env.local`, or the variable is missing in Vercel                                |
| App lists say "yüklenemedi", `/api/mobile/courses` is 404 | The site's deployed version is older than `/api/mobile`                              |
| `403 İçerik API'si kapalı`                                | `ICERIK_API_TOKEN` is missing or shorter than 32 characters on the server            |
| `401 Missing or invalid credentials`                      | Wrong token; for a member, an expired sign-in or a changed `JWT_SECRET`              |
| Google shows `redirect_uri_mismatch`                      | The callback address isn't listed in Google Cloud, or `GOOGLE_REDIRECT_URI` is wrong |
| "Panel kapalı" at `/admin`                                | `ADMIN_PASSWORD` is missing or shorter than 8 characters                             |
