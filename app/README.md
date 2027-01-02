# Stemgedrag- en Groen Dashboard Rotterdam — React-app

Vite + React 18 + TypeScript + Tailwind CSS-versie van het dashboard. Bouwt naar volledig statische bestanden, geschikt voor GitHub Pages.

## Ontwikkelen

```bash
npm install
npm run dev        # http://localhost:5173/groendashboard/
npm run build      # typecheck (tsc -b) + productie-build naar dist/
npm run preview    # productie-build lokaal bekijken
npm run typecheck  # alleen typecontrole
```

## Structuur

```
app/
├── index.html
├── vite.config.ts          # base = /groendashboard/ (override: VITE_BASE)
├── tailwind.config.js
└── src/
    ├── main.tsx            # entrypoint
    ├── App.tsx             # het hele dashboard (gemigreerd uit RotterdamGroenDashboard.tsx)
    ├── index.css           # Tailwind + kleine globale stijlen
    ├── components/ui/      # vendored shadcn/ui (badge, card, dialog, input, select, tabs)
    ├── lib/
    │   ├── icons.ts        # shim voor de betaalde nucleo-sharp-iconen (lucide-react)
    │   └── utils.ts        # cn()-helper
    ├── model/              # domeinlogica: JSON → getypeerde constanten + pure functies
    ├── hooks/              # useLiveData, useCountUp
    ├── components/common/  # BoomSmiley, ClickTooltip, Skeleton, …
    ├── tabs/               # één bestand per tab: BomenTab, ParkhavenTab, CompensatieTab, NhvTab
    │   └── WijkTab.tsx     # wijk-KPI-blok, ingebed onder de wijkkaart in BomenTab (geen aparte tab)
    └── data/               # de "database": 7 JSON-bestanden
        ├── raads.json      # raadsleden, voorstellen, stemmen
        ├── partijen.json   # kleuren, zetels, coalitie
        ├── bomen.json      # bomenstand, kroonoppervlakte, wijken
        ├── kaart.json      # SVG-paden en labels van de wijkenkaart
        ├── meldingen.json  # bomenspotter-meldingen
        ├── uitspraken.json # juridische uitspraken
        └── config.json     # thema, bronnen, filters
```

## Data

De app leest uitsluitend de JSON-bestanden in `src/data/`. Er zit geen data in de componenten. De JSON is nu een momentopname; op termijn schrijft `laad-raadsdata.py` (Python-pijplijn) deze bestanden direct, en daarna kan een backend-database de JSON-laag vervangen zonder de UI aan te passen.

## Tabbladen

- **Bomenmonitor** (standaard): wijkkaart boomkroon, trendgrafiek, live kaarten. Klik op een wijk → de wijk-KPI's (WijkTab) klappen open direct onder de wijkkaart.
- **NHV Monitor**: NHV-doelstellingen, stand t.o.v. nulpunt, boomkroontrend, kaarten en overzicht per wijk/stadsdeel.
- **Parkhaven** en **Compensatie** zijn verborgen in de tabbalk (code blijft paraat in `src/tabs/`).

## Deployen

Zie `../DEPLOYMENT.md`. Kort: de workflow `../.github/workflows/deploy.yml` bouwt en publiceert `dist/` bij elke push naar `main` (Settings → Pages → Source: GitHub Actions). Voor een ander pad: `VITE_BASE=/pad/ npm run build`.
