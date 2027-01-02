# Stemgedrag- en Groen Dashboard Rotterdam

Interactief dashboard over hoe de Rotterdamse gemeenteraad en het college van burgemeester en wethouders (B&W) stemmen over voorstellen met invloed op groen, bomen en ruimtelijke ontwikkeling. Het dashboard laat per voorstel zien wie voor, tegen of onthoudend stemt, vergelijkt stemgedrag met partijstandpunten en de standpunten van Stichting Rotterdam Natuurlijk!, toont of voorstellen strijdig of conform zijn met de Natuurherstelverordening (NHV), volgt de bomenstand en kapvergunningen, en bundelt juridische uitspraken over Rotterdamse groenzaken.

## Inhoud van deze repository

| Bestand/map                    | Beschrijving                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/`                         | **De React-app (aanbevolen):** Vite + React 18 + TypeScript + Tailwind. Bouwt naar statische bestanden voor GitHub Pages. Zie `app/README.md` en `DEPLOYMENT.md`.  |
| `app/src/data/*.json`          | De "database" van het dashboard: raadsdata, partijen, bomen, kaartgeometrie, meldingen, uitspraken en configuratie. Wordt periodiek ververst door de datapijplijn. |
| `dashboard.html`               | Legacy standalone-versie (één bestand, geen installatie). Blijft beschikbaar als fallback.                                                                         |
| `RotterdamGroenDashboard.tsx`  | Legacy React-component (één bestand, alle data inline). Bron van de migratie naar `app/`.                                                                          |
| `tools/extract-data.mjs`       | Eénmalig migratiescript: haalde de 56 dataconstanten uit `RotterdamGroenDashboard.tsx` en schreef ze naar `app/src/data/*.json`.                                   |
| `laad-raadsdata.py`            | Datapijplijn: haalt moties en individuele stemmen op uit de OpenBesluitvorming API. Optie `--offline` hergebruikt een bestaande snapshot.                          |
| `compensatiemodel-controle.py` | Controle op de boomcompensatie-scenario's die in het dashboard staan.                                                                                              |

## De React-app draaien

```bash
cd app
npm install
npm run dev        # http://localhost:5173/groendashboard/
npm run build      # productie-build naar app/dist (tsc + vite)
npm run preview    # bekijk de productie-build lokaal
```

### Publiceren op GitHub Pages

Automatisch via de workflow in `.github/workflows/deploy.yml`: bij elke push naar `main` wordt `app/dist` gebouwd en gepubliceerd op `https://rotterdam-natuurlijk.github.io/groendashboard/`. Zet in de repo-instellingen **Settings → Pages → Source: GitHub Actions**. Zie `DEPLOYMENT.md` voor details en alternatieven.

### Data verversen

De JSON-bestanden in `app/src/data/` zijn de enige databron van de app. Op termijn schrijft `laad-raadsdata.py` deze bestanden direct (in plaats van de TSX); tot die tijd zijn ze een momentopname die handmatig wordt bijgewerkt.

## Dashboard gebruiken

### Direct openen

Open `dashboard.html` in een browser (dubbelklikken is voldoende). Vanuit GitHub: klik op het bestand en gebruik de download- of preview-optie.

### Tabbladen in de React-app

De app op GitHub Pages heeft twee zichtbare tabbladen: **Bomenmonitor** (standaard; klik op een wijk in de kaart "Hoe groot is deInternal groeningsopgave in jouw wijk?" voor de wijk-KPI's direct onder de kaart) en **NHV Monitor**. De tabbladen Parkhaven en Compensatie zijn verborgen in de tabbalk (de code blijft paraat in `app/src/tabs/`); Overzicht, Stemgedrag, Juridische uitspraken en Over het dashboard zijn uit de app verwijderd — die content staat nog in de legacy bestanden `dashboard.html` / `RotterdamGroenDashboard.tsx`.

### Op een website integreren (iframe)

Zet `dashboard.html` op je eigen webserver en embed het:

```html
<iframe
  src="https://jouw-domein.nl/pad/naar/dashboard.html"
  width="100%"
  height="900"
  style="border:0"
  title="Stemgedrag- en Groen Dashboard Rotterdam"
>
</iframe>
```

Het dashboard is responsive en werkt op mobiel en desktop.

### Als React-component

Kopieer `RotterdamGroenDashboard.tsx` naar je React-project (TypeScript, React 18). De component is self-contained; hij haalt live bomen- en kapvergunningdata op bij het openen van het kaartoverzicht en valt terug op een ingebouwde momentopname als die API's niet bereikbaar zijn.

## Data en bronnen

**Automatisch opgehaald (live):**

- Rotterdamse moties, voorstellen en individuele stemmen: OpenBesluitvorming (Open State Foundation, CC0), geraadpleegd via de export-API voor gemeente Rotterdam.
- Bomenregister gemeente Rotterdam (ArcGIS, circa 194.000 geregistreerde bomen).
- Kapvergunningen voor openbare bomen (ArcGIS FeatureServer, incl. locaties).

**Vernieuwd bij elke update:** de raadsdata wordt handmatig ververst met `laad-raadsdata.py`. Het dashboard toont alleen de datum van de laatste actualatie (zie "Laatst bijgewerkt" in de footer).

**Vaste bronnen met datum van meting:**

- Jaarlijkse bomenbalans gemeente Rotterdam (2024: +536; 2025: +1.155).
- Verleende kapvergunningen uit officiële gemeentebladpublicaties.
- Klimaateffectatlas: bomen per buurt (meting april 2025).
- Natuur & Milieu Groenmonitor (2024).
- PBL-nulmeting stedelijk groen en boomkroonbedekking (vastgesteld 18 februari 2026, definitieve versie over startjaar 2024: 25 augustus 2026). De EU gebruikt Copernicus-satellietdata voor de officiële beoordeling van de boomkroonbedekking onder de Natuurherstelverordening (hermeting vanaf 2030).
- Natuurherstelverordening (Verordening (EU) 2024/1991): [Cobra Groeninzicht](https://cobra-groeninzicht.nl/producten/natuurherstelverordening/) en de [kaartviewer](https://kaartviewers.cobra360.nl/natuurherstelverordening/).

**Handmatig gecureerd (met bron per punt):**

- Standaarden van Stichting Rotterdam Natuurlijk!, partijstandpunten en NHV-conformiteit per voorstel.
- 28 juridische uitspraken (Raad van State en rechtbank) inclusief de vier gepubliceerde zaken waarin Stichting Rotterdam Natuurlijk! partij was, plus een apart blok voor de lopende procedure rond de kapvergunning Parkhaven 19.
- Bomenspotter-meldingen (de site heeft geen openbare API, dus dit is een handmatig bij te werken lijst). Burgermeldingen kunnen via [bomenspotter.nl](https://bomenspotter.nl/).

## Raadsdata verversen

```bash
python3 laad-raadsdata.py            # haalt nieuwe data op en controleert tellingen
python3 laad-raadsdata.py --offline  # draait op een bestaande snapshot
```

Elke run controleert of alle gedecodeerde tellingen exact overeenkomen met de uitslag in de bron (aantal voor/tegen). Wijzigingen belanden in de datablokken van beide dashboardbestanden en kunnen daarna worden gecommit.

## Toegankelijkheid

Betekenisvolle kleuren naast voor/tegen (iconen en tekstlabels), kleurcontrast volgens WCAG-richtlijnen en toetsenbordnavigatie op filters en uitklapbare panelen.

## Status

Laatste data-actualisatie: 29 december 2026. Initiële versie: 23 november 2026.
