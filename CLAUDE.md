# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Runtime is **Bun**. There is no npm/yarn path.

```bash
bun install
bun run dev            # Vite dev server, http://localhost:5173
bun run preview        # serve the built dist/

bunx tsc --noEmit      # typecheck (what CI runs)
bun test               # whole unit suite (every *.test.ts / *.test.tsx, Bun's runner)
bun test src/lib/planGenerator/tss.test.ts     # one file
bun test -t "negative split"                    # one test by name

bun run build          # tsc + workout schema QA + icon check + sitemap + licenses + vite build
                       # + route-meta + prerender-routes (every sitemap URL, FR and EN, no Chrome)
bunx @lhci/cli@0.15.1 autorun   # after a build: the Lighthouse CI run, same budgets as CI

DRY_RUN=1 scripts/release.sh X.Y.Z   # see "Branches and releases"
```

Gates CI runs on every PR, in this order: `bunx tsc --noEmit`, `bun test`,
`bun run check:i18n` (FR/EN namespace parity), `bun run check:translations` (every
optional language complete, `coverage.json` up to date), `bun run check:typography`,
`bun run check:errors` (no silent `catch` in pages, components, hooks),
`bun run check:lang` (language selectors use the registry),
`bun run scripts/generate-wordmark.mjs --check`, `bun run scripts/qa-zone-colors.ts`,
`bun run scripts/qa-workout-schema.ts`. Run those ten before claiming green:
`bun run check` chains them, in that order, and stops at the first failure.
`scripts/qa-zone-audit.ts` also runs but is informational: it exits 0 whatever it
finds, so read its log rather than its exit code.

A second workflow, Lighthouse CI, builds the production bundle and asserts the budgets
of `.lighthouserc.json` (mobile, simulated 4G, median of 3 on `/` and
`/calculators/zones`): CLS exactly 0, FCP, LCP, TBT, script bytes. Every budget change is
argued with measurements in the header of `.github/workflows/lighthouse.yml`; keep doing
that rather than raising a number to get green.

`bun run scripts/qa-workout-schema.ts --file src/data/workouts/vma.json` validates a single
catalogue file. `bun run scripts/site-stats.ts` re-measures the catalogue counts
(never restate a count from memory or from a doc).

CI deliberately skips `prerender`, `generate:og`, `generate:pwa-screenshots`
and the full `build`, because they drive a headless Chrome and cost minutes.

## Branches and releases

`develop` is the working branch and the default one on GitHub: every PR targets it, and
Vercel gives it preview deployments. `main` is production (Vercel deploys it to zoned.run)
and only receives release PRs. Write each user-visible change into `## [Unreleased]` of
`CHANGELOG.md` as it lands. To release: add the FR/EN entry for the version to
`src/data/changelog/data.ts` (and its translation in every `src/data/i18n/<code>/changelog.json`), then from a clean, up-to-date develop run
`scripts/release.sh X.Y.Z` (`DRY_RUN=1` first). It dates the changelog, bumps
`package.json`, runs the CI gates and opens `release/X.Y.Z` -> `main`. Merging that PR is
the release: `release.yml` tags `vX.Y.Z`, publishes the GitHub Release from the CHANGELOG
section and merges main back into develop. Never tag by hand.

## Architecture

Single static React 19 + Vite 8 SPA. **No backend, no accounts, no database.** All user
state lives in `localStorage` (and IndexedDB via `idb-keyval` for heavier blobs). Treat
"add a server call" as out of bounds unless explicitly asked.

**The catalogue is data, not code.** Workouts, plans, weeks, collections, articles,
glossary and science references are versioned JSON/TS under `src/data/`. Adding content
means adding data plus passing the schema validator, not writing components.

Flow to follow when tracing a feature: `src/types/index.ts` (the `WorkoutTemplate` shape)
-> `src/data/workouts/*.json` -> `src/data/workouts/index.ts` (per-shape lazy loaders)
-> `src/hooks/useWorkouts.ts` -> `src/pages/WorkoutDetailPage.tsx`.

Layout:

- `src/pages/` route components, every one lazy loaded through `lazyPage()` in `App.tsx`,
  which also awaits `i18nReady` so no page flashes raw i18n keys.
