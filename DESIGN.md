# Design — KetaLearn web

The visual language of ketalearn.cloud, palette **"Gece Mavisi"** (night blue). The mobile app
(`../expo`, see its `DESIGN.md`) ports the same system to React Native; this repo is the
reference. Change the design here first, then port it.

All user-facing copy is Turkish. Terms follow [GLOSSARY.md](GLOSSARY.md).

## Principles

- **Calm and readable.** Cool paper backgrounds, plain cards, one soft shadow. The ambient
  aurora, lab grid and neon glows of the previous palette are switched off (their tokens are
  kept at zero, see "Legacy effects").
- **Blue acts, amber highlights.** Primary blue for actions, links, focus and the active
  state. Amber for highlights only (badges, the status dot, an emphasised number, the
  gradient lead-in of labels). Never an amber button.
- **Ink for emphasis.** Hero blocks, the parents' section and the footer use the always-dark
  `.console` panel in both themes.
- **Subjects carry color.** Course covers and chips are colored by subject (`subjectColor()`).
- **Content first.** Page headers are deliberately small so content starts above the fold.
- **Accessible by default.** WCAG AA contrast, visible focus rings, a skip link, reduced motion
  honoured everywhere.

## Where the tokens live

| File                       | Holds                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/globals.css`      | Tailwind v4 `@theme` tokens, the `.dark` overrides, effect tokens, keyframes and every custom utility (`.eyebrow`, `.console`, …) |
| `src/app/layout.tsx`       | Font loading (`next/font/google`)                                                                                                 |
| `src/lib/motion.ts`        | Motion durations, easings and variants for `motion/react`                                                                         |
| `src/lib/subject-style.ts` | Subject colors and grade helpers                                                                                                  |

The mobile copies are `../expo/src/global.css` and `../expo/src/lib/theme.ts`.

## Color

### Brand constants

Historical names are kept on purpose; renaming them would touch every component.

| Token      | Hex                        | Meaning                                        |
| ---------- | -------------------------- | ---------------------------------------------- |
| `ink`      | `#0f172a`                  | Near-black navy: console panels, text on amber |
| `bone`     | `#f7f8fc`                  | Cool paper: text on ink                        |
| `lime`     | `#f5a524` (dark `#fbbf24`) | **Amber** highlight                            |
| `electric` | `#2952e3` (dark `#8fa8ff`) | Link and label blue                            |
| `coral`    | `#f5a524` (dark `#fbbf24`) | Alias of amber on the web                      |

### Semantic tokens

Style with semantic tokens (`bg-card`, `text-muted-foreground`), never raw hex.

| Token                         | Light                                                 | Dark                                                  |
| ----------------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| `background`                  | `#f7f8fc`                                             | `#0b1120`                                             |
| `foreground`                  | `#0f172a`                                             | `#e2e8f0`                                             |
| `card`                        | `#ffffff`                                             | `#111a2e`                                             |
| `popover`                     | `#ffffff`                                             | `#16213a`                                             |
| `primary` / `-foreground`     | `#2952e3` / `#ffffff`                                 | `#6b8cff` / `#0b1120`                                 |
| `secondary` / `-foreground`   | `#eef1f7` / `#1e293b`                                 | `#1e293b` / `#cbd5e1`                                 |
| `muted` / `-foreground`       | `#eef1f7` / `#5b6478`                                 | `#16213a` / `#94a3b8`                                 |
| `accent` / `-foreground`      | `#f5a524` / `#0f172a`                                 | `#fbbf24` / `#0f172a`                                 |
| `destructive` / `-foreground` | `#c4321f` / `#ffffff`                                 | `#ff8a78` / `#0f172a`                                 |
| `border`                      | `#d8deea`                                             | `#2b3955`                                             |
| `input`                       | `#b9c2d4`                                             | `#3b4b6e`                                             |
| `ring`                        | `#2952e3`                                             | `#8fa8ff`                                             |
| `chart-1…5`                   | `#2952e3`, `#f5a524`, `#0f172a`, `#8792a8`, `#e8eeff` | `#6b8cff`, `#fbbf24`, `#e2e8f0`, `#8792a8`, `#243049` |
| `sidebar-*`                   | white surface, blue primary                           | `#0d1526` surface, `#8fa8ff` primary                  |

Text on `accent` is always ink. Text on `primary` and `destructive` uses its `-foreground`.

### Effect tokens (`:root` / `.dark`)

