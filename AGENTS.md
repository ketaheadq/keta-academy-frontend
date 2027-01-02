<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## What is production code

Only `src/`, `public/`, `assets/` and the root config files are built, linted and type-checked: `.dockerignore`, `biome.json` and `tsconfig.json` list them, and anything else stays out unless added there on purpose. Brand kit and ad sources live in `marketing/` (see its README); written docs in `docs/`; one-off tooling in `scripts/`.

## Caching and deploying

Pages are cached for up to 30 days and refreshed by saves, because Vercel meters every write to its cache. Before adding a `revalidate`, a cached read or a new way to write content, read the comments in `src/lib/content-cache.ts` and `src/server/content/refresh.ts`.

Vercel builds a push to `main` only when a commit in it has `[deploy]` in its message (BACKEND.md, "Deploying"). Leave it out of ordinary commits. When the user wants the work live, put it in the last commit's message; when they push without it, tell them nothing was deployed.

## Marketing

Before changing anything a visitor reads or fills in (page text, prices, programme cards, forms, consent boxes, e-mails, notifications, metadata), read the "Positioning and claims rules" section of `../content/mm-profile.md`: who the product is for and what may and may not be said. That file is a copy of `../../marketing-mastermind/projects/ketalearn/profile.md`, kept outside git; the original stays the source, so refresh the copy when it changes. The marketing documents in this repo are in `docs/pazarlama/` and `marketing/`. The full roadmap is `../../marketing-mastermind/projects/ketalearn/roadmap.md`: open it only for the entry a task needs, and never copy a rival's name out of it.
