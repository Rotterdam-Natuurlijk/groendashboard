# AGENTS.md — Guide for AI coding agents

This document is written **for AI agents** (Copilot, Claude, Cursor, …) working in this
repository. It explains what the project is, how the code is organised, which conventions
to follow, and how to behave with git. Human contributors: start with
[`CONTRIBUTING.md`](./CONTRIBUTING.md); everything here applies to you too.

> **Repository root note:** the git root is this `groendashboard/` folder. The parent
> directory (`RN-groendashboard/`) only contains the VS Code workspace file.

---

## 1. What this project is

An interactive dashboard about how the Rotterdam city council (_gemeenteraad_) and the
mayor & aldermen (_B&W_) vote on proposals affecting green space, trees and spatial
development. It shows per-proposal voting records, compares voting behaviour with party
positions and those of Stichting Rotterdam Natuurlijk!, checks proposals against the EU
Nature Restoration Regulation (_Natuurherstelverordening_, NHV), tracks tree stock and
felling permits, and bundles court rulings on Rotterdam green cases.

The product is a **fully static site** deployed to GitHub Pages at
`https://rotterdam-natuurlijk.github.io/groendashboard/`. There is **no backend**: all
data lives in JSON files that are bundled at build time.

**The canonical app is `app/`.** The files `dashboard.html` and
`RotterdamGroenDashboard.tsx` at the repo root are **legacy** (a self-contained fallback
and the single-file component the app was migrated from). **Never edit legacy files** —
change `app/` instead.

---

## 2. Repository layout

```
groendashboard/                  ← git root
├── AGENTS.md                    ← this file
├── CONTRIBUTING.md              ← human contributor guide (git workflow, dev deploy)
├── README.md                    ← project overview (Dutch)
├── DEPLOYMENT.md                ← deployment manual (Dutch)
├── dashboard.html               ← LEGACY standalone version — do not edit
├── RotterdamGroenDashboard.tsx  ← LEGACY single-file component — do not edit
├── laad-raadsdata.py            ← data pipeline: fetches council data (OpenBesluitvorming API)
├── compensatiemodel-controle.py ← verifies tree-compensation scenario calculations
├── tools/
│   └── extract-data.mjs         ← one-off migration script (legacy TSX → app/src/data/*.json)
├── .github/workflows/deploy.yml ← builds & publishes app/dist on every push to main
└── app/                         ← THE React application (all UI work happens here)
    ├── index.html
    ├── kap-calculator.html     ← 2e entrypoint: standalone kap-impactcalculator (…/groendashboard/kap-calculator.html)
    ├── package.json             ← scripts: dev, build, preview, typecheck
    ├── vite.config.ts           ← base = /groendashboard/ (override with VITE_BASE)
    ├── tailwind.config.js
    ├── tsconfig.json            ← strict mode, path alias @/* → src/*
    └── src/
        ├── main.tsx             ← entrypoint
        ├── App.tsx              ← app shell ONLY: header, search, tabs, KPI row, footer
        ├── types.ts             ← ALL shared types (the "dependency firewall")
        ├── index.css            ← Tailwind + small global styles
        ├── data/                ← the "database": 7 JSON files, no logic
        │   ├── raads.json       ← council members, proposals, individual votes
        │   ├── partijen.json    ← parties: colours, seats, coalition status
        │   ├── bomen.json       ← tree stock, crown area, districts
        │   ├── kaart.json       ← SVG paths + labels of the district map
        │   ├── meldingen.json   ← tree-spotter reports (hand-curated)
        │   ├── uitspraken.json  ← court rulings (hand-curated)
        │   └── config.json      ← theme colours, source URLs, filter definitions
        ├── model/               ← domain logic: JSON → typed constants + pure functions
        │   ├── config.ts        ← re-exports config.json (THEME, sources, filters)
        │   ├── leden.ts         ← LEDEN (members), partijOp(), actiefOp()
        │   ├── voorstellen.ts   ← VOORSTELLEN (proposals)
        │   ├── raads.ts         ← Raads namespace: voteOf, stemmenTelling, lidScores, nf
        │   ├── stedelijk.ts     ← tree/crown KPIs, district data
        │   ├── meldingen.ts     ← MELDINGEN + UITSPRAKEN
        │   └── live.ts          ← URLs + transforms for live ArcGIS data
        ├── hooks/
        │   ├── useLiveData.ts   ← fetches live tree/felling data; falls back to snapshot
        │   └── useCountUp.ts    ← animated number counter
        ├── lib/
        │   ├── icons.ts         ← Icon* shim mapping to lucide-react (see below)
        │   └── utils.ts         ← cn() class-merge helper
        ├── components/
        │   ├── ui/              ← vendored shadcn/ui: badge, card, dialog, input, select, tabs
        │   ├── common/          ← shared widgets: StemIcon, ScoreMeter, NhBadge, ClickTooltip, Skeleton, BoomSmiley
        │   └── kaart/           ← MeldingenKaart (SVG district map with reports)
        └── tabs/                ← one file per dashboard tab (zie §5)
            ├── BomenTab.tsx      ├── ParkhavenTab.tsx
            ├── CompensatieTab.tsx └── NhvTab.tsx
            └── WijkTab.tsx        ← wijk-KPI-blok, ingebed onder de wijkkaart in BomenTab (geen aparte tab)
```

