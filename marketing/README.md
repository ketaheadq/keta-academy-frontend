# marketing/

Brand and promotion material. Nothing here is part of the site: Docker, Vercel, Biome and
TypeScript never see this folder (see `.dockerignore`, `.vercelignore`, `biome.json`,
`tsconfig.json`). Written marketing documents stay in `docs/pazarlama/`.

| Folder | Holds |
| --- | --- |
| `brand-kit/` | Logos, colours, fonts, motifs, social templates. Built by `pnpm build:keta` in the `brandkit-mastermind` repository (output in its `kits/`), then copied here whole. Don't edit by hand. |
| `ads/<yyyy-mm>-<audience>-<length>/` | One folder per ad: its source, the render script and a README. Rendered videos go to `renders/`, which git ignores. |

Every ad must follow the claims rules in `../../marketing-mastermind/projects/ketalearn/profile.md` and the brand rules in `brand-kit/README.md`.
