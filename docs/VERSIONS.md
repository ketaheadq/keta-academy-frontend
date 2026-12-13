# Dependency versions

Verified on 2026-12-13 against `node_modules` after `pnpm install` (the versions `pnpm ls --depth=0` reports). This inventory covers every direct runtime and development dependency; transitive packages are intentionally excluded.

## Runtime dependencies

| Package                       | Resolved version | Why                                                                           |
| ----------------------------- | ---------------- | ----------------------------------------------------------------------------- |
| `@next/third-parties`         | 16.5.1           | Google Analytics 4 script in the root layout.                                 |
| `@radix-ui/react-label`       | 2.1.20           | Accessible form labels (`ui/label`).                                          |
| `@radix-ui/react-progress`    | 1.2.4            | Course and exam progress bars (`ui/progress`).                                |
| `@radix-ui/react-radio-group` | 1.5.4            | Answer choices in quizzes and exams (`ui/radio-group`).                       |
| `@radix-ui/react-scroll-area` | 1.4.3            | Scrollable lesson lists (`ui/scroll-area`).                                   |
| `@radix-ui/react-select`      | 2.4.4            | Grade, subject and filter selects (`ui/select`).                              |
| `@radix-ui/react-separator`   | 1.2.3            | Dividers (`ui/separator`).                                                    |
| `@radix-ui/react-slot`        | 1.5.3            | `asChild` composition for buttons and badges.                                 |
| `bcryptjs`                    | 3.0.3            | Hashes and checks member passwords (`src/server/members.ts`).                 |
| `class-variance-authority`    | 0.7.1            | Component variants (`Button`, `Badge`).                                       |
| `clsx`                        | 2.1.1            | Conditional class names (inside `cn()`).                                      |
| `jose`                        | 6.3.1            | Signs and verifies members' session tokens (`src/server/http.ts`).            |
| `lucide-react`                | 1.91.0           | Icon set.                                                                     |
| `motion`                      | 15.0.2           | Entrance and list animations (`motion/react`, tokens in `src/lib/motion.ts`). |
| `next`                        | 16.5.1           | App Router framework, standalone build for Docker.                            |
| `nodemailer`                  | 10.6.6           | E-mails to the teacher: report requests, contact messages, new members.       |
| `pdfkit`                      | 0.21.0           | Draws the exam report and the printable quiz and exam PDFs.                   |
| `postgres`                    | 4.3.0            | The database client (`src/server/db`).                                        |
| `react`                       | 19.3.1           | UI runtime.                                                                   |
| `react-dom`                   | 19.3.1           | React renderer for the browser and server.                                    |
| `server-only`                 | 0.0.1            | Keeps server modules out of client bundles.                                   |
| `sharp`                       | 0.35.6           | Reads image sizes on upload and rasterises SVG and WebP for PDFs.             |
| `sonner`                      | 2.0.8            | Toast messages.                                                               |
| `tailwind-merge`              | 3.7.3            | Merges conflicting Tailwind classes (inside `cn()`).                          |
| `zustand`                     | 5.1.0            | Client state: the signed-in user and JWT (`auth-store`).                      |

## Development dependencies

| Package                      | Resolved version | Why                                                                             |
| ---------------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `@biomejs/biome`             | 2.6.11           | Lint and format (`pnpm lint`, `pnpm lint:check` in CI and the pre-commit hook). |
| `@tailwindcss/postcss`       | 4.2.2            | Tailwind CSS 4 PostCSS plugin.                                                  |
| `@types/node`                | 26.6.6           | Node.js types for route handlers, `next.config.ts` and scripts.                 |
| `@types/nodemailer`          | 8.0.2            | Types for nodemailer.                                                           |
| `@types/pdfkit`              | 0.17.7           | Types for PDFKit.                                                               |
| `@types/react`               | 19.2.14          | React types.                                                                    |
| `@types/react-dom`           | 19.2.3           | React DOM types.                                                                |
| `@typescript/native-preview` | 7.0.2            | Alias of `typescript@7` (the TypeScript 7 setup named in the README).           |
| `husky`                      | 9.1.7            | Git hooks (runs lint-staged before each commit).                                |
| `lint-staged`                | 17.7.0           | Runs Biome on staged files only.                                                |
| `postcss`                    | 8.5.35           | CSS pipeline for Tailwind.                                                      |
| `tailwindcss`                | 4.2.2            | Utility CSS; tokens live in `src/app/globals.css`.                              |
| `typescript`                 | 7.0.2            | Type checking (`pnpm typecheck`) and Next.js's build-time type check.           |

