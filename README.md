# KetaLearn Frontend

![KetaLearn](public/favicon/apple-touch-icon.png)

An interactive education platform designed to help students succeed in university entrance exams. KetaLearn provides comprehensive course lectures, up-to-date base-ceiling points, blogs, and interactive publications.

## 📚 Documentation

| File                                          | What it covers                                                                                      |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [BACKEND.md](BACKEND.md)                      | The backend: running it, the admin panel, every API endpoint, the content scripts, deploying        |
| [SPEC.md](SPEC.md)                            | What the site does: audiences, routes, features, analytics, non-functional requirements, known gaps |
| [DESIGN.md](DESIGN.md)                        | Design system "Gece Mavisi": tokens, type, components, motion, theming                              |
| [TASKS.md](TASKS.md)                          | What to do next, in order, with the legal questions and what is left out on purpose                 |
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
pnpm test         # Vitest; the database tests need TEST_DATABASE_URL (BACKEND.md)
pnpm build        # production build
```

## 🧭 Feature roadmap

What to do next, in order, is in [TASKS.md](TASKS.md).

## 📄 License

This project is proprietary. All rights reserved.

## Deneme sınavları

Free mock exams that unlock a detailed report for a phone number. Endpoints: [BACKEND.md](BACKEND.md). The decisions behind them (scoring, consent, retention) are in the previous backend's README ([keta-academy-strapi](https://github.com/ketaheadq/keta-academy-strapi#readme), "Alınan kararlar").

| Page                       | What it does                                                                                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/deneme-sinavlari`        | Exam list with filters by exam type (LGS, TYT…) and grade                                                                                                                                                                                              |
| `/deneme-sinavlari/[slug]` | Exam page: no sign-up, timer, question navigator; resumes after a refresh, submits when time is up. The net, topic analysis, answers, solutions and the PDF report open right away; a parent's number is asked only for a call, with "Sonra" as the way out            |
| `/rapor/[key]`             | The report link (shown when the exam ends, shareable on WhatsApp): streams the PDF report (`/api/raporlar/:key/pdf`, noindex, `?onizleme=1` doesn't count as an open). While the report is being prepared or for an unknown key it shows a small HTML page |
| `/rapor/[key]/veli`        | Linked from the PDF: leave a parent's number for a call about the report                                                                                                                                                                      |
| Home                       | Slider from the panel (Anasayfa Slaytı), "Bu dönemin denemeleri", Çağlar Hoca and parents sections                                                                                                                                                     |
| Lesson pages               | "Bu konunun mini denemesini çöz" when an exam covers the lesson's topic                                                                                                                                                                                |

GA4 events (each with the exam name and traffic source): `deneme_sayfasi_goruntuleme`, `deneme_baslat`, `deneme_bitir`, `rapor_talebi` (a parent's number was left), `rapor_ac_tiklama`, `rapor_paylas`, `soru_hata_bildirimi` (`soru`, `neden`). Clicks inside the PDF come in as visits with `utm_source=rapor&utm_medium=pdf`; opens are counted on the result's report (`sinav_raporlari`). The sample report on the exam's start screen is `public/ornek-deneme-raporu.pdf`; its two page images, `public/images/ornek-deneme-raporu-1.jpg` and `-2.jpg`, are not used by this site but are loaded from here by the mobile app's sample report. Regenerate all three when the PDF template changes. The source is the first landing's `utm_source`, else the referring site, else `dogrudan`; link Instagram posts and ads straight to an exam page with `?utm_source=…`.

No new environment variables on the frontend.