---

## 3. The app in one minute

```mermaid
flowchart LR
    JSON["src/data/*.json<br/>(raw data, no logic)"] --> MODEL["src/model/*.ts<br/>(typed constants + pure functions)"]
    MODEL --> TABS["src/tabs/*.tsx<br/>(one file per dashboard tab)"]
    UI["src/components/*<br/>(ui / common / kaart / search)"] --> TABS
    TABS --> APP["App.tsx<br/>(shell: header, tabs, KPIs, footer)"]
    LIVE["ArcGIS APIs (live)"] --> HOOK["hooks/useLiveData.ts"] --> TABS
    APP --> PAGE["index.html → static build → GitHub Pages"]
```

Rules that follow from this flow:

1. **Components never hardcode data.** All facts come from `src/data/*.json` via
   `src/model/*.ts`. A number that appears in the UI must be traceable to JSON or a
   derived calculation in `model/`.
2. **`types.ts` is the dependency firewall.** Every shared type (`Stem`, `Lid`,
   `Voorstel`, `Uitspraak`, …) lives there and it imports nothing. This prevents
   circular imports. Never define a shared domain type inside a component file.
3. **`App.tsx` is composition only.** It renders the header, tab navigation, the KPI
   row and the footer, and holds the few shared states (`activeTab`, `zoekFocus`,
   `wijkSelectie`). Content belongs in `src/tabs/`, logic in `src/model/`, reusable UI
   in `src/components/`.
4. **`model/` functions are pure and standalone** — no classes, no `this`, so they can
   be destructured (`const { voteOf } = Raads`). The Python pipeline will eventually
   write the JSON directly, so plain objects + functions are the contract.

---

## 4. Tech stack & commands

| Layer      | Choice                                                        |
| ---------- | ------------------------------------------------------------- |
| Build      | Vite 6 (`base = /groendashboard/`, override with `VITE_BASE`) |
| UI         | React 18, function components only                            |
| Language   | TypeScript 5.7, **`strict: true`**                            |
| Styling    | Tailwind CSS 3                                                |
| Charts     | recharts                                                      |
| Primitives | Radix UI (vendored shadcn-style wrappers in `components/ui/`) |
| Icons      | lucide-react via the `Icon*` shim in `lib/icons.ts`           |

All commands run from `app/`:

```bash
npm install        # once
npm run dev        # dev server → http://localhost:5173/groendashboard/
npm run typecheck  # tsc -b --noEmit — run this after every change
npm run build      # tsc -b && vite build → dist/ (typecheck included)
npm run preview    # serve the production build locally
```

**Always run `npm run typecheck` (or `npm run build`) before declaring work done.**
There is no test suite and no linter yet; the type checker is the safety net.

Path alias: `@/*` maps to `app/src/*` (configured in both `tsconfig.json` and
`vite.config.ts`). Use `@/…` imports, never relative `../../` chains.

Icons: the original dashboard used paid Nucleo Sharp icons. `lib/icons.ts` re-exports
lucide-react icons under the old `Icon*` names (`IconCheck`, `IconLeaf`, …). **Import
icons from `@/lib/icons`**, not directly from `lucide-react`, so a future icon swap
stays a one-file change. If you need a new icon, add its mapping there.

---

## 5. How files and components are split up

The organising principles are **reusability first** and **human readability**.

### Layer rules

| Layer         | Contains                                            | May import                                                          |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| `data/`       | JSON only                                           | nothing                                                             |
| `model/`      | typed constants, pure functions, formatting helpers | `data/`, `types.ts`                                                 |
| `hooks/`      | stateful browser logic (fetch, animation)           | `model/`, `types.ts`                                                |
| `components/` | presentational, reusable UI                         | `components/`, `lib/`, `types.ts`, `model/` (only for theme/labels) |
| `tabs/`       | page-level composition of a tab                     | everything above                                                    |
| `App.tsx`     | shell + shared state                                | `tabs/`, `components/`, `model/`                                    |

Import direction is strictly downward. If you find yourself importing _up_ (a component
importing from `tabs/`, a model file importing a component), restructure instead.

### Reusability first

