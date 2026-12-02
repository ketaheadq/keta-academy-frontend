# Spec — KetaLearn web

What ketalearn.cloud does, for whom, and how each part behaves. This describes the system as
built (December 2026). Terms follow [GLOSSARY.md](GLOSSARY.md); visual rules are in
[DESIGN.md](DESIGN.md); decisions are recorded in [docs/adr/](docs/adr/); the paid programs
have their own folder, [docs/programlar/](docs/programlar/).

## 1. Product

KetaLearn is an education platform for **5–12. sınıf** students in Turkey and their **veli**
(parents). It offers:

- **Free lessons** — video lessons grouped into courses, by grade and subject, with quizzes
  and progress tracking.
- **Free mock exams** (deneme sınavları) for LGS and lise, with an instant score (net) and a
  detailed PDF report unlocked with a phone number.
- **Paid group programs** (Programlar): tek ders, paket and kamp, sold through an ön kayıt
  that the team follows up by phone.
- **Private tutoring** (Özel ders): tutor profiles with reviews and WhatsApp/phone contact.
- **Content**: blog posts, videos and university admission scores (taban puanları) on CMS
  pages.

### Audiences

| Who                        | Needs                                                                      |
| -------------------------- | -------------------------------------------------------------------------- |
| Student (5–12)             | Find lessons for their grade, watch, take quizzes and exams, see progress  |
| Veli                       | See the child's exam report, enrol the child in a program, contact a tutor |
| Team (via Strapi panel)    | Publish content, manage programs and ön kayıts, follow up leads            |
| Crawlers and AI assistants | Fully rendered HTML, sitemap, RSS, `llms.txt`                              |

### Goals

1. Students reach a relevant free lesson or exam in as few steps as possible.
2. Exams turn into report requests (phone number with consent), and reports into program
   ön kayıts.
3. Pages are indexable and fast: content renders on the server, metadata is in `<head>`.

## 2. System overview

```
Browser ──► Next.js 16 (App Router, standalone, Docker) ──► Strapi 5 (admin.ketalearn.cloud)
              │  server components read public content anonymously
              │  client components call Strapi with the user's JWT
              └─ /uploads/* rewritten to Strapi; images from Cloudinary
Mobile app (../expo) ──► same Strapi API
```

- **Frontend**: Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, shadcn/ui (Radix),
  `motion`, Zustand, sonner. Package manager pnpm. Lint/format with Biome.
- **Backend**: Strapi, a separate repository. It owns all data, auth (local + Google OAuth),
  report PDF generation, ön kayıt rules and e-mails.
- **No server-side API token.** Public content is read anonymously; per-user calls forward the
  signed-in user's JWT.
- **Hosting**: Docker on a server, deployed over SSH by GitHub Actions after lint, typecheck
  and build pass (`.github/workflows/`).

### Environment

| Variable                                  | Scope           | Purpose                                                                  |
| ----------------------------------------- | --------------- | ------------------------------------------------------------------------ |
| `NEXT_PUBLIC_STRAPI_URL`                  | build           | Strapi base URL                                                          |
| `NEXT_PUBLIC_FRONTEND_URL`                | build           | Canonical site URL                                                       |
| `STRAPI_INTERNAL_URL`                     | server          | Strapi address inside Docker for rewrites (falls back to the public URL) |
| `NEXT_PUBLIC_KETA_DEMO_LOGIN`             | build           | `"true"` shows the demo sign-in on `/giris`                              |
| `DEMO_LOGIN_EMAIL`, `DEMO_LOGIN_PASSWORD` | server, runtime | The demo account; never sent to the browser                              |

## 3. Navigation

Main menu (`src/lib/navbar-page-links.ts`): **Dersler** `/kurslar`, **Denemeler**
`/deneme-sinavlari`, **Grup Dersleri** `/programlar`, **Özel Ders** `/ozel-ders`. The navbar
also has site search, the theme toggle and the account section (sign in / my courses /
sign out). Detail pages show a breadcrumb. The footer links the CMS pages and legal pages.

