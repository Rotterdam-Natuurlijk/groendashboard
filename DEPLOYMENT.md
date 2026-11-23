# Deployen op een andere computer

Handleiding om het Stemgedrag- en Groen Dashboard Rotterdam op een nieuwe machine te krijgen en te draaien. Alles staat in de repo: <https://github.com/Rotterdam-Natuurlijk/groendashboard>

## 1. Bestanden ophalen

**Optie A — ZIP downloaden (simpelste, geen git nodig):**
1. Ga naar <https://github.com/Rotterdam-Natuurlijk/groendashboard>
2. Klik op de groene knop **Code** → **Download ZIP**
3. Pak het ZIP-bestand uit, bijv. naar `C:\Users\<naam>\groendashboard\`

**Optie B — clonen met git (als git geïnstalleerd is):**
```bash
git clone https://github.com/Rotterdam-Natuurlijk/groendashboard.git
cd groendashboard
```

Na het uitpakken/clonen zit alles in de hoofdmap: `dashboard.html`, `RotterdamGroenDashboard.tsx`, `laad-raadsdata.py`, `compensatiemodel-controle.py`, `README.md`.

> **Let op:** controleer na het downloaden of `dashboard.html` ongeveer **1 MB** groot is (±1.023.825 bytes). Een veel kleinere file betekent een onvolledige download — opnieuw downloaden.

## 2. Dashboard lokaal draaien

**Optie A — direct openen (werkt meteen):**
Dubbelklik `dashboard.html`. Het bestand is self-contained (React, grafieken en stijlen zitten erin), dus er is geen installatie nodig. Werkt in elke moderne browser (Chrome, Edge, Firefox, Safari).

**Optie B — via een lokale webserver (aanbevolen):**
Sommige browsers blokkeren live-data (bomenkaart, kapvergunningen) vanaf `file://`. Draai daarom simpel een webserver:

```bash
# Python 3 geïnstalleerd? Dan:
python -m http.server 8000
```
Open daarna <http://localhost:8000/dashboard.html>

Zonder Python: elk ander statisch servercommando werkt ook, bijv. `npx serve .` (Node.js).

## 3. Online publiceren (optioneel)

Het dashboard is één los HTML-bestand, dus elke statische host werkt:

- **GitHub Pages:** Zet in de repo-instellingen Pages aan op branch `main` → het dashboard staat op `https://rotterdam-natuurlijk.github.io/groendashboard/dashboard.html`
- **Eigen webserver:** kopieer `dashboard.html` naar de webroot, bijv. `https://jouw-domein.nl/dashboard.html`
- **Embedden op een andere site (iframe):**
```html
<iframe
  src="https://jouw-domein.nl/dashboard.html"
  width="100%"
  height="900"
  style="border:0"
  title="Stemgedrag- en Groen Dashboard Rotterdam">
</iframe>
```

## 4. Als React-component in een eigen app (optioneel)

Kopieer `RotterdamGroenDashboard.tsx` naar een bestaand React 18 + TypeScript project en importeer de component:

```tsx
import RotterdamGroenDashboard from "./RotterdamGroenDashboard";

<RotterdamGroenDashboard hoogte={720} />
```

De component is self-contained en laadt bij het kaart-overzicht live bomen- en kapvergunningdata (ArcGIS gemeente Rotterdam); bij onbereikbaarheid valt hij terug op een ingebouwde momentopname.

## 5. Raadsdata verversen (alleen nodig bij wijzigingen)

De data in het dashboard is een momentopname. Verversen:

```bash
python3 laad-raadsdata.py            # haalt nieuwe data op via de OpenBesluitvorming API (internet nodig)
python3 laad-raadsdata.py --offline  # hergebruikt de bestaande snapshot, zonder netwerk
```

- Elke run controleert automatisch of de stemtotalen kloppen met de bron.
- Wachtijd: enkele minuten (afhankelijk van het aantal voorstellen).
- **Dagelijks automatisch (08:00 NL-tijd):** maak een geplande taak aan:
  - Windows: Taakplanner → elke dag om 08:00 → `python.exe <pad naar laad-raadsdata.py>`
  - Linux/macOS: `0 8 * * 1-5 cd /pad/naar/groendashboard && python3 laad-raadsdata.py`
- Na een run de gewijzigde dashboardbestanden opnieuw deployen (stap 2/3).

## 6. Controle van de compensatieberekeningen (optioneel)

```bash
python3 compensatiemodel-controle.py
```

Controleert of de boomcompensatie-scenario's in het dashboard langs de juiste formules lopen.

## Vereisten

| Onderdeel | Vereiste |
|---|---|
| Dashboard bekijken | Moderne browser, géén installatie |
| Lokale webserver | Python 3 (of Node.js) — optioneel |
| Data verversen (`laad-raadsdata.py`) | Python 3.10+, internettoegang tot OpenBesluitwarming API |
| React-integratie | React 18, TypeScript |

## Troubleshooting

- **Kaart toont geen live stippen:** de ArcGIS-services van gemeente Rotterdam zijn onbereikbaar of geblokkeerd vanaf `file://` — het dashboard gebruikt dan automatisch de ingebouwde momentopname. Draai desnoods via een lokale webserver (stap 2B).
- **" laatst bijgewerkt" is oud:** ververs de data (stap 5) en herlaad de pagina.
- **Download lijkt kapot / dashboard is leeg:** controleer de bestandsgrootte van `dashboard.html` (zie stap 1) en download opnieuw.
