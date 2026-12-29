# KetaLearn Frontend

![KetaLearn](public/favicon/apple-touch-icon.png)

An interactive education platform designed to help students succeed in university entrance exams. KetaLearn provides comprehensive course lectures, up-to-date base-ceiling points, blogs, and interactive publications.

## 📚 Documentation

| File                                          | What it covers                                                                                      |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [BACKEND.md](BACKEND.md)                      | The backend: running it, the admin panel, every API endpoint, the content scripts, deploying        |
| [SPEC.md](SPEC.md)                            | What the site does: audiences, routes, features, analytics, non-functional requirements, known gaps |
| [DESIGN.md](DESIGN.md)                        | Design system "Gece Mavisi": tokens, type, components, motion, theming                              |
| [GLOSSARY.md](GLOSSARY.md)                    | Domain terms (Program, Kamp, Ön kayıt, Veli, …)                                                     |
| [docs/VERSIONS.md](docs/VERSIONS.md)          | Every direct dependency, its version and why it is here; the last update and how to run one         |
| [docs/adr/](docs/adr/)                        | Architecture decisions                                                                              |
| [docs/programlar/](docs/programlar/README.md) | Paid group programs (removed 8 Dec 2026): history, legal notes                                      |

## 🎨 Design System

Palette **"Gece Mavisi"**: action blue `#2952e3`, amber highlight `#f5a524`, ink `#0f172a` on cool paper `#f7f8fc`, with a full dark theme. Headings in Plus Jakarta Sans, body in Manrope. Components from [shadcn/ui](https://ui.shadcn.com). Details in [DESIGN.md](DESIGN.md); the mobile app (`../expo`) shares it.

## 🚀 Tech Stack

- **Core:** [Next.js 16](https://nextjs.org) (App Router, Turbopack), [React 19](https://react.dev)
- **Language:** [TypeScript 7](https://devblogs.microsoft.com/typescript/typescript-native-port/)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com), [Shadcn UI](https://ui.shadcn.com)
- **Backend:** in this app: Postgres (Supabase), an admin panel at `/admin` and the API; see [BACKEND.md](BACKEND.md)
- **State Management:** [Zustand](https://docs.pmnd.rs/zustand/getting-started/introduction)
- **Icons:** [Lucide React](https://lucide.dev)
- **Quality Tools:** [Biome](https://biomejs.dev) (Linting/Formatting), [Husky](https://typicode.github.io/husky/) + lint-staged
- **Deployment:** [Vercel](https://vercel.com)

## 🛠️ Getting Started

### 1. Prerequisites

- Node.js 20+
- pnpm (recommended)

### 2. Installation

```bash
pnpm install
```

### 3. Environment Variables

Create `.env.local` and start the local database: [BACKEND.md](BACKEND.md#run-it-locally) has the steps,
`.env.example` explains every variable.

### 4. Development

```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) to see the result.

### 5. Checks

```bash
pnpm lint:check   # Biome, no writes (what CI runs)
pnpm lint         # Biome, auto-fixes
pnpm typecheck    # tsc --noEmit
pnpm build        # production build
```

## 🗺️ Roadmap to Excellence

### ✅ Recently completed

- [x] **Expanded Sitemap:** `sitemap.ts` now emits courses, subjects (`/konular/[slug]`), tutors, mock exams and CMS pages, and no longer advertises `/konular`, which is a 404 (there is no listing route, only `/konular/[slug]`).
- [x] **Canonical safety:** `generateDefaultURL` no longer invents `/videos/[slug]` and `/blogs/[slug]` canonicals — those routes do not exist, and a canonical pointing at a 404 drops the page from the index. Content under `/sayfalar/[page]/[slug]` now derives its canonical from its parent page, or omits it.
- [x] **Sitemap is prerenderable:** it no longer calls a `revalidate: 0` fetch, which made it dynamic and threw `DYNAMIC_SERVER_USAGE` at build time (silently dropping every course URL).
- [x] **CI gate:** `deploy.yml` now runs lint + typecheck + build before the SSH deploy, instead of rebuilding production from whatever landed on `main`.
- [x] **Query-param safety:** every slug interpolated into a query filter is `encodeURIComponent`-ed (a slug containing `&` or `]` could previously alter the query).
- [x] **Colors:** the `bg-orange-*` migration to design tokens is finished (0 occurrences remain).

### 📍 Phase 1: Caching & Rendering (highest leverage next)

Static pages are prerendered and refreshed every hour since the root layout stopped calling `connection()` (commit `8f0d659`). Routes that still render per request are the ones with a `revalidate: 0` read, plus `/giris`. A per-request render costs ~0.4–1.5 s of server time, versus ~20 ms for a prerendered route.

- [x] **`await connection()` removed from the root layout** (commit `8f0d659`). The empty-prerender problem came from `useSearchParams()` in a Suspense boundary around the whole app; that reader now sits in its own boundary that renders nothing, so prerendered pages keep their content and links. `connection()` is now called only in `src/app/giris/layout.tsx`, because the sign-in form reads `?redirect=` while rendering.
- [ ] **Cache Components (`use cache`):** Next.js 16's caching primitive. `/ozel-ders` and `/ozel-ders/[slug]` are dynamic only because `getTutorRatingSummaries()` uses `revalidate: 0` ("a new review shows up right away"). Wrapping just that lookup in `use cache` makes both pages static with a single fresh hole.
- [ ] **Partial Prerendering (PPR):** serve the static shell instantly and stream the per-user parts (navbar auth state, progress). This is also the proper fix for the Suspense-fallback problem above.
- [ ] **`generateStaticParams`:** `/kurslar/[slug]`, `/konular/[slug]` and `/deneme-sinavlari/[slug]` have no static params, so every visit is a server render. Course and subject slugs are a small, known set.
- [ ] **Audit remaining `revalidate: 0` reads:** `getCoursesByDocumentIds` and `getTutorRatingSummaries` (`getPublishedCourses` is now cached for 60 s). Each one silently opts its whole route out of caching.

### 📍 Phase 2: Correctness & Observability

- [ ] **Runtime validation with [Zod](https://zod.dev):** content documents are cast to their types, not parsed. A renamed column currently surfaces as an undefined-crash in a server component rather than a clear error. Parse at the boundary and infer the types.
- [ ] **Error tracking ([Sentry](https://sentry.io) / GlitchTip):** failures are only `console.error`-ed into Docker logs today — there is no visibility into production errors.
- [ ] **`global-error.tsx`:** missing. `error.tsx` cannot catch a throw in the root layout, which is exactly where the site settings are read.
- [ ] **Tests:** there are none. Start with [Vitest](https://vitest.dev) + React Testing Library for `lib/` (progress maths, net/score calculation, `seo.ts` URL derivation), then [Playwright](https://playwright.dev) for the exam flow: start → answer → submit → phone form → report.
- [ ] **Fail-fast env validation:** a missing `DATABASE_URL` currently shows up as failing pages rather than a build error.

### 📍 Phase 3: SEO & Content Discovery

- [ ] **JSON-LD coverage:** only `/ozel-ders` and `/sayfalar/[slug]` emit structured data. Add `Course` on `/kurslar/[slug]`, `Organization` + `WebSite` sitewide, `BreadcrumbList` on all detail routes, and `FAQPage` on `/sikca-sorulan-sorular` (already an FAQ page, currently unmarked-up).
- [ ] **Dynamic OG images ([`next/og`](https://nextjs.org/docs/app/api-reference/file-conventions/og-image-generation)):** per-course and per-exam social cards. Exam pages are shared on WhatsApp, so this is directly on the growth path.
- [ ] **Image pipeline:** 3 `next/image` usages pass `unoptimized`, bypassing resizing. Uploaded files already carry `formats.small`/`thumbnail` — pick a rendition instead of the raw upload, and add blur placeholders.
- [ ] **Search with [Pagefind](https://pagefind.app):** static, client-side, zero infrastructure cost — a better first step than a hosted search service, and it works with prerendered pages.
- [ ] **Keep the single types published (panel-side):** `setting`, `contact-page`, `privacy-policy` and `term-and-condition`. Without a published entry the site title and description fall back to hardcoded defaults, and `/gizlilik-politikasi` and `/hizmet-sartlari` render empty.

### 📍 Phase 4: UX & Visual

- [x] **Dark mode:** done through token overrides in `.dark` (`globals.css`) and the in-house `ThemeProvider`; see [DESIGN.md](DESIGN.md#theming).
- [ ] **Micro-animations:** prefer the [View Transitions API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) and [Motion](https://motion.dev) over `three.js`. A WebGL runtime is ~150 KB+ of JS on a content site whose Core Web Vitals matter for SEO; reserve it for a single hero flourish if at all.
- [ ] **Skeleton states:** extend the existing `loading.tsx` files to the listing routes still missing them.
- [ ] **URL state with [nuqs](https://nuqs.dev):** `?ders_ismi=` and `?video=` are parsed by hand. nuqs gives type-safe searchParam state and removes a reason those routes must stay dynamic.

### 📍 Phase 5: Product

Product features are in the [feature roadmap](#-feature-roadmap) below.

## 🧭 Feature roadmap

What to build next for visitors and for the admin panel, in order. It follows the marketing overview kept in the panel (Pazarlama → Profil ve haritalar): the first goal is that students take the free exam and parents ask for the report, so features that serve that come first. Effort is a rough guess. Last matched against the marketing roadmap of 2026-12-27 on 2026-12-28. The app's own list is in [`../expo/README.md`](../expo/README.md#roadmap).

### 🟢 Now

- [x] **Say only what the exam shows.** The home, exam, written-exam and calculator pages promise only the net at once; topic results are named as part of the free report (2026-12-29). Until the report opens without a form, keep it that way.
- [ ] **Open the topic report right after the exam.** Today the report is behind the phone form. Show it at once and ask for a number only when someone wants to keep it or be called: one field, what it is for beside it, "Sonra" as the way out; the promotion consent stays a separate, unticked box. Sharing on WhatsApp asks for nothing. _Decided; watch five people take the exam first and count who stops at the form._ (days)
- [x] **"Bu soruda hata var" button and a dated correction note.** The button is on every question and on the result screen; reports are anonymous and wait in the panel under Gelen kutusu → Soru hatası bildirimleri. A correction is written in the exam's "Düzeltme notları" and shows on the exam page with its date (2026-12-29).
- [x] **The site's name (KetaLearn) and short address on every report.** A plain line at the foot of each PDF page and in the shared link's preview card, saying where to take the exam. It must not make the report look like a school or official record. Done 2026-12-29: the PDF footer links the exam, and chat apps get a preview page without the student's name or score (`rapor/[key]/route.ts`).
- [ ] **One group, one sentence on the first screen.** The sentence is on the home and exam pages (`src/lib/lgs.ts`, 2026-12-29); trying it on five parents or students is still open. The group is LGS: 8th-grade students and their parents (chosen 2026-12-13); the name is KetaLearn everywhere. Put the LGS exam first on the home page and the exam page, with the links for other groups further down. Leave the written-exam pages as they are: they are a separate search job. The sentence stands on two facts: the net shows at once with no account, and the student can send the report to a parent. (days)
- [x] **A plain line on the exam page's first screen:** "Öğrenci raporunu veliye WhatsApp'tan gönderebilir." A fact about the product, no promise (2026-12-29).
- [x] **Who is behind the site, on İletişim,** by name: Çağlar Hoca (2026-12-29).
- [x] **Links from blog posts to the site's own pages.** A block under every post links the matching calculator, exam and written-exam page (2026-12-29). The match is read from the post's address and title (`src/lib/blog-links.ts`), so new posts get it too; where nothing fits it links the full lists.
- [x] **Find out why the sitemap shrank.** The sitemap is right: the owner hid the 2nd-term exams on purpose, so their 32 written-exam pages return 404 (checked 2026-12-29). `robots.txt` and the hosting let the AI search crawlers in, and the exam questions were in the HTML (taken off the exam pages later that day, by the owner's choice; the written-exam pages still show their first three).
- [ ] **Publish the 2nd-term written exams again when the 2nd term starts.** They are hidden only because the term has not come yet. To be indexed in time, the 1st written exam of the 2nd term should be back by the end of January (the exams are in March), the 2nd by early May. Nine ad landing pages depend on them. (hours, plus the teacher's check)
- [x] **Tutor ratings only where a purchase stands behind them.** Ratings and reviews are off the site and the report card since 2026-12-15 (commit `e816bfc`). Do not turn them back on until each can be tied to a bought lesson.
- [x] **The privacy text matches what the forms collect,** and the report form has two separate boxes (2026-12-15).
- [x] **"Kurs" is gone from the labels visitors read;** only the `/kurslar` address keeps it, on purpose (2026-12-15).

### 🟡 Next

- [ ] **More LGS-style exams.** One of the 51 exams in the sitemap is LGS-style (8th-grade mathematics), and LGS is the chosen group. Bring mathematics to four first, then a new exam every month, each always open, so a student has a reason to come back. Own questions only; never tied to one fixed date for everyone. (weeks per exam; the `deneme-yazari` skill drafts them)
- [ ] **A regular summary for the parent.** After one report nothing brings the family back. The parent sees the exams the child solved, the nets and the topics to work on, without asking the child. Only for a parent who asks for it: a separate, unticked box that says what is sent, how often and by which channel, with a way to stop in every message. A number given for a report is not used for it. No promotion inside, no promise about scores. _First: decide the channel, let the lawyer confirm the consent text and whether İYS applies, and have more than one or two LGS exams, or there is little to report._ Added by the owner on 2026-12-29. (weeks)
- [ ] **A 12-question short test in front of the long exam,** about 10 minutes, no form, no name or grade asked. It shows a net range, the weak topics and a three-line plan, then offers the full exam. Beside the number: that it is an estimate from 12 questions, and the month it was prepared. The estimate stays on the result screen and never goes into a headline or an advert. (weeks)
- [ ] **A practice exam for the bursluluk sınavı,** live by the end of February 2027 (the exam is on 25 April 2027; check the date again before planning), with a page of the questions parents ask: how to apply, when and where, whether wrong answers cost points. No word about the chance of winning.
- [ ] **One page with the dates of the nationwide mock exams:** organiser, exam, dates, how to take part, a link to the organiser, and the day each row was last checked. Never their questions or answer keys, and nothing that suggests a student can take part through KetaLearn.
- [ ] **Something a parent can forward to the class group:** the LGS year's dates as one image that fits a phone screen, every date checked against the official page, with the site's name and short address at the foot.
- [ ] **A printable booklet for every exam** (`/yazdir`): title, grade and subject, number of questions, time, numbered questions, the answer key on its own page at the back; the button opens the browser's print dialog and the menu is not printed. Today's PDF download has no answer key. Add the pages to the sitemap. (days)
- [ ] **Open solution pages, question by question,** with `VideoObject` where a video solution exists. Written or checked by the teacher; an AI text is labelled as one.
- [ ] **Solve your wrong answers again:** the questions a student missed, offered once more at the end of the report. Kept on the device unless signed in.
- [ ] **Course progress on `/derslerim`:** completion percentages and the last-watched lesson.

### 🔵 Later

- [x] **A narrow calculation ("hesaplama") page** for one search people already make. Eight are live under `/hesaplama` (2026-12-17 to 22).
- [ ] **A printed answer sheet that is photographed and marked.** The page behind its QR code takes the photo, the sheet's code, the grade and one contact for the parent, and says what happens to the photo and when it is deleted. Never called a "deneme sınavı".
- [ ] **A progress chart across a student's exams.** Means nothing before there are three or four exams to compare.
- [ ] **How the exam was solved, in the report:** time per question and the questions left empty. A "careless mistake" is a guess and the text says so.
- [ ] **Tests by topic, with the answer after each question.** Needs a larger bank of own questions first.
- [ ] **Quiz improvements:** timed quizzes and per-topic results.
- [ ] **Pages written for the parent,** grade by grade: what the exam is and how to read a net. No advice on a child's health or anxiety.
- [ ] **A grade option for graduates** who sit the exam again. Outside the LGS group, so it waits.
- [ ] **PWA / offline** ([Serwist](https://serwist.pages.dev)) for blog posts and lecture notes.

### ⏸️ Deferred on purpose

Not doing these is cheaper than removing them later.

- **New report screens: target-school gap, coach view, class view.** The time goes to more exams instead. The school matcher stays a separate tool at `/hesaplama/lgs-lise-tahmini`; no new provinces while the exams wait. Revisit if users ask for a target school, or a school visit asks for a class summary.
- **One exam date for everyone, student rankings, certificates and other gamification.** A ranking needs everyone on the same date, and the users are minors whose results are never shown. Publish always-open exams instead.
- **Payment, a price page, a paid package.** Nothing is sold while the permit question is open and no company is set up; every page says no payment is taken, and that line changes only on the day something is sold. Drafts may be prepared (a comparison report across four exams, the text for that day); nothing of it is published.
- **A pop-up when a visitor is leaving, a phone or e-mail box outside the report form, messages to parents who did not ask for them.** A number is taken only on the report form and used only for the report. The one planned exception is the summary a parent signs up for, under Next.
- **Duels, chat, forums, a public list of who solved what.** Open writing and public activity by minors.

### 🛠️ Admin panel: Pazarlama

Done: the marketing report, the conversion funnel (by source, campaign and exam), the UTM link builder and the AI visibility log.

- [ ] **Search Console:** queries, clicks, impressions and indexed pages, through the API with a Google service account.
- [ ] **Google Analytics 4 through its Data API:** sessions by channel beside the funnel. It only counts visitors who allowed analytics cookies, so it supplements the funnel rather than replacing it.
- [ ] **Advert spend beside the funnel** (Meta, Google Ads), for the cost of one report request. Only once adverts run.
- [ ] **AI visibility log:** fill in a past month that has no entries yet.
- [ ] **Funnel:** tell a trial run that never asked for a report apart from a real visitor.

### ⚖️ Open legal review (not technical)

- [ ] **KVKK / İYS:** the parent ("veli") form collects a separate marketing-call consent. Outbound commercial calls and SMS require İYS registration under 6563 sayılı Kanun, and this applies to a natural person as data controller too. Confirm before that checkbox is used for anything beyond sending the report.
- [ ] **"Öğretmenlerimizin hazırladığı"** on the written-exam pages: the legal notes want the wording looked at again. Do not reuse it in new pages or adverts until then.
- [ ] **The YouTube player's cookies:** whether they need consent before a lesson video loads.
- [ ] **A private-lesson clause in the terms,** and a written listing agreement with the listed teachers.

## 📄 License

This project is proprietary. All rights reserved.

## Deneme sınavları

Free mock exams that unlock a detailed report for a phone number. Endpoints: [BACKEND.md](BACKEND.md). The decisions behind them (scoring, consent, retention) are in the previous backend's README ([keta-academy-strapi](https://github.com/ketaheadq/keta-academy-strapi#readme), "Alınan kararlar").

| Page                       | What it does                                                                                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/deneme-sinavlari`        | Exam list with filters by exam type (LGS, TYT…) and grade                                                                                                                                                                                              |
| `/deneme-sinavlari/[slug]` | Exam page: no sign-up, timer, question navigator; resumes after a refresh, submits when time is up. The net shows right away; the topic report is locked behind the phone form (name, phone, relation, KVKK consent, separate call consent)            |
| `/rapor/[key]`             | The report link (shown after the form, shareable on WhatsApp): streams the PDF report (`/api/raporlar/:key/pdf`, noindex, `?onizleme=1` doesn't count as an open). While the report is being prepared or for an unknown key it shows a small HTML page |
| `/rapor/[key]/veli`        | Linked from a student's PDF: add a parent's number so the report goes to them too                                                                                                                                                                      |
| Home                       | Slider from the panel (Anasayfa Slaytı), "Bu dönemin denemeleri", Çağlar Hoca and parents sections                                                                                                                                                     |
| Lesson pages               | "Bu konunun mini denemesini çöz" when an exam covers the lesson's topic                                                                                                                                                                                |

GA4 events (each with the exam name and traffic source): `deneme_sayfasi_goruntuleme`, `deneme_baslat`, `deneme_bitir`, `analiz_sorusu` (`cevap`: evet/hayir, the "Geniş analiz raporunu ister misin?" question after the exam), `ornek_rapor_tiklama`, `rapor_talebi`, `rapor_ac_tiklama`, `rapor_paylas`, `soru_hata_bildirimi` (`soru`, `neden`). Clicks inside the PDF come in as visits with `utm_source=rapor&utm_medium=pdf`; opens are counted on the report request (`raporAcilmaSayisi`). The sample report on the result screen is `public/ornek-deneme-raporu.pdf`; its two page images, `public/images/ornek-deneme-raporu-1.jpg` and `-2.jpg`, are not used by this site but are loaded from here by the mobile app's sample report. Regenerate all three when the PDF template changes. The source is the first landing's `utm_source`, else the referring site, else `dogrudan`; link Instagram posts and ads straight to an exam page with `?utm_source=…`.

No new environment variables on the frontend.