## 4. Routes

| Route                                      | Rendering                 | What it does                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                        | static, 1 min             | Home: CMS slider, "continue where you left off", this term's exams, camps (only while one is open), courses by subject, parents' section                                                                |
| `/kurslar`                                 | dynamic                   | Course catalog, filter by grade and subject; also the target of site search                                                                                                                             |
| `/kurslar/[slug]`                          | dynamic                   | Course player: lesson list, YouTube lesson (`?video=`), quizzes, progress, "mini deneme" link when an exam covers the lesson's topic. Unknown course → redirect `/` with `error_message=courseNotFound` |
| `/konular/[slug]`                          | dynamic                   | Subject page: courses and quizzes of one subject. There is no `/konular` index                                                                                                                          |
| `/derslerim`                               | static shell, client data | Signed-in user's started courses with progress; sign-in prompt otherwise                                                                                                                                |
| `/deneme-sinavlari`                        | static, 1 min             | Exam list, filters by exam type (LGS, TYT, …) and grade; saved reports and the member's results                                                                                                         |
| `/deneme-sinavlari/[slug]`                 | dynamic                   | The exam runner (see §5.2)                                                                                                                                                                              |
| `/rapor/[key]`                             | dynamic route handler     | Streams the PDF report from Strapi; small HTML page while it is being prepared or for an unknown key. `noindex`; `?onizleme=1` is not counted as an open                                                |
| `/rapor/[key]/veli`                        | dynamic                   | Add a parent's number so the report also goes to them                                                                                                                                                   |
| `/programlar`                              | static, 5 min             | Program list, filters by grade and type; the member's own grade preselected                                                                                                                             |
| `/programlar/[slug]`                       | dynamic                   | Program detail: price, ders planı, camp dates, FAQ, ön kayıt form                                                                                                                                       |
| `/ozel-ders`                               | dynamic                   | Tutor list with rating summaries                                                                                                                                                                        |
| `/ozel-ders/[slug]`                        | dynamic                   | Tutor profile, reviews, contact buttons; signed-in users can write one review                                                                                                                           |
| `/sayfalar`                                | static, 5 min             | Index of CMS pages                                                                                                                                                                                      |
| `/sayfalar/[slug]`                         | SSG + ISR, 5 min          | A CMS page: blogs, videos and admission-score tables attached to it                                                                                                                                     |
| `/sayfalar/[slug]/[subSlug]`               | SSG + ISR, 5 min          | A blog post, video or admission-score table under its page. Also served as Markdown at `<address>.md`                                                                                                   |
| `/giris`                                   | dynamic (client form)     | Sign in: e-mail or username + password (Strapi `auth/local`), Google (account texts asked first, once per browser), optional demo account                                                               |
| `/kayit-ol`                                | static, client form       | Sign up (Strapi local register or Google, after the account texts); grade and goal are kept through Google                                                                                              |
| `/auth/callback`                           | static, client            | Google OAuth return: stores the JWT, sends the user on                                                                                                                                                  |
| `/hosgeldin`                               | static, client            | Welcome step for accounts without a grade: grade, then goal                                                                                                                                             |
| `/iletisim`                                | static, 5 min             | Contact info from Strapi and the contact form (see §5.7)                                                                                                                                                |
| `/sikca-sorulan-sorular`                   | static, client            | FAQ accordion (questions are in the page file)                                                                                                                                                          |
| `/gizlilik-politikasi`, `/hizmet-sartlari` | static, 5 min             | Legal texts from Strapi single types                                                                                                                                                                    |
| `/api/mobile-auth`                         | dynamic route             | 302 to Strapi Google OAuth with `mobile=true` and the app's `redirect`, for the Expo app                                                                                                                |
| `/sitemap.xml`, `/robots.txt`              | static (sitemap 1 min)    | Courses, subjects, tutors, exams, programs, CMS pages                                                                                                                                                   |
| `/feed.xml`                                | static, 5 min             | RSS 2.0 of the newest blog posts                                                                                                                                                                        |
| `/llms.txt`, `/llms-full.txt`              | static, 5 min             | Site map and full blog text for AI assistants                                                                                                                                                           |

