# Spec — KetaLearn web

What ketalearn.cloud does, for whom, and how each part behaves. This describes the system as
built (December 2026). Terms follow [GLOSSARY.md](GLOSSARY.md); visual rules are in
[DESIGN.md](DESIGN.md); decisions are recorded in [docs/adr/](docs/adr/). The paid group
programs were taken off the site on 8 December 2026; their history is in
[docs/programlar/](docs/programlar/).

## 1. Product

KetaLearn is an education platform for **5–12. sınıf** students in Turkey and their **veli**
(parents). It offers:

- **Free lessons** — video lessons grouped into courses, by grade and subject, with quizzes
  and progress tracking.
- **Free mock exams** (deneme sınavları) for LGS and lise, with an instant score (net) and a
  detailed PDF report unlocked with a phone number.
- **Private tutoring** (Özel ders): tutor profiles with reviews and WhatsApp/phone contact.
- **Content**: blog posts, videos and university admission scores (taban puanları) on CMS
  pages.

### Audiences

| Who                        | Needs                                                                      |
| -------------------------- | -------------------------------------------------------------------------- |
| Student (5–12)             | Find lessons for their grade, watch, take quizzes and exams, see progress  |
| Veli                       | See the child's exam report, enrol the child in a program, contact a tutor |
| Team (via the admin panel) | Publish content, manage programs and ön kayıts, follow up leads            |
| Crawlers and AI assistants | Fully rendered HTML, sitemap, RSS, `llms.txt`                              |

### Goals

1. Students reach a relevant free lesson or exam in as few steps as possible.
2. Exams turn into report requests (phone number with consent), and reports into program
   ön kayıts.
3. Pages are indexable and fast: content renders on the server, metadata is in `<head>`.

## 2. System overview

```
Browser ────────────────► Next.js 16 on Vercel ──► Postgres (Supabase)
                            │  server components read content straight from the database
Mobile app (../expo) ─────► │  /api: members, progress, exams, reviews, app content
Editors ──► /admin ───────► └─ images on Cloudinary
```

- **Frontend**: Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, shadcn/ui (Radix),
  `motion`, Zustand, sonner. Package manager pnpm. Lint/format with Biome.
- **Backend**: in the same app. It owns all data, auth (local + Google OAuth),
  report PDF generation and e-mails. See [BACKEND.md](BACKEND.md).
- **Per-user calls** send the signed-in user's JWT.
- **Hosting**: Vercel. GitHub Actions runs lint, typecheck and build (`.github/workflows/`).

### Environment

| Variable                                  | Scope           | Purpose                                     |
| ----------------------------------------- | --------------- | ------------------------------------------- |
| `DATABASE_URL`                            | server          | Postgres connection string                  |
| `NEXT_PUBLIC_FRONTEND_URL`                | build           | Canonical site URL                          |
| `JWT_SECRET`                              | server          | Signs members' sessions                     |
| `NEXT_PUBLIC_KETA_DEMO_LOGIN`             | build           | `"true"` shows the demo sign-in on `/giris` |
| `DEMO_LOGIN_EMAIL`, `DEMO_LOGIN_PASSWORD` | server, runtime | The demo account; never sent to the browser |

The rest are in `.env.example`.

## 3. Navigation

Main menu (`src/lib/navbar-page-links.ts`): **Dersler** `/dersler`, **Denemeler**
`/deneme-sinavlari`, **Özel Ders** `/ozel-ders`. The navbar
also has site search, the theme toggle and the account section (sign in / my courses /
sign out). Detail pages show a breadcrumb. The footer links the CMS pages and legal pages.

## 4. Routes