`^4`, `^19` and `^26` are open ranges: `ncu -u` leaves them alone because the newest major already matches, so the lockfile decides the installed version.

## Update 2026-12-13

`ncu -u`, then `pnpm install`. Patch and minor versions only; no major versions were available.

| Package                       | Before | After  |
| ----------------------------- | ------ | ------ |
| `@biomejs/biome`              | 2.6.10 | 2.6.11 |
| `@next/third-parties`         | 16.5.0 | 16.5.1 |
| `@radix-ui/react-label`       | 2.1.17 | 2.1.20 |
| `@radix-ui/react-progress`    | 1.2.1  | 1.2.4  |
| `@radix-ui/react-radio-group` | 1.5.1  | 1.5.4  |
| `@radix-ui/react-scroll-area` | 1.4.0  | 1.4.3  |
| `@radix-ui/react-select`      | 2.4.1  | 2.4.4  |
| `@radix-ui/react-separator`   | 1.2.0  | 1.2.3  |
| `@radix-ui/react-slot`        | 1.5.0  | 1.5.3  |
| `jose`                        | 6.3.0  | 6.3.1  |
| `lint-staged`                 | 17.6.3 | 17.7.0 |
| `lucide-react`                | 1.87.0 | 1.91.0 |
| `motion`                      | 15.0.0 | 15.0.2 |
| `next`                        | 16.5.0 | 16.5.1 |
| `nodemailer`                  | 10.6.4 | 10.6.6 |
| `postcss`                     | 8.5.34 | 8.5.35 |
| `postgres`                    | 4.2.0  | 4.3.0  |

- `@strapi/blocks-react-renderer` was removed the same day: `rich-text-renderer.tsx` renders the blocks itself.
- `pnpm install` added Biome 2.6.11 to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`; `biome.json` points at the 2.6.11 schema.
- No code changes were needed for the upgrades. `pnpm run lint` reformatted a few files and one template-literal suggestion in a skill script was applied by hand.
- Checks after the update: `pnpm run lint:check` (no issues), `pnpm run typecheck`, `pnpm run build` (all routes build).
- On a computer whose antivirus inspects HTTPS, `next build` cannot download the Google fonts ("issue establishing a connection"). Set `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` for the build there; CI and Vercel do not need it.

## Update 2026-12-01

`ncu -u`, then `pnpm install`. No major versions were available.

| Package                 | Before  | After   |
| ----------------------- | ------- | ------- |
| `lucide-react`          | 1.84.0  | 1.85.0  |
| `tailwind-merge`        | 3.7.1   | 3.7.2   |
| pnpm (`packageManager`) | 12.23.0 | 12.25.1 |

- pnpm's minimum release age policy blocked the two fresh releases, so `pnpm install` added `lucide-react@1.85.0` and `tailwind-merge@3.7.2` to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.
- No code changes were needed for the upgrades. `pnpm run lint` then reported five warnings and one info; all are fixed:
  - **JSON-LD escape (security).** `src/components/shared/json-ld.tsx` has replaced `<` with itself since `387475f` (the Unicode escape had been lost), so CMS text containing `</script>` could end the JSON-LD script tag early. It writes `\u003c` again (the escaped form of `<`, U+003C). Biome's `noUselessStringRaw` is what caught it.
  - **CSS specificity order** in `src/app/globals.css` (`.heading-anchor` hover/focus rules split, `figcaption a` moved above the body-link rules) and in `chatbot-briefing/01-ketalearn-project-brief.html` (`nav a` and `.footer p` moved up, the print rule's `!important` replaced by a more specific selector). No visual change.
- Checks after the update: `pnpm run lint:check` (no issues), `pnpm run typecheck`, `pnpm run build` (all routes build).

## How to update

```powershell
ncu -u                 # newest versions into package.json
pnpm install           # updates pnpm-lock.yaml; may add fresh releases to minimumReleaseAgeExclude
pnpm run lint          # Biome with fixes, then fix any remaining warnings by hand
pnpm run lint:check    # what CI runs
pnpm run typecheck
pnpm run build
```

Read the release notes of every major bump before installing it. Keep `next` and `@next/third-parties` on the same version, and update this file afterwards.