Modes are from `pnpm build` (December 2026). "static, N min" pages are prerendered and
refreshed in the background; "dynamic" pages render per request, usually because of one
`revalidate: 0` fetch (tutor ratings, courses by id) or a route parameter without
`generateStaticParams`. `/giris` calls `await connection()` in its layout. Read the README
roadmap before changing caching.

## 5. Features

### 5.1 Lessons and courses

- A **course** belongs to a subject and one or more grades and contains ordered **lessons**
  (YouTube video, description, optional quiz).
- Site search (`site-search.tsx`) is a plain GET form to `/kurslar`, so it works without
  JavaScript. Lesson search matches title or slug, so "ucgen" finds "Üçgen", and shows the
  same topic in each grade it is taught.
- **Progress** (signed-in only): starting a course registers it; marking a lesson complete
  updates the percentage. Shown on course cards, `/derslerim` and the home "continue"
  section.
- **Quizzes**: multiple-choice questions, optional figures; submitted to Strapi with the JWT.

### 5.2 Mock exams (deneme sınavları)

1. No account needed. The exam page shows a timer and question navigator; answers survive a
   refresh; the exam submits itself when time is up.
2. The **net** is shown right away. A signed-in member's result is also saved to their account
   (an expired token must never lose the exam: the submit is retried without it).
3. "Geniş analiz raporunu ister misin?" — the topic report is behind a form: name, phone,
   relation (Veli / Öğrenci / Diğer), KVKK consent, and a separate, optional call consent.
4. After the form the report link `/rapor/<key>` is shown, shareable on WhatsApp, and saved in
   the browser (`saved-reports.ts`, localStorage only, entries dropped after a year).
5. From the PDF, `/rapor/<key>/veli` lets the student add a parent's number.
6. A sample report (`public/ornek-deneme-raporu.pdf`) is shown on the result screen; regenerate
   it when the Strapi PDF template changes.

### 5.3 Programs and ön kayıt

Defined in [docs/programlar/](docs/programlar/README.md); summary:

- Program types: **tek ders** and **paket** (monthly price), **kamp** (one-off price, start
  date, last enrolment date, duration). Prices only come from Strapi.
- **Ön kayıt** needs no account and no payment: student name and grade, parent name and phone,
  optional note, consent statement (versioned, `ON_KAYIT_ONAY_SURUMU`). Strapi marks it
  "Aranacak" and e-mails the teacher; the team calls the parent.
- Duplicate protection and rate limits (same phone + program + student; max 3 per phone per
  day) and the 365-day retention are enforced in Strapi.
- A WhatsApp "Soru sor" button sits next to the main action.

### 5.4 Private tutoring

Tutor profiles from Strapi with rating summary (count, average, satisfaction). Signed-in users
can create, edit or delete their own review. Contact buttons open WhatsApp with a pre-filled
message or call; phone numbers are normalised (`lib/contact.ts`).

### 5.5 Accounts

- Strapi users-permissions: e-mail/password and Google OAuth.
- The JWT and user are stored client-side by the Zustand auth store (`auth-storage`).
- Profile fields: **sınıf** (5–12) and **hedef** (`okul`, `lgs`, `yks`); the goal is suggested
  from the grade (8 → LGS, 11–12 → YKS, else okul). `ProfileSync` saves a pending profile after
  Google sign-up and nudges grade-less accounts to `/hosgeldin`.
- An account (üyelik) is never required for lessons, exams or ön kayıt; it adds saved progress
  and results.

### 5.6 Content (CMS pages)

Strapi **pages** are grouped in categories and carry blogs, videos and admission scores
(universities, departments, taban puanları). Blog posts have a table of contents, share
buttons, rich text rendered from Strapi blocks, and a Markdown alternate.