| Route                                      | Rendering                 | What it does                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                        | cached                    | Home: CMS slider, "continue where you left off", this term's exams, courses by subject, parents' section                                                                                                |
| `/dersler`                                 | cached; filtered views dynamic | Course catalog, filter by grade and subject; also the target of site search A subject filter or a search (`?ders=`, `?q=`) is rewritten to `/dersler/filtre`, which reads the query; the address stays `/dersler?…` |
| `/dersler/[slug]`, `/dersler/[slug]/[ders]` | cached | Course player: lesson list, YouTube lesson, quizzes, progress, "mini deneme" link when an exam covers the lesson's topic. The course's own address opens its first lesson; each lesson has its own (`/dersler/<course>/<lesson>`), and the player is the layout they share. `?ders_ismi=<lesson>` (the address until December 2026) redirects there; a lesson that is not in the course redirects to the course. Unknown course → 404 |
| `/dersler/[sinif]-sinif`, `…/[ders]` | cached | The catalog for one grade (`/dersler/9-sinif`) and for a grade and subject (`/dersler/9-sinif/matematik`). `/dersler?sinif=9` redirects here; a search stays a query. A grade and subject with one course points its canonical at that course |
| `/konular/[slug]`                          | cached                    | Subject page: courses and quizzes of one subject. `/konular` itself redirects to `/dersler`                                                                                                                          |
| `/derslerim`                               | static shell, client data | Signed-in user's week, points and invitation link; started courses with progress; sign-in prompt otherwise                                                                                              |
| `/ayarlar`                                 | static shell, client data | Signed-in member's settings: username, e-mail (verified and changed by an e-mailed code), grade and goal, password, theme, cookies, their data, sign-out, deleting the account; else a sign-in prompt   |
| `/deneme-sinavlari`                        | cached                    | Exam list, filters by exam type (LGS, TYT, …) and grade; saved reports and the member's results                                                                                                         |
| `/deneme-sinavlari/[slug]`                 | cached                    | The exam runner (see §5.2)                                                                                                                                                                              |
| `/rapor/[key]`                             | dynamic route handler     | Streams the PDF report; small HTML page while it is being prepared or for an unknown key. `noindex`; `?onizleme=1` is not counted as an open                                                            |
| `/rapor/[key]/veli`                        | dynamic                   | Leave a parent's number for a call about the report                                                                                                                                                     |
| `/programlar`, `/programlar/*`             | redirect (308)            | Group programs were removed; old links go to `/ozel-ders` (`next.config.ts`)                                                                                                                            |
| `/ozel-ders`                               | cached                    | Tutor list                                                                                                                                                                        |
| `/ozel-ders/[slug]`                        | cached                    | Tutor profile, contact buttons; reviews are off until tied to paid lessons                                                                                                                           |
| `/blog`                                | cached                    | Index of CMS pages, the newest posts, and every post five at a time                                                                                                                                     |
| `/blog/[slug]`                         | cached                    | A CMS page: blogs, videos and admission-score tables attached to it                                                                                                                                     |
| `/blog/[slug]/[subSlug]`               | cached                    | A blog post, video or admission-score table under its page. Also served as Markdown at `<address>.md`                                                                                                   |
| `/giris`                                   | dynamic (client form)     | Sign in: e-mail or username + password (`/api/auth/local`), Google (account texts asked first, once per browser), optional demo account                                                                 |
| `/kayit-ol`                                | static, client form       | Sign up (e-mail register or Google, after the account texts); grade and goal are kept through Google                                                                                                    |
| `/sifremi-unuttum`                         | dynamic (client form)     | Forgotten password: a code e-mailed to the account's address sets a new one and signs the member in                                                                                                     |
| `/davet/[kod]`                             | static shell, dynamic     | Where an invitation link lands: keeps the code in the browser until sign-up; `noindex`, and does not say who sent it                                                                                    |
| `/auth/callback`                           | static, client            | Google OAuth return: stores the JWT, sends the user on                                                                                                                                                  |
| `/hosgeldin`                               | static, client            | Welcome step for accounts without a grade: grade, then goal                                                                                                                                             |
| `/iletisim`                                | cached                    | Contact info from the panel and the contact form (see §5.7)                                                                                                                                             |
| `/sikca-sorulan-sorular`                   | static                    | FAQ accordion with `FAQPage` data (questions are in `src/lib/sss.ts`)                                                                                                                                   |
| `/gizlilik-politikasi`, `/hizmet-sartlari` | cached                    | Legal texts from the panel's single types                                                                                                                                                               |
| `/api/mobile-auth`                         | dynamic route             | 302 to the Google sign-in start with `mobile=true` and the app's `redirect`, for the Expo app                                                                                                           |
| `/sitemap.xml`, `/robots.txt`              | cached; static            | Courses, subjects, tutors, exams, programs, CMS pages                                                                                                                                                   |
| `/feed.xml`                                | cached                    | RSS 2.0 of the newest blog posts                                                                                                                                                                        |
| `/llms.txt`, `/llms-full.txt`              | cached                    | Site map and full blog text for AI assistants                                                                                                                                                           |