- **Before writing a new component, look for an existing one**: `components/ui/` has the
  shadcn primitives (Badge, Card, Dialog, Input, Select, Tabs); `components/common/` has
  domain widgets (StemIcon, ScoreMeter, NhBadge, ClickTooltip, Skeleton, BoomSmiley).
- **Extract on the second use.** The moment a piece of JSX or logic appears in two tabs,
  move it to `components/common/` (UI) or `model/` (calculation). Duplicated vote-colour
  logic or tooltip markup is a bug waiting to happen.
- **One concept per file.** A tab file contains only that tab. A model file contains one
  domain (members, proposals, trees, rulings). If a file needs a table of contents to
  navigate, split it.
- **Props over globals.** Components receive data and callbacks via typed props; only
  genuinely app-wide state lives in `App.tsx` and is passed down.

### Human readability conventions

- Every non-trivial file starts with a banner comment describing its role, e.g.

  ```tsx
  /* ==========================================================================
     TAB: BOMEN & GROEN — boomkroon, balansen, kaarten
     ========================================================================== */
  ```

  Keep this convention for new files, and keep it accurate when you move code.

- **Domain language is Dutch** and that is intentional: `Stem`, `Lid`, `Voorstel`,
  `stemmenTelling`, `ZoekBalk`, tab names, UI copy. Do not translate existing names —
  consistency for the Dutch team beats English purism. New identifiers should match the
  surrounding vocabulary (Dutch domain terms, English generic terms like `map`, `filter`
  are fine, as the existing code does).
- UI text is Dutch; numbers use `nf` (`Intl.NumberFormat("nl-NL")`) from `model/raads.ts`
  and decimal commas (`toFixed(2).replace(".", ",")`).
- Accessibility is a requirement, not a nice-to-have: meaningful colours _plus_ icons and
  text labels (never colour alone), WCAG contrast, keyboard-navigable filters and
  expandable panels, `aria-*` attributes on meters and controls.

---

## 6. TypeScript expectations

**Enforce TypeScript wherever possible.** Concretely:

- `strict` is on and must stay on. No `@ts-ignore`, no `any` as a shortcut.
- The **only** sanctioned escape hatch is the documented one in `model/config.ts`, where
  `config.json` is cast once at the boundary with an explicit type annotation. If you
  truly need another boundary cast (raw fetch results, third-party JSON), isolate it in
  one place, annotate it, and comment why.
- Shared shapes go in `types.ts`. Component-local prop types may be declared inline
  (`{ stem: Stem; withLabel?: boolean }`) when they are trivial and single-use.
- JSON imports work via `resolveJsonModule`; prefer importing through a `model/` module
  rather than importing JSON directly in a component.
- Prefer union literal types (`"voor" | "tegen" | "onthouding" | "afwezig"`) over
  enums and over loose `string`s. `Record<Stem, …>` maps are the idiomatic pattern here.
- `noUnusedLocals`/`noUnusedParameters` are currently off — do not rely on that; remove
  dead code instead of leaving it.
- Type imports use `import type { … }` where only types are used (the codebase does this
  consistently; it matters for `isolatedModules`).

---

## 7. React expectations

- **Function components only**, hooks for state. No class components, no default exports
  except where the file is a single top-level component (tabs, `App.tsx` use default
  exports; named exports for everything else — follow the file you are in).
- **State lives at the lowest level that needs it.** Lift to `App.tsx` only for truly
  cross-tab state (`activeTab`, `zoekFocus`, `wijkSelectie`). Everything else is local.
- **Derived data is computed during render** from `model/` functions (filter/sort/aggregate
  in the component body or a `model/` helper), not stored in state. If you write a
  `useEffect` to transform data, you probably want a plain function instead.
- **Effects are for external world only** (network fetch as in `useLiveData`,
  subscriptions, DOM measurement). Guard async effects with an `actief` flag as
  `useLiveData.ts` does, and always keep the snapshot fallback working: the dashboard
  must render fully when the live ArcGIS APIs are unreachable.
- **Lists need stable keys** — domain ids (`lid.id`, `voorstel.id`), never array index
  for reorderable data.
- **Tailwind for styling**, with `cn()` (`lib/utils.ts`) for conditional classes and
  `style={{ … }}` only for theme colours from `THEME` (`model/config.ts`). Never
  hardcode a colour that exists in `THEME`.
- **Dialogs/tooltips** use the vendored Radix wrappers (`components/ui/dialog.tsx`) or
  `ClickTooltip`; don't pull in new UI libraries.

---

## 8. Data rules

- `src/data/*.json` is the single source of truth. There is no API layer.
- **Pipeline-generated:** `raads.json` is refreshed by `laad-raadsdata.py` (daily at
  08:00 NL time). Don't hand-edit its vote counts; if counts look wrong, rerun the
  pipeline (`python3 laad-raadsdata.py` from the repo root) — it self-verifies tallies.
