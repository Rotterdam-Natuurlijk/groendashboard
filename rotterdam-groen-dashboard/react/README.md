# React / Next.js integratie

Drop-in component voor een Next.js project (app router óf pages router; het is een client component).

## Installatie

Kopieer de map `RotterdamGroenDashboard/` naar `src/components/` in je project:

```
src/components/RotterdamGroenDashboard/
├── index.tsx     # de component ("use client", default export)
├── data.ts       # dataset + bronnen (bewerkbaar)
└── styles.ts     # CSS als string, gescopeerd onder .rgd-root (raakt je site niet)
```

Gebruik in een pagina:

```tsx
import RotterdamGroenDashboard from "@/components/RotterdamGroenDashboard";

export default function Page() {
  return <RotterdamGroenDashboard hoogte={720} />;
}
```

Zie `page-voorbeeld.tsx` voor dit voorbeeld.

## Props

| Prop | Type | Default | Omschrijving |
|------|------|---------|----------|
| `hoogte` | `number` | `720` | Hoogte van het dashboard in pixels. Het dashboard scrollt intern (`overflow-y: auto`). |

## Wat zit erin

- **Overzicht** — KPI's (172.500 bomen, netto saldo 2025, kap 2025, moties, uitspraken)
- **Stemgedrag** — moties/collegebesluiten met per-fractie voor/tegen, uitklapbaar met overeenkomst-chips (eigen partij / Stichting Rotterdam Natuurlijk! / NHV art. 8), heatmap per partij, personenoverzicht. Filters: gremium, onderwerp, periode, partij, zoek, sortering.
- **Bomenteller & groen** — geanimeerde teller, grafiek aanplant/kap/netto 2021–2025, NHV-nulmeting 2024 gauge
- **Uitspraken RvS &amp; rechtbank** — 8 zaken met ECLI-links, filterbaar op instantie/impact (ontwikkelaar, extra gebouwen, groen)
- **Kaarten, BomenSpotter &amp; data** — ingebedde [BomenSpotter](https://bomenspotter.nl/) en [Cobra NHV-kaartviewer](https://kaartviewers.cobra360.nl/natuurherstelverordening/), externe bronnen, JSON import/export, deel-link

## Data bijwerken

Bewerk `data.ts` direct, of importeer runtime JSON via de knop in het tabblad "Kaarten, BomenSpotter &amp; data" (formaat: `../data/voorbeeld-import.json`). Per-fractie/per-persoonstemmen haal je uit [RotterdamRaad iBabs](https://rotterdamraad.bestuurlijkeinformatie.nl/) (Stemmingen).

## Opmerkingen

- Stijlen zijn volledig gescopeerd onder `.rgd-root`; de rest van je site wordt niet beïnvloed.
- De component gebruikt geen externe packages (alleen React zelf) — grafieken zijn inline SVG.
- De twee kaart-iframes laden extern (bomenspotter.nl, kaartviewers.cobra360.nl); de rest werkt offline.