Modes are from `pnpm build` (January 2027). "cached" pages show content from the database: each is
built once and kept until a save changes what it shows, or for 30 days (7 where exams are listed).
If the database fails while one is being built again, the last good copy stays. "static" pages read
no content of their own, and "dynamic" pages render per request. `/giris` calls `await connection()`
in its layout. Before changing caching, read the comments in `src/lib/content-cache.ts` and
`src/server/content/refresh.ts`.

## 5. Features

### 5.1 Lessons and courses

- A **course** belongs to a subject and one or more grades and contains ordered **lessons**
  (YouTube video, description, optional quiz).
- Site search (`site-search.tsx`) is a plain GET form to `/dersler`, so it works without
  JavaScript. Lesson search matches title or slug, so "ucgen" finds "Üçgen", and shows the
  same topic in each grade it is taught.
- **Progress** (signed-in only): starting a course registers it; marking a lesson complete
  updates the percentage. Shown on course cards, `/derslerim` and the home "continue"
  section.
- **Quizzes**: multiple-choice questions, optional figures; submitted to the API with the JWT.

- **Points** (signed-in only, seen only by the member; values and rules in `src/lib/puan.ts`,
  table `puanlar`): the first attempt at a quiz pays per right answer and a later perfect one a
  little, once; finishing an exam pays once, whatever the net, if 80% is answered; the
  question that appears at the end of a blog post pays once, for two posts a day. An invited
  friend's first quiz or exam pays both sides, for five friends a month. **Watching a video
  never pays**: YouTube forbids rewarding views. No rankings, no prizes.
- **Week**: three days with a quiz or an exam complete it, and full weeks in a row make the
  streak. Missing a day never breaks it.

### 5.2 Mock exams (deneme sınavları)

1. No account needed. The exam page shows a timer and question navigator; answers survive a
   refresh; the exam submits itself when time is up.
2. When the exam ends, everything opens at once, with nothing to fill in: the **net**, success
   per topic, each question with its answer and solution, and the PDF report. A signed-in
   member's result is also saved to their account (an expired token must never lose the exam:
   the submit is retried without it).
3. The report link `/rapor/<key>` is shareable on WhatsApp and saved in the browser
   (`saved-reports.ts`, localStorage only, entries dropped after a year). An AI service writes
   the report's comments from the answers and results, never a name or number; how many it
   writes a day is limited (BACKEND.md, "Reports").
4. A number is asked only from a family that wants a call about the report: one field, the
   parent's number, with its purpose beside it, the privacy-notice box, a separate unticked
   marketing box, and "Sonra" to skip. The same form is at `/rapor/<key>/veli`, linked from the PDF.
5. A sample report (`public/ornek-deneme-raporu.pdf`) is shown on the start screen; regenerate
   it when the PDF template changes.

### 5.3 Programs and ön kayıt (removed)

Paid group programs (tek ders, paket, kamp) and their ön kayıt form were taken off the site on
8 December 2026 because of the Millî Eğitim permit question (see
[docs/programlar/2-hukuki-yapilacaklar.md](docs/programlar/2-hukuki-yapilacaklar.md), bölüm 2).
`/programlar` redirects to `/ozel-ders`. The earlier design is kept in
[docs/programlar/](docs/programlar/README.md) and in git history.

### 5.4 Private tutoring

Tutor profiles from the panel with rating summary (count, average, satisfaction). Signed-in users
can create, edit or delete their own review. Contact buttons open WhatsApp with a pre-filled
message or call; phone numbers are normalised (`lib/contact.ts`).

### 5.5 Accounts

- Member accounts: e-mail/password and Google OAuth.
- The JWT and user are stored client-side by the Zustand auth store (`auth-storage`).
- Profile fields: **sınıf** (5–12) and **hedef** (`okul`, `lgs`, `yks`); the goal is suggested
  from the grade (8 → LGS, 11–12 → YKS, else okul). `ProfileSync` saves a pending profile after
  Google sign-up and nudges grade-less accounts to `/hosgeldin`.
- An account (üyelik) is never required for lessons, exams or ön kayıt; it adds saved progress
  and results.

### 5.6 Content (CMS pages)

**Pages** are grouped in categories and carry blogs, videos and admission scores
(universities, departments, taban puanları). Blog posts have a table of contents, share
buttons, rich text rendered from blocks, and a Markdown alternate.

### 5.7 Contact form

