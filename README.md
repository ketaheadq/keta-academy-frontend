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
- **Language:** [TypeScript 7](https://devblogs.microsoft.com/typescript/typescript-native-port/) (`@typescript/native-preview`)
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
- [x] **Query-param safety:** every slug interpolated into a Strapi filter is `encodeURIComponent`-ed (a slug containing `&` or `]` could previously alter the query).
- [x] **Colors:** the `bg-orange-*` migration to design tokens is finished (0 occurrences remain).

### 📍 Phase 1: Caching & Rendering (highest leverage next)

Static pages are prerendered and refreshed every 5 minutes since the root layout stopped calling `connection()` (commit `8f0d659`). Routes that still render per request are the ones with a `revalidate: 0` read, plus `/giris`. A per-request render costs ~0.4–1.5 s of server time, versus ~20 ms for a prerendered route.

- [x] **`await connection()` removed from the root layout** (commit `8f0d659`). The empty-prerender problem came from `useSearchParams()` in a Suspense boundary around the whole app; that reader now sits in its own boundary that renders nothing, so prerendered pages keep their content and links. `connection()` is now called only in `src/app/giris/layout.tsx`, because the sign-in form reads `?redirect=` while rendering.
- [ ] **Cache Components (`use cache`):** Next.js 16's caching primitive. `/ozel-ders` and `/ozel-ders/[slug]` are dynamic only because `getTutorRatingSummaries()` uses `revalidate: 0` ("a new review shows up right away"). Wrapping just that lookup in `use cache` makes both pages static with a single fresh hole.
- [ ] **Partial Prerendering (PPR):** serve the static shell instantly and stream the per-user parts (navbar auth state, progress). This is also the proper fix for the Suspense-fallback problem above.
- [ ] **`generateStaticParams`:** `/kurslar/[slug]`, `/konular/[slug]` and `/deneme-sinavlari/[slug]` have no static params, so every visit is a server render. Course and subject slugs are a small, known set.
- [ ] **Audit remaining `revalidate: 0` reads:** `getCoursesByDocumentIds` and `getTutorRatingSummaries` (`getPublishedCourses` is now cached for 60 s). Each one silently opts its whole route out of caching.

### 📍 Phase 2: Correctness & Observability

- [ ] **Runtime validation with [Zod](https://zod.dev):** `StrapiBlock` is `any`-indexed and the type guards are hand-written. A renamed field in Strapi currently surfaces as an undefined-crash in a server component rather than a clear error. Parse at the boundary and infer the types.
- [ ] **Error tracking ([Sentry](https://sentry.io) / GlitchTip):** failures are only `console.error`-ed into Docker logs today — there is no visibility into production errors.
- [ ] **`global-error.tsx`:** missing. `error.tsx` cannot catch a throw in the root layout, which is exactly where the Strapi settings fetch lives.
- [ ] **Tests:** there are none. Start with [Vitest](https://vitest.dev) + React Testing Library for `lib/` (progress maths, net/score calculation, `seo.ts` URL derivation), then [Playwright](https://playwright.dev) for the exam flow: start → answer → submit → phone form → report.
- [ ] **Fail-fast env validation:** a missing `DATABASE_URL` currently shows up as failing pages rather than a build error.

### 📍 Phase 3: SEO & Content Discovery

- [ ] **JSON-LD coverage:** only `/ozel-ders` and `/sayfalar/[slug]` emit structured data. Add `Course` on `/kurslar/[slug]`, `Organization` + `WebSite` sitewide, `BreadcrumbList` on all detail routes, and `FAQPage` on `/sikca-sorulan-sorular` (already an FAQ page, currently unmarked-up).
- [ ] **Dynamic OG images ([`next/og`](https://nextjs.org/docs/app/api-reference/file-conventions/og-image-generation)):** per-course and per-exam social cards. Exam pages are shared on WhatsApp, so this is directly on the growth path.
- [ ] **Image pipeline:** 3 `next/image` usages pass `unoptimized`, bypassing resizing. Strapi already returns `formats.small`/`thumbnail` — pick a rendition instead of the raw upload, and add blur placeholders.
- [ ] **Search with [Pagefind](https://pagefind.app):** static, client-side, zero infrastructure cost — a better first step than a hosted search service, and it works with prerendered pages.
- [ ] **Publish the Strapi single types (blocker, CMS-side):** `setting`, `contact-page`, `privacy-policy` and `term-and-condition` all return 404 on production because they have no published entry. Until `setting` is published, the site title/description fall back to hardcoded defaults and `/gizlilik-politikasi` + `/hizmet-sartlari` render empty. This is not a frontend bug.

### 📍 Phase 4: UX & Visual

- [x] **Dark mode:** done through token overrides in `.dark` (`globals.css`) and the in-house `ThemeProvider`; see [DESIGN.md](DESIGN.md#theming).
- [ ] **Micro-animations:** prefer the [View Transitions API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) and [Motion](https://motion.dev) over `three.js`. A WebGL runtime is ~150 KB+ of JS on a content site whose Core Web Vitals matter for SEO; reserve it for a single hero flourish if at all.
- [ ] **Skeleton states:** extend the existing `loading.tsx` files to the listing routes still missing them.
- [ ] **URL state with [nuqs](https://nuqs.dev):** `?ders_ismi=` and `?video=` are parsed by hand. nuqs gives type-safe searchParam state and removes a reason those routes must stay dynamic.

### 📍 Phase 5: Product

Product features are in the [feature roadmap](#-feature-roadmap) below.

## 🧭 Feature roadmap

What to build next for visitors and for the admin panel, in order. It follows the marketing overview kept in the panel (Pazarlama → Profil ve haritalar): the first goal is that students take the free exam and parents ask for the report, so features that serve that come first. Effort is a rough guess.

### 🟢 Now

- [ ] **Open the topic report right after the exam.** Today the report is behind the phone form. Show it at once and ask for a number only when someone wants to keep it, send it or be called. _Waits on the owner's decision; watch five people take the exam first._ (days)
- [ ] **"Bu soruda hata var" button and a dated correction note.** A report button during the exam and on the result screen (question number and a short note only, no name or phone), and a short dated note on the result page when a question is corrected. (days)
- [ ] **The site's name and short address on every report.** A plain line at the foot of each PDF page and in the shared link's preview card, saying where to take the exam. It must not make the report look like a school or official record. (days)
- [ ] **One group, one sentence on the first screen.** Rewrite the first screen of the home page and of the exam page for the group chosen first (TYT and AYT candidates and their parents), under a single site name. _The name is still to be decided._ (days)
- [ ] **Who is behind the site, on İletişim;** the privacy text matches what the forms collect. (days)
- [ ] **Tutor ratings only where a purchase stands behind them.** Hide ratings and reviews on tutor profiles until each can be tied to a bought lesson; the profile texts stay. (days)

### 🟡 Next

- [ ] **More full exams for the chosen group.** A second and third full exam, each always open, then a new one every month, so a student has a reason to come back. Own questions only; never tied to one fixed date for everyone. (weeks per exam)
- [ ] **A 12-question short test in front of the long exam,** for visitors who will not start with a full one.
- [ ] **A practice exam for the bursluluk sınavı,** live by the end of February 2027 (the exam is on 25 April 2027; check the date again before planning).
- [ ] **One page with the dates of the nationwide mock exams.**
- [ ] **Something a parent can forward to the class group:** a short page or card that explains the free exam and report.
- [ ] **Course progress on `/derslerim`:** completion percentages and the last-watched lesson.

### 🔵 Later

- [ ] **A narrow calculation ("hesaplama") page** for one search people already make.
- [ ] **A printed answer sheet that is photographed and marked.**
- [ ] **A progress chart across a student's exams.**
- [ ] **Quiz improvements:** timed quizzes and per-topic results.
- [ ] **PWA / offline** ([Serwist](https://serwist.pages.dev)) for blog posts and lecture notes.

### ⏸️ Deferred on purpose

Not doing these is cheaper than removing them later.

- **New report screens: target-school gap, coach view, class view.** The time goes to more exams instead. Revisit if users ask for a target school, or a school visit asks for a class summary.
- **One exam date for everyone, student rankings, certificates and other gamification.** A ranking needs everyone on the same date, and the users are minors whose results are never shown. Publish always-open exams instead.

### 🛠️ Admin panel: Pazarlama

Done: the marketing report, the conversion funnel (by source, campaign and exam), the UTM link builder and the AI visibility log.

- [ ] **Search Console:** queries, clicks, impressions and indexed pages, through the API with a Google service account.
- [ ] **Google Analytics 4 through its Data API:** sessions by channel beside the funnel. It only counts visitors who allowed analytics cookies, so it supplements the funnel rather than replacing it.
- [ ] **Advert spend beside the funnel** (Meta, Google Ads), for the cost of one report request. Only once adverts run.
- [ ] **AI visibility log:** fill in a past month that has no entries yet.
- [ ] **Funnel:** tell a trial run that never asked for a report apart from a real visitor.

### ⚖️ Open legal review (not technical)

- [ ] **KVKK / İYS:** the parent ("veli") form collects a separate marketing-call consent. Outbound commercial calls and SMS require İYS registration under 6563 sayılı Kanun, and this applies to a natural person as data controller too. Confirm before that checkbox is used for anything beyond sending the report.

## 📄 License

This project is proprietary. All rights reserved.

## Deneme sınavları

Free mock exams that unlock a detailed report for a phone number. Endpoints: [BACKEND.md](BACKEND.md). The decisions behind them (scoring, consent, retention) are in the old [Strapi repo's README](https://github.com/ketaheadq/keta-academy-strapi#readme), "Alınan kararlar".

| Page                       | What it does                                                                                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/deneme-sinavlari`        | Exam list with filters by exam type (LGS, TYT…) and grade                                                                                                                                                                                              |
| `/deneme-sinavlari/[slug]` | Exam page: no sign-up, timer, question navigator; resumes after a refresh, submits when time is up. The net shows right away; the topic report is locked behind the phone form (name, phone, relation, KVKK consent, separate call consent)            |
| `/rapor/[key]`             | The report link (shown after the form, shareable on WhatsApp): streams the PDF report (`/api/raporlar/:key/pdf`, noindex, `?onizleme=1` doesn't count as an open). While the report is being prepared or for an unknown key it shows a small HTML page |
| `/rapor/[key]/veli`        | Linked from a student's PDF: add a parent's number so the report goes to them too                                                                                                                                                                      |
| Home                       | Slider from the panel (Anasayfa Slaytı), "Bu dönemin denemeleri", Çağlar Hoca and parents sections                                                                                                                                                     |
| Lesson pages               | "Bu konunun mini denemesini çöz" when an exam covers the lesson's topic                                                                                                                                                                                |

GA4 events (each with the exam name and traffic source): `deneme_sayfasi_goruntuleme`, `deneme_baslat`, `deneme_bitir`, `analiz_sorusu` (`cevap`: evet/hayir, the "Geniş analiz raporunu ister misin?" question after the exam), `ornek_rapor_tiklama`, `rapor_talebi`, `rapor_ac_tiklama`, `rapor_paylas`. Clicks inside the PDF come in as visits with `utm_source=rapor&utm_medium=pdf`; opens are counted on the report request (`raporAcilmaSayisi`). The sample report on the result screen is `public/ornek-deneme-raporu.pdf`; its two page images, `public/images/ornek-deneme-raporu-1.jpg` and `-2.jpg`, are not used by this site but are loaded from here by the mobile app's sample report. Regenerate all three when the PDF template changes. The source is the first landing's `utm_source`, else the referring site, else `dogrudan`; link Instagram posts and ads straight to an exam page with `?utm_source=…`.

No new environment variables on the frontend.