| Token                                       | Use                                                                                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--shadow-float`                            | The one card shadow: `0 1px 2px rgb(15 23 42/.04), 0 16px 40px -28px rgb(15 23 42/.28)` (dark: inset hairline + deep black drop) |
| `--hairline`, `--hairline-strong`           | Border colors for glass surfaces and outlines                                                                                    |
| `--surface-glass`, `--surface-glass-strong` | Translucent card fills used by `.glass`                                                                                          |
| `--glow-electric`, `--glow-lime`            | Soft colored shadow under primary buttons                                                                                        |
| `--holo-gradient`                           | Now a flat blue; kept so `.text-holo` still works                                                                                |

### Subject colors

From `subjectColor()`; white text on every one reaches 4.5:1.

| Subject                 | Hex                             |
| ----------------------- | ------------------------------- |
| Matematik, Geometri     | `#364FC7`                       |
| Fen                     | `#0B7285`                       |
| Kimya                   | `#C2410C`                       |
| Biyoloji                | `#2B7A3B`                       |
| Fizik                   | `#5F3DC4`                       |
| İngilizce / yabancı dil | `#A61E4D`                       |
| Türkçe, Edebiyat        | `#9C36B5`                       |
| Tarih, Sosyal, İnkılap  | `#8F5B00`                       |
| Coğrafya                | `#1864AB`                       |
| Unknown subject         | hashed into the first six above |

## Typography

| Family                        | Variable         | Class                              | Use                                |
| ----------------------------- | ---------------- | ---------------------------------- | ---------------------------------- |
| Manrope                       | `--font-manrope` | `font-sans` (default), `font-mono` | Body, UI, small labels             |
| Plus Jakarta Sans 600/700/800 | `--font-jakarta` | `font-display`                     | Headings, card titles, big numbers |

Both load with the `latin-ext` subset for Turkish letters (ğ, ş, ı, İ). `font-mono` is
deliberately a sans face: there are no monospace labels.

| Role                        | Style                                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Hero title                  | `.display-title` — `clamp(1.85rem, 5.6vw, 4.4rem)`, leading 1, weight 600, tracking −0.045em, balanced                     |
| Page title (`PageHeader`)   | `font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-tight`                                        |
| Section title               | `.section-title` — `clamp(1.45rem, 2.8vw, 2.2rem)`, leading 1.08, tracking −0.035em                                        |
| Card title (`CardTitle`)    | `font-display font-semibold leading-tight tracking-[-0.02em]`                                                              |
| Lead / description          | `text-base sm:text-lg text-muted-foreground leading-relaxed text-pretty`                                                   |
| Body                        | `text-base`                                                                                                                |
| Eyebrow                     | `.eyebrow` — `text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground`, with a blue→amber 1px lead-in line |
| Buttons                     | `text-sm font-semibold tracking-[-0.01em]`                                                                                 |
| Long-form (blog, CMS pages) | `.blog-content` — styled headings, lists, blockquotes, tables, code and media                                              |

## Shape, spacing, layout

Radii (`@theme`): `sm` 6px, `md` 10px, `lg` 14px, `xl` 18px, `2xl` 24px, `3xl` 32px.

| Radius                        | Use                                 |
| ----------------------------- | ----------------------------------- |
| `rounded-full`                | Buttons, badges, chips, pills       |
| `rounded-lg` / `rounded-xl`   | Inputs, dropdown items, small cards |
| `rounded-2xl` / `rounded-3xl` | Cards, console panels, hero blocks  |

Layout: content sits in `main` with `max-w-[1440px]`, padding `px-4 sm:px-6 lg:px-10`,
`pt-6 sm:pt-8 pb-16`. Spacing follows the Tailwind 4px scale. Breakpoints are Tailwind
defaults; the desktop navigation appears at `lg`.

Cards: `bg-card` + `border` + `--shadow-float`. `.bg-card` gets the frosted backdrop
automatically (see `@layer components`).

## Components