- `src/lib/` pure helpers, where the real logic lives and where tests sit next to their
  source. Notably `planGenerator/` (phases, volume, pace engines per discipline, audit,
  reschedule, substitution, TSS) and `export/` (FIT, GPX, ICS, PDF, PNG, Strava).
- `src/components/` split by role: `ui/` primitives, `domain/` widgets, `editorial/`,
  `visualization/` (every chart is hand-drawn SVG, there is no charting library),
  `layout/`, `search/`, `share/`, `seo/`.
- `src/styles/` hand-written CSS, `zn-` prefixed, tokens in `src/styles/design/`
  (`colors`, `zones`, `spacing`, `typography`, `fonts`, `motion`, `borders`), one sheet
  per component in `src/styles/components/`. **No Tailwind, no shadcn, no CSS-in-JS.**
  Zone colours are checked against `design/zones.css` by `qa-zone-colors.ts`.
- `src/i18n/locales/{fr,en}/*.json` bilingual namespaces. FR and EN always ship together;
  other registered languages are optional and fall back to English then French.
  `check:i18n` fails on a missing required key. To add one:
  1. Register its code and metadata in `src/i18n/languages.ts`.
  2. Add its UI namespaces under `src/i18n/locales/<code>/`.
  3. Add catalogue overlays under `src/data/i18n/<code>/`.
  4. Add its routes to `vercel.json` (a test fails until they are there).
  5. `bun run report:i18n --write` measures its coverage (share of the French words,
     overall and per area) into `src/i18n/coverage.json`; `build` reruns it. The
     language menu and settings show those figures once a third language exists.
     The same run writes what each language lacks into `public/i18n/missing/<code>/<area>.json`
     (gitignored, not precached), linked from `/contribute?mode=translation`.
  6. Credit its translators with `translators: [<GitHub login>]` in its registry entry.

In an optional language, catalogue text that fell back is marked where it is shown:
`useLocalize()` (`src/components/domain/translate/`) returns the text, its `lang` and a
Translate button that opens a panel preparing a GitHub issue. Without a fallback it returns
nothing extra, so French and English markup stays identical (compare the prerendered HTML).

Discipline model: `Practice` (`road | trail | ultra | triathlon`) sits *above*
modality (`running | cycling | swimming | strength`), it does not replace it.
`practiceFromRaceDistance` in `src/types/practice.ts` is an exhaustive `switch` with no
`default` on purpose, so a new `RaceDistance` breaks `tsc` instead of silently becoming
"road". See `docs/pratiques.md` for decisions already settled there.

## SEO and PWA pipeline

`vite build` emits the SPA; `scripts/generate-route-meta.ts` then writes one static HTML
shell per public URL, because social crawlers never run JS and `vercel.json` would
otherwise hand every URL the same `index.html` with a homepage canonical. `cleanUrls: true`
makes Vercel serve `dist/library.html` for `/library` before the SPA rewrite.
`scripts/prerender-routes.ts`, last step of every `build`, then renders each sitemap URL
in French and English with `react-dom/static` into those files, and the client hydrates
them (`src/main.tsx`).

Hydration rule: on a prerendered page, the first client render must equal the server
one, so `isServerSnapshot()` (`src/prerender/snapshot.ts`) makes hooks start from neutral
values and read storage, the date or the viewport in an effect (`useMediaQuery` answers
false). Whatever then differs by viewport must already be right in the static HTML through
CSS, or it shifts at hydration: the top bar renders both its desktop and its phone version
until the first effect and `topbar.css` picks one, and the home date line keeps its line
while empty. That is what broke Lighthouse (CLS) from 1 November to 24 November 2026.

Share cards are painted, not composed at request time (there is no backend to compose
them). `scripts/generate-og-image.ts` writes the six section cards, and
`scripts/generate-og-workouts.ts` (`bun run generate:og:workouts`, ~9 min of headless
Chrome) writes one per catalogue session into `public/og/workout/<id>.png`, reusing the
same template through its `workout` variant. Both are committed, both are skipped by CI,
and `build:seo:full` runs them. `generate-route-meta.ts` points a workout route at its
card only when the PNG exists and falls back to `og-library.png`, so adding a session
without repainting degrades instead of serving a 404. Those 257 files are in the Workbox
`globIgnores`: only crawlers fetch them, so precaching them would put 16MB on every
install.

