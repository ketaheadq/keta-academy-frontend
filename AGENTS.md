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

## Marketing brief

Before changing anything a visitor reads or fills in (page text, prices, programme cards, forms, consent boxes, e-mails, notifications, metadata), read [docs/pazarlama/marketing-brief.md](docs/pazarlama/marketing-brief.md): who the product is for, what may and may not be said, the product ideas that are waiting, and what never to do. It is generated from the marketing-mastermind repo by `node scripts/brief.mjs ketalearn`; never edit it here. The full roadmap is `../../marketing-mastermind/projects/ketalearn/roadmap.md`: open it only for the entry a task needs, and never copy a rival's name out of it.
