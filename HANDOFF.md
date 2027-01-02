# Handoff

Static Astro site for gowthamsundar.com: a short home page at `/` and the MIRA research notes as one long article at `/mira/`.

## Run it

```sh
nvm use               # Node 22, from .nvmrc
npm ci
npm run dev           # http://localhost:4321
npm run build         # static output in dist/
npm run numbers       # draft numbers: follow numbers.yaml into the MIRA repo at the locked commit
npm run lint:content  # content rules (layers, findings keys)
npm run check         # lint + build + headless browser test of every page, mode and theme
```

`npm run check` needs a browser once: `npx playwright install chromium`, or point it at Chrome with
`CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run check`.

## Deploy (Cloudflare Pages)

Build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION=22`. Nothing else is needed: no server, no analytics, no external requests except the fonts bundled from npm.

## Where things live

| what | where |
|---|---|
| article text | `src/content/mira/<part>/<chapter>.md` (one file per chapter; all render into `/mira/`, sorted by `order`) |
| the draft at `/mira/dev/` | text in `src/content/mira-dev/` (one file per section), page in `src/pages/mira/dev/index.astro`, its own references in `src/data/refs-dev.bib` and its numbers in `src/data/numbers.yaml`. Not linked from the site and marked noindex, but public once pushed |
| the article page | `src/pages/mira/index.astro` (parts, chapter headings, contents rail) |
| home page text | `src/content/home.md` |
| which layer shows in which mode | `src/lib/layers.mjs` (the only place) |
| numbers the prose may print | `src/data/findings.yaml`, cited as `:f[27.validator]` |
| numbers the draft may print | `src/data/numbers.yaml` holds pointers, never values. After editing it run `npm run numbers` and commit `numbers.generated.json` too. To move to newer results: `npm run numbers -- --bump latest`, read the list, then add `--write`. Restart `npm run dev` to see new values |
| references | `src/data/refs.bib`, cited as `:cite[amari2016]` |
| references for the draft | `src/data/refs-dev.bib`, cited as `:cite[key]` or `:cite[key1,key2]`. They print as [1], [2, 3] in order of first use, and the list at the end builds itself. Never type a number by hand |
| figures | `src/figures/`, registered by name in `src/figures/registry.ts` |
| colors, type | `src/styles/tokens.css`; layout in `base.css`, layers in `layers.css`, figure chrome in `figures.css` |
| mode switch, shortcuts (1 2 3, M, T, L, D, ?), theme | `src/scripts/modes.ts` |
| minimap (left edge; flat along the top on phones) | `src/scripts/minimap.ts`, `src/styles/minimap.css` |
| paragraph links, highlight on arrival, address bar follows you, resume, [ ] keys | `src/scripts/anchors.ts` |
| floating dock (modes and theme) | `src/components/Dock.astro`, `src/styles/dock.css` |
| progress bar, contents rail, scroll spy, exact anchor landing | `src/scripts/chrome.ts` |
| old per-page URLs | `public/_redirects` (301 to `/mira/#<chapter>`) |
| figure mounting | `src/scripts/figures-mount.ts` |

## How to add a chapter

1. Create `src/content/mira/<part>/<name>.md` with frontmatter: `title`, `part` (consecutive chapters with the same part form one Part), `order` (sorts the whole article), `summary`, `status` (`draft`, `ready`, `waits-on-phase20`) and `kind` (`result`, `concept`, `reference`, `overview`).
2. The chapter's own anchor is `#<name>`. Each `## Heading {#id}` starts an idea and renders as a section heading with anchor `#<name>-<id>`. Write layers inside it as `:::name ... :::`; each gets `#<name>-<id>--<layer>`. Links written as `/mira/<part>/<name>/#<id>` are rewritten to the in-page anchor at build time.
3. `kind: result` pages must have `rigorous`, `claim`, `test`, `rivals`, and `results` or `pending`. `kind: concept` pages need `rigorous`. Run `npm run lint:content`.

Layer order within an idea: eli5-context, eli5, intuition, rigorous, claim, formula, figure/visual, test, test-eli5, rivals, results, results-eli5, ruled-out, prereg, meaning, chain, other.

## How to add a figure

1. Write `src/figures/<name>.ts` exporting `mount(stage)` that returns `{ redraw, destroy, pause?, resume? }`. Read colors with `palette()` at draw time so both themes work; `redraw` is called on theme change. The kit in `src/figures/core.ts`: `onWidth` (re-lay out on resize), `tween` and `frameLoop` (requestAnimationFrame only, respect reduced motion), `seg`, `slider`, `playButton`, `hiDpiCanvas`. 3D figures use `view3d.ts`; the triangle and sphere of spreads use `triangle.ts` and `octant.ts`.
2. Add one line to `src/figures/registry.ts`. One module can serve several names with different views (see `spread`, `triangle`, `agreement`).
3. Use it in a page: `::fig{name="<name>" layer="figure" caption="..."}` (use `layer="visual"` for a plain-language picture).

A figure mounts only while it is on screen and its layer is visible in the current mode.

## How to change a layer's modes