`/iletisim` posts to `POST /api/iletisim-mesajlari` (no account needed; a member's JWT
links the message to their account). Fields: category, name, e-mail, optional phone, subject,
message (10–5000 characters) and the KVKK notice checkbox; a hidden honeypot field drops bots.
The site stores the message as **İletişim Mesajı** (panel only, status Yeni → Yanıtlandı /
Kapatıldı), tells `NOTIFY_EMAIL` that one came (a panel link, no personal data), and records a failed e-mail on the
message. At most 5 messages per e-mail address per day; messages are deleted with the other
form data after the retention period.

## 6. Analytics and consent

- Google Tag Manager (`GTM-MZMPBMCF`) and GA4 (ID from the site settings), loaded only after the
  visitor allows analytics cookies. Consent Mode default: analytics granted, all ad signals
  denied.
- Vercel Web Analytics and Speed Insights (both cookieless), behind the same analytics choice.
  They never see `/rapor`, `/auth` or `/admin` addresses, nor query parameters other than `utm_*`.
  Dashboard: Vercel > Analytics and Speed Insights.
- Cookie notice (`CookieConsent`), a small card in the bottom left corner: Reddet / Tercihler / Kabul et with equal weight; the
  preferences list every key the site stores. The choice is kept in localStorage
  (`keta-cerez-tercihi`, text version `CEREZ_METNI_SURUMU`) and asked again after 12 months or a
  new version. The footer's "Çerez tercihleri" reopens it; withdrawing deletes the `_ga*` cookies
  and reloads the page.
- Account texts: e-mail sign-up and Google sign-in first need "Hizmet Şartları'nı okudum ve kabul
  ediyorum" and "aydınlatma metnini okudum ve anladım" (`HESAP_METNI_SURUMU`, kept in
  `keta-hesap-onayi`). The login page does not ask a browser that already agreed. The version
  goes to the API (`onaySurumu` on register, `onay` on `/api/auth/google`), which stores it on the
  user with its own timestamp (`onayTarihi`). The mobile app asks the same boxes with the same
  version.
- Mobile app: Firebase Analytics into the same GA4 property, same event names (plus
  `screen_view` and `platform: app`), only after the student allows it in an in-app prompt; see
  the app's README. Off until the Firebase config files are added.
- Exam funnel events, each with exam name and traffic source: `deneme_sayfasi_goruntuleme`,
  `deneme_baslat`, `deneme_bitir`, `rapor_talebi`,
  `rapor_ac_tiklama`, `rapor_paylas`. Source = first landing's `utm_source`, else referrer,
  else `dogrudan`. PDF links carry `utm_source=rapor&utm_medium=pdf`.
- Lead events (`generate_lead`) for tutor contact, program WhatsApp, ön kayıt and the contact form.
- 404s are tracked to GA.

## 7. SEO

- Metadata per route (Turkish titles `… | KetaLearn`, descriptions ≤160 chars, Open Graph).
- `htmlLimitedBots` in `next.config.ts` lists search, social and AI crawlers so they get
  metadata in `<head>`.
- JSON-LD: site graph in the root layout; `/ozel-ders`, CMS pages and blog collections.
- Sitemap, RSS, `llms.txt`; canonicals never point at routes that don't exist.

## 8. Non-functional requirements

| Area           | Requirement                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language       | Turkish UI, `lang="tr"`, fonts with `latin-ext`                                                                                                                                       |
| Accessibility  | WCAG AA contrast, keyboard reachable, visible focus, skip link, reduced motion                                                                                                        |
| Security       | HSTS, `nosniff`, `frame-ancestors 'self'`, restrictive Permissions-Policy; secrets server-only; every slug in a query filter is `encodeURIComponent`-ed                               |
| Privacy (KVKK) | Explicit consent on every phone form, separate marketing-call consent, consent version stored; reports, unconfirmed ön kayıts and contact messages deleted after a year (nightly job) |
| Resilience     | Backend down → empty lists and friendly errors, not crashes; `error.tsx`, `global-error.tsx`, `not-found.tsx`; errors are e-mailed to the team without personal data                  |
| Performance    | Server-rendered content, optimised images, no WebGL; motion uses transform/opacity                                                                                                    |
| Quality gate   | `pnpm lint:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` must pass before deploy                                                                                                             |

## 9. Known gaps

- Automated tests cover only scoring, the report without a phone number, and error masking.
- The single types `setting`, `contact-page`, `privacy-policy`, `term-and-condition` must be
  published or their pages fall back to defaults/empty.

## 10. Out of scope (for now)

Paid group programs, online payment, live lessons, parent dashboard, automatic SMS/e-mail
campaigns.