### 5.7 Contact form

`/iletisim` posts to Strapi `POST /api/iletisim-mesajlari` (no account needed; a member's JWT
links the message to their account). Fields: category, name, e-mail, optional phone, subject,
message (10–5000 characters) and the KVKK notice checkbox; a hidden honeypot field drops bots.
Strapi stores the message as **İletişim Mesajı** (panel only, status Yeni → Yanıtlandı /
Kapatıldı), e-mails `NOTIFY_EMAIL` with the sender as Reply-To, and records a failed e-mail on the
message. At most 5 messages per e-mail address per day; messages are deleted with the other
form data after the retention period.

## 6. Analytics and consent

- Google Tag Manager (`GTM-MZMPBMCF`) and GA4 (ID from Strapi settings), loaded only after the
  visitor allows analytics cookies. Consent Mode default: analytics granted, all ad signals
  denied.
- Cookie banner (`CookieConsent`): Reddet / Tercihler / Kabul et with equal weight; the
  preferences list every key the site stores. The choice is kept in localStorage
  (`keta-cerez-tercihi`, text version `CEREZ_METNI_SURUMU`) and asked again after 12 months or a
  new version. The footer's "Çerez tercihleri" reopens it; withdrawing deletes the `_ga*` cookies
  and reloads the page.
- Account texts: e-mail sign-up and Google sign-in first need "Hizmet Şartları'nı okudum ve kabul
  ediyorum" and "aydınlatma metnini okudum ve anladım" (`HESAP_METNI_SURUMU`, kept in
  `keta-hesap-onayi`). The login page does not ask a browser that already agreed. The version
  goes to Strapi (`onaySurumu` on register, `onay` on `/api/auth/google`), which stores it on the
  user with its own timestamp (`onayTarihi`). The mobile app asks the same boxes with the same
  version.
- Mobile app: Firebase Analytics into the same GA4 property, same event names (plus
  `screen_view` and `platform: app`), only after the student allows it in an in-app prompt; see
  the app's README. Off until the Firebase config files are added.
- Exam funnel events, each with exam name and traffic source: `deneme_sayfasi_goruntuleme`,
  `deneme_baslat`, `deneme_bitir`, `analiz_sorusu`, `ornek_rapor_tiklama`, `rapor_talebi`,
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

| Area           | Requirement                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language       | Turkish UI, `lang="tr"`, fonts with `latin-ext`                                                                                                                                  |
| Accessibility  | WCAG AA contrast, keyboard reachable, visible focus, skip link, reduced motion                                                                                                   |
| Security       | HSTS, `nosniff`, `frame-ancestors 'self'`, restrictive Permissions-Policy; secrets server-only; every slug in a Strapi filter is `encodeURIComponent`-ed                         |
| Privacy (KVKK) | Explicit consent on every phone form, separate marketing-call consent, consent version stored; reports, unconfirmed ön kayıts and contact messages deleted after a year (Strapi) |
| Resilience     | Backend down → empty lists and friendly errors, not crashes; `error.tsx`, `not-found.tsx`                                                                                        |
| Performance    | Server-rendered content, optimised images, no WebGL; motion uses transform/opacity                                                                                               |
| Quality gate   | `pnpm lint:check`, `pnpm typecheck`, `pnpm build` must pass before deploy                                                                                                        |

## 9. Known gaps

- No automated tests.
- No `global-error.tsx`; production errors only reach Docker logs.
- Several routes render per request because of `revalidate: 0` fetches (see README "Phase 1").
- Strapi single types `setting`, `contact-page`, `privacy-policy`, `term-and-condition` must be
  published or their pages fall back to defaults/empty.

## 10. Out of scope (for now)

Online payment, live lessons, parent dashboard, capacity counters, automatic SMS/e-mail
campaigns — see [docs/programlar/3-sonraki-asamalar.md](docs/programlar/3-sonraki-asamalar.md).