Edit its `modes` list in `src/lib/layers.mjs`. Nothing else changes.

## Writing rules the lint enforces

British spellings give a warning. No words are banned. A `pending` layer must not cite a number from `findings.yaml` and must say what is registered (mention Phase 20, P-20-n or "registered"). Registered parameters (671 strings, 10,000 draws) are allowed there; results are not.

## Decisions made in this build

- **Which numbers print.** Only results the 1,024-token SFT bug cannot touch print numbers, each from `src/data/findings.yaml` with its source file:
  - findings 8, 17, 19, 23, 27, 29, and the checker's ASTRAL score (17/34), which uses no model;
  - judge-only results on robot-lab data: Phase 17's information bound (R-f) and best-of-n (R-g), and Phases 18B, 18D, 18H. `PHASE20_FINDINGS_AUDIT.md` marks the information bound U and classifies only S1–S7, 18A and 18E among Phase 18 results, so these use no affected model. Confirm you agree;
  - Phase 20's Gate R numbers for the corrected SFT models;
  - finding 4, labeled "old models" wherever it appears.
- **Floating dock.** Reading modes and theme live in a small glass dock on the right edge (bottom on phones). Its pill and sun/moon are driven by `html[data-mode]` and `html[data-theme]` in CSS, with a `linear()` spring; the theme cross-fades with a view transition where supported. Research behind this and the next steps: `claude/SITE_DESIGN_RESEARCH.md` in the claude.ai project.
- **One page, light by default.** The site is one article with a contents rail (a drawer under 1200 px), a reading-progress hairline and scroll spy. Light theme unless the reader picks dark (T); the system setting is not followed. Type is Source Serif 4 (text) and Inter (interface), both variable and self-hosted, the two text faces preloaded.
- **Figures rewritten from scratch** (19 figures from 13 modules and four shared helpers, 67 KB of minified JS for the whole site, each figure loaded only when first on screen): SVG at true pixel size or high-DPI canvas, eased tweens and requestAnimationFrame loops that stop off screen, no three.js. The slide-deck and Amari ports were removed. Figures that only re-drew a slide (checker maps, ranker trade-off, rank cube, five properties, and similar) were dropped rather than ported; the prose around them stands on its own.
- **Figure data.** Base's BaLiBO₃ spread (231 answers) is real. Best-of-n is generated from `results/phase17/rg_goodhart_curve.json` in the MIRA repo. Agreement and information numbers match `findings.yaml`. Scores, data spreads and judges in the teaching figures (tilt, mixture, flows, triangle, valid, cover, orbits, gdpo) are illustrative, and the captions say so.
- **Headings never stand alone.** A section heading whose content is all hidden in the current reading mode is hidden too (`tidyHeadings` in `modes.ts`).
- **Chapter order follows the main talk:** spread → simplex → sphere → tilt → pour, so the RL and SFT chapters can derive their flows on geometry already built. Each judge has its own chapter.
- **Derivations, not statements.** Every central equation is reached by a short derivation (Gibbs for the tilt, natural gradient for both flows, the Fisher ruler, HodgeRank), taken from the main talk and checked against the Amari explainer.
- **Mechanism page corrected** to Phase 19's actual method: Block E is adapter swapping (activation patching is the secondary check), and R(k) follows F1 exactly (L* = L80, directions fit on half the targets, tested on the other half).
- `meaning-eli5` from the spec is `meaning` (it shows in Balanced, so it is not an ELI5 layer).

## Verified

- `npm run lint:content` (0 errors, 0 warnings); `npm run check` (both pages × 3 modes × 2 themes, every figure mounted and redrawn in both themes, shortcuts, persistence, no console or KaTeX errors, no sideways scroll at 360 px).
- Every contents link and every direct `/mira/#chapter` URL lands its heading exactly under the top bar, after figures mount.
- Local load: first paint about 0.2 s; the article HTML is 137 KB gzipped (mostly KaTeX markup).
- Display math fits the desktop column; on phones long derivations scroll inside their box.

## Not finished

- **Phase 20 pass.** When `docs/phases/PHASE20_RESULTS.md` reports, add `p20-*` entries to `findings.yaml`. Then replace each `:::pending` block that names P-20-1 to P-20-5 with `results`, `results-eli5`, `ruled-out` and `prereg` layers, on these pages:
  - theory/tilt, theory/pour;
  - experiments/design, mechanism/where;
  - judges/space, judges/ranker, judges/comparator;
  - audit/five-properties, setup/reward (capacity);
  - the overview.
- **Withheld but recomputable:** the comparator's loop share on model-written recipes (5.2% in the old deck) and the report card's strength, direction and reach cells. They need the Phase 17 recipe universe rebuilt from corrected models.
- **Content pass.** Deferred by request. Some chapters lean on prose where a slide figure used to be (checker, ranker, comparator, holes); decide which deserve a new figure.
- **Check against the sources:**
  - the title of Lee et al. 2025 in `refs.bib` (only the journal reference was available);
  - the arXiv number for RL's Razor (left out);
  - first names for Zhu et al. 2025 (left out).
- **Home page:** the CV link is a placeholder in `src/content/home.md`.