Primitives are [shadcn/ui](https://ui.shadcn.com) (Radix) in `src/components/ui/`, restyled.

### Button (`ui/button.tsx`)

Pill-shaped (`rounded-full`), lifts `-0.5` on hover, presses to `scale-[0.98]`, carries the
`.sheen` sweep, focus ring `ring-[3px] ring-ring/40`.

| Variant       | Look                                  | Use                                   |
| ------------- | ------------------------------------- | ------------------------------------- |
| `default`     | Blue, soft blue shadow                | Ordinary actions                      |
| `glow`        | Blue, stronger shadow                 | The one main call to action on a page |
| `outline`     | Card fill, border turns blue on hover | Secondary actions                     |
| `secondary`   | Muted fill, turns amber on hover      | Tertiary actions, filters             |
| `ghost`       | No fill until hover                   | Toolbar and icon actions              |
| `destructive` | Red                                   | Deleting, leaving an exam             |
| `link`        | Blue text, underline on hover         | Inline actions                        |

Sizes: `sm` h-9, `default` h-10, `lg` h-12, `icon` 40×40.

### Other building blocks

| Component                                                                            | Where                                             | Purpose                                                 |
| ------------------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------- |
| `PageHeader`, `SectionHeader`                                                        | `shared/page-header.tsx`                          | Top of inner pages; section titles with optional action |
| `Card*`                                                                              | `ui/card.tsx`                                     | Card shell                                              |
| `Badge`                                                                              | `ui/badge.tsx`                                    | Chips and status labels                                 |
| `CourseCard`, `BlogCard`, `VideoCard`, `AdmissionScoreCard`, `ExpandableContentCard` | `shared/cards/`                                   | Listing cards                                           |
| `DynamicGrid`, `CourseGridWrapper`, `VideoGrid`, `AdmissionGrid`                     | `shared/grids/`                                   | Responsive listing grids                                |
| Loading skeletons                                                                    | `shared/loading-skeletons.tsx`, `ui/skeleton.tsx` | Placeholders in the shape of each layout                |
| `NavigationSkeleton`, `routeSkeleton`                                                | `layout/`, `shared/route-skeletons.tsx`           | The next page's skeleton while it loads                 |
| Admin skeletons                                                                      | `admin/admin-skeletons.tsx`                       | Placeholders for the panel's `loading.tsx` files        |
| `Reveal`, `RevealGroup`, `RevealItem`                                                | `motion/reveal.tsx`                               | Entrance animation                                      |
| `MeterBar`                                                                           | `motion/meter-bar.tsx`                            | Animated progress/score bar                             |
| `PointerSpotlight`                                                                   | `motion/pointer-spotlight.tsx`                    | Writes `--mx/--my` for `.spotlight` cards               |
| `BrandMark`                                                                          | `ui/brand-mark.tsx`                               | The blue "K" mark                                       |
| `ThemeToggle`                                                                        | `theme/theme-toggle.tsx`                          | Light/dark switch                                       |
| `Toaster` (sonner)                                                                   | `ui/sonner.tsx`                                   | Toast messages                                          |
| `CookieConsent`                                                                      | `shared/feedback/cookie-consent.tsx`              | Cookie corner card, preferences                         |
| `JsonLd`                                                                             | `shared/json-ld.tsx`                              | Structured data                                         |

### CSS utilities (`globals.css`)

| Class                                           | Purpose                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `.console`                                      | Always-dark ink panel with a faint blue light top-right and amber bottom-left (host must be positioned) |
| `.holo-edge`, `.holo-edge-hover`                | 1px ring around a card; spins on hover where motion is allowed                                          |
| `.glass`, `.glass-strong`, `.glass-dark`        | Frosted translucent surfaces (navbar, overlays)                                                         |
| `.spotlight`, `.interactive-card`               | Pointer-tracked soft light; `.interactive-card` also lifts on hover                                     |
| `.accent-link`                                  | Link whose blue→amber underline draws in on hover/focus                                                 |
| `.dropdown-item`                                | Menu item that indents and shows an amber dot on hover                                                  |
| `.sheen`                                        | Diagonal light sweep on hover                                                                           |
| `.signal-dot`                                   | Pulsing amber status dot                                                                                |
| `.skeleton-shimmer`                             | Loading shimmer; runs across a row in `--card` order                                                    |
| `.skeleton-in`, `.after-skeleton`               | A skeleton that waits 0.12s before it shows; the fade of the content that replaces it                   |
| `.skeleton-host`                                | Gives its direct children the `.after-skeleton` fade (admin content area)                               |
| `.text-holo`, `.text-holo-console`              | Gradient text (on paper / on console)                                                                   |
| `.marquee-mask`, `.no-scrollbar`, `.hairline-x` | Layout helpers                                                                                          |
| `.site-header`                                  | Frosted sticky header; its hairline and soft shadow fade in over the first 72px of scroll               |
| `.hero-wash`                                    | Faint blue light behind the home hero, masked at every edge (host must be positioned and isolated)      |
| `.meter-fill`                                   | Fill animation for bars                                                                                 |

### Navigation

- Header (`layout/navbar.tsx`): logo, the menu right after it, then search, account and theme
  on the right. Menu items are pills; the current page gets `aria-current="page"` and a light
  blue fill (`navItemClass` in `lib/navbar-page-links.ts`, which also lists the paths that
  belong to each item).
- The Blog menu (`layout/desktop-dropdown.tsx`) is a two-column panel: the four newest posts
  with cover, age ("Bugün", "Dün", `PostAge`) and topic on the left, the topics with their post
  counts on the right, "Tüm yazılar" with the total underneath. A category without posts keeps
  the plain narrow list. On phones the same three groups sit under the Blog row.
- Search in the header is `SiteSearch size="nav"`. Between `lg` and `xl` it shrinks to its
  icon and opens over the menu while focused. "/" focuses it from anywhere (`SearchHotkey`).
- Mobile menu: the same items with the current page marked, then sign-in and sign-up side
  by side, then SSS and İletişim.
- Footer: CTA band, then brand with a one-line description and four link columns (two
  columns on phones).

## Motion

Tokens in `src/lib/motion.ts` for `motion/react`:

- Easing: `EASE_OUT` `[0.16, 1, 0.3, 1]` for entrances, `EASE_IN` `[0.4, 0, 1, 1]` for exits only.
- Duration: `fast` 0.18s, `base` 0.28s, `slow` 0.45s. Exits are always shorter than entrances.
- Distances stay under 20px, scale changes under 4%: elements settle, they don't fly.
- Variants: `dropdownDown` (panels opening below their trigger), `slideQuestion(direction)` (exam
  question cards).

CSS animations: `animate-rise` (0.55s), `animate-signal` (2.4s), `animate-marquee`,
`animate-float`, `animate-orbit`, `skeleton-pulse`. Scroll reveals use `.reveal`,
`.reveal-fade`, `.reveal-scale` inside `@media (prefers-reduced-motion: no-preference)`.

`MotionProvider` wraps the app in `MotionConfig reducedMotion="user"` (and `LazyMotion`); CSS effects are disabled under
`prefers-reduced-motion: reduce`. Animate `opacity` and `transform` only; the
exception is the blog's lead story, which folds its `height` away when a filter is chosen. No WebGL.

### Loading skeletons

- **Public pages have no `loading.tsx`.** React would put a skeleton in the HTML and the page's text
  in a hidden block, which crawlers that run no scripts never read. Only pages that are not indexed
  may have one (`/giris`, the parent report, the admin panel).
- Instead, `NavigationSkeleton` covers the old page with the next page's skeleton when a link takes
  longer than 120ms. It fades out while the new page plays its own entrance. Back and forward never
  show it. A new public route needs a line in `ROUTES` (`shared/route-skeletons.tsx`).
- A skeleton copies the layout it stands for, and its cards carry the same `--card` index as
  `CardReveal`, so the shimmer runs in the order the cards enter.
- In the admin panel, a page with child routes sits in a route group with its `loading.tsx`
  (`(genel)`, `(liste)`, `(profil)`), so its skeleton doesn't flash before a child's.

## Theming

- `.dark` class on `<html>`, toggled by `ThemeProvider` (`components/theme/`). The choice is
  stored in `localStorage["keta-theme"]`; without one, `prefers-color-scheme` decides.
- An inline script sets the class before first paint, so the wrong theme never flashes.
- Dark mode comes from token overrides in `.dark`, not from `dark:` variants. Use tokens and
  both themes work; reach for `dark:` only for a one-off fix.

## Accessibility

- Skip link to `#main-content` (amber, appears on focus).
- `lang="tr"` on `<html>`.
- Every interactive element shows `focus-visible` rings; don't remove outlines.
- Icon-only buttons need `aria-label` in Turkish.
- Contrast AA in both themes; check new colors before adding them.
- Respect reduced motion (see Motion).

## Icons and imagery

- Icons: `lucide-react` only; subject/course mappings in `src/lib/icons.ts`. Brand logos
  (Google, WhatsApp, social) in `ui/brand-icons.tsx`.
- Images: `next/image` with uploaded files (Cloudinary or `/uploads/*`). Course covers fall
  back to the subject color when there is no photo.

## Legacy effects

The previous neon palette left tokens and classes that now render as nothing or as plain
blue: `--aurora-strength: 0`, `--grid-line: transparent`, `.grid-bg`, `.scanline`,
`.hud-corners`, `.glow-lime`, the `aurora-drift`/`scan`/`orbit` keyframes. Don't build new
UI on them; remove them when a page no longer uses them.

## Changing the design

1. Edit tokens in `src/app/globals.css` (both `@theme` and `.dark`).
2. Port the change to `../expo/src/global.css` **and** `../expo/src/lib/theme.ts`.
3. If subject colors change, update `src/lib/subject-style.ts` in both repos.
4. Update this file and the mobile `DESIGN.md`.
5. Check light and dark, mobile and desktop widths, and reduced motion.