Workbox is configured with `registerType: "prompt"` and *no* `skipWaiting`/`clientsClaim`:
a new service worker never activates behind the app's back, the update banner asks. Do not
"fix" that by enabling them.

The `build.rolldownOptions.output.codeSplitting` groups name only packages declared in
`package.json` (plus `react-router`, where `react-router-dom`'s code lives); a stale name
there captures nothing, silently. The last group, `$initial`, keeps the rest of the startup
path in one chunk. The Lighthouse budget bounds that path at 850KB, so do not casually move
a dependency into `vendor-*`.
A new `index.ts` that only re-exports goes into `PURE_BARRELS` (`vite.config.ts`), or
Rolldown ships everything behind it wherever one export is asked for.

## House rules

**Translations, on every change.** Every registered language ships complete, not only FR
and EN. A change that adds or edits French text (an interface key, a catalogue entry, an
article, a changelog entry in `src/data/changelog/data.ts`) updates every other language in
the same change: the key in each `src/i18n/locales/<code>/`, the field in each
`src/data/i18n/<code>/` overlay. An edited French catalogue text makes its overlay stale:
retranslate the field and take the new `$src` from
`bun run report:i18n --template <code> <collection>`, never compute it by hand. `bun run check:translations`
(in `bun run check` and CI) fails on any missing, stale or unknown text in an optional
language, and when `src/i18n/coverage.json` differs from the measure: fix the text, then
`bun run report:i18n --write`. `bun run report:i18n <code>` lists every collection to find
the gap. Italian sat at 99% for five releases before that check existed.

**Typography gate.** `«` `»` `—` `–` are banned everywhere under `src/` and `scripts/`:
visible text, editorial data, code comments and tests included. Replacements: bare label
instead of chevrons, comma instead of an em dash incise, hyphen for a range. Enforced by
`bun run check:typography`.

**No dot separators.** Never glue labels with a middle dot (`36 min · ~6 km`,
`semaine 4 / 9 · J-72`): it reads as a telegraphic readout, not as text. Measures side by
side are separated by space from the layout (`Facts` and `.zn-facts` on /today); anything
else is a short phrase with a comma (`Semaine 4 sur 9, course le 13 févr.`). No telegraphic
abbreviations either (`sem.`, `J-72`, `×2`). Older screens still carry dots (#240): do
not copy them, and remove them from what a change touches. No check enforces it yet.

**Workout ids.** `PREFIX-NNN`, prefix registered per bucket in `ID_PREFIX_REGISTRY`
(`scripts/qa-workout-schema.ts`). An unregistered prefix is a hard failure. Which schema a
template is held to is decided by its **file location**, not by its own `kind`:
`src/data/strength/sessions/` is the strength schema, `src/data/workouts/` the running one.
`cycling.json` and `swimming.json` are not categories, their templates carry a running
`category` plus a `discipline`. `docs/workout-format.md` documents the format, but the
validator wins when they disagree.

**`scripts/qa-*.ts` is gitignored** except for a short negated allowlist in `.gitignore`.
Some QA scripts exist only on a developer machine, so a CI step naming one would fail on
"Module not found". Un-ignore first if a new one should gate.

**Commits.** Conventional Commits in English (`fix(pwa): ...`, `feat(nav): ...`).

## Docs worth reading before a related change

`docs/pratiques.md` (practice axis, triathlon stance), `docs/seance.md` (the session page and Add to), `docs/creation-seance.md` (the workout builder: the sentence, the blocks, what is saved), `docs/bibliotheque.md` (the library: one row, the families, filters and their URL parameters), `docs/accueil.md` (the home page: the sentence, its plan and the snapshot written by `bun run generate:home`), `docs/aujourdhui.md` (what `/today`
follows: plans plus placed weeks, and the roadmap for writing back), `docs/workout-format.md` (authoring
a valid workout), `docs/icon-mapping.md`, `docs/doodles.md` (19 doodles and 24 pictograms generated
from `scripts/doodles/{rig,poses,run,pictos}.mjs`), `CONTRIBUTING.md` (bilingual policy, id conventions).