- **Hand-curated:** `meldingen.json`, `uitspraken.json`, party positions and NHV
  assessments. Hand edits are fine here, but keep the existing record shape (see the
  matching interfaces in `types.ts`) and include the source per item as the current
  records do.
- `bomen.json`, `kaart.json`, `partijen.json`, `config.json` change rarely; treat
  structural changes to any JSON file as a breaking change that must update
  `types.ts` **and** every `model/` consumer in the same PR.
- `compensatiemodel-controle.py` verifies the compensation scenarios; run it after
  touching anything compensation-related.

---

## 9. Git etiquette

Current setup: single `main` branch (deploys to GitHub Pages on every push), plus
long-lived migration branches (`convert-to-react`). Expected workflow for new work:

### Branches

- **Always branch for anything beyond a one-line typo fix.** `main` auto-deploys, so
  unreviewed work on `main` goes straight to production.
- Name branches by purpose: `feat/<topic>`, `fix/<topic>`, `data/<topic>`, `docs/<topic>`
  — e.g. `feat/nhv-filter`, `fix/kaart-tooltip`, `data/uitspraken-q1`.
- Keep branches **short-lived and small**: one topic per branch, rebase on `main` if it
  drifts, delete the branch after merge.

### Commits

- Imperative mood, one logical change per commit: `Add NHV filter to NhvTab`,
  `Fix district map tooltip on touch devices`.
- Never commit `app/dist/`, `node_modules/`, or editor droppings. Never commit secrets —
  there are none in this repo by design (no backend, no keys).

### Pull requests & merging

- Open a PR even for small changes: it is the record of _what_ changed and _why_.
  Describe the change in one or two sentences and note how you tested it.
- **Self-merge is allowed** for this small team — but only after `npm run typecheck`
  and `npm run build` pass and you have eyeballed the result with `npm run preview`.
- Use **squash merge** into `main`, with a clean conventional message
  (`feat: …`, `fix: …`, `data: …`, `docs: …`, `chore: …`). The squashed commit message is
  what appears in history and in the deploy log — make it describe the change, not the
  branch.
- CI (`.github/workflows/deploy.yml`) builds on push to `main`; a red build must be
  fixed before anything else.

---

## 10. Testing a change locally (dev deployment)

There is no hosted staging environment; testing is local:

```bash
cd app
npm install          # first time only
npm run dev          # hot-reload dev server → http://localhost:5173/groendashboard/
```

For a production-like check (the base path differs, catch path bugs early):

```bash
npm run build && npm run preview   # serves dist/ at http://localhost:4173/groendashboard/
```

Building for a different base path (e.g. to test under a subdirectory):

```bash
VITE_BASE=/mijn-pad/ npm run build
```

Checklist before pushing: typecheck passes, build passes, the affected tab renders in
`dev`, keyboard navigation still works, and live-data fallback still renders when the
ArcGIS APIs are blocked (test by opening the map tab with network throttled/offline).

---

## 11. Agent etiquette — do and don't

**Do**

- Read the relevant `model/` file and `types.ts` before changing anything domain-related.
- Keep PRs/branches small and single-topic; say in the PR description what you changed
  and how you verified it.
- Run `npm run typecheck` and `npm run build` after changes; fix what they surface.
- Preserve the banner comments, Dutch domain naming, and the JSON → model → tabs flow.
- When adding a tab or component, mirror the structure of an existing one
  (e.g. copy the patterns from `BomenTab.tsx` / `components/common/index.tsx`).
- Update `README.md` / `DEPLOYMENT.md` / this file in the same PR when behaviour,
  structure or commands change.
- **Altijd `LAATST_BIJGEWERKT` meeveranderen:** elke PR die het dashboard wijzigt (content, data, UI, tooltips) moet ook `LAATST_BIJGEWERKT` in `app/src/data/config.json` op de datum van de wijziging zetten — dit staat boven in het dashboard als "Laatst bijgewerkt".

**Don't**

- Don't edit `dashboard.html` or `RotterdamGroenDashboard.tsx` (legacy).
- Don't hardcode data, colours outside `THEME`, or English translations of existing
  Dutch identifiers.
- Don't introduce new dependencies without strong justification — the dependency list is
  deliberately small and the bundle ships ~350 KB of data already.
- Don't restructure working code opportunistically; refactors get their own branch/PR.
- Don't hand-edit pipeline-generated vote data in `raads.json`.
- Don't weaken TypeScript settings or add `any`/`@ts-ignore` to make an error disappear —
  fix the types.
- Don't commit directly to `main` (except trivial docs typos), and never force-push
  shared branches.
