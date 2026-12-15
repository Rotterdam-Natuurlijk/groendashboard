# Rotterdam Groen Dashboard

Interactief, insluitbaar dashboard over **stemgedrag van de Rotterdamse gemeenteraad en het college van B&W rond groen**, een **bomenteller met grafiek** (netto bomen en groen in Rotterdam, NHV artikel 8), en een sectie met **uitspraken van de Raad van State en rechtbanken** die in het voordeel zijn van projectontwikkelaars / extra gebouwen met impact op groen. De **BomenSpotter** en de **Cobra NHV-kaartviewer** zijn geïntegreerd.

Geen build-stap, geen externe JavaScript-bibliotheken: plain HTML/CSS/JS. Alleen de ingebedde kaart-iframes (BomenSpotter, Cobra) laden extern.

## Structuur

```
rotterdam-groen-dashboard/
├── index.html                  # het dashboard (open dit bestand)
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── data.js             # alle data + bronnen (bewerk dit om data bij te werken)
│       ├── charts.js           # SVG-grafieken (staaf, lijn, gauge)
│       └── app.js              # interactiviteit: filters, drill-down, import/export, embed
└── data/
    └── voorbeeld-import.json   # formaatvoorbeeld voor de data-import
```

## Secties

1. **Overzicht** — KPI's: 172.500 bomen in Rotterdam, netto saldo 2025 (+1.155 volgens gemeente; −2.959 gekapt via vergunningen volgens Stichting Rotterdam Natuurlijk!), aantal moties en uitspraken.
2. **Stemgedrag** — moties en collegebesluiten met per-fractie voor/tegen/onthouden (gestapelde balk), uitklapbaar per partij met chips voor overeenkomst met **eigen partijprogramma**, **Stichting Rotterdam Natuurlijk!** en **NHV artikel 8**. Daaronder een heatmap-matrix (overeenkomst per partij) en een personenoverzicht (raad + college). Filterbaar op gremium, onderwerp, periode, partij, zoekterm.
3. **Bomenteller & groen** — geanimeerde bomenteller, grafiek van aanplant/kap/netto per jaar (2021–2025), NHV-nulmeting 2024 en doel (geen nettoverlies t/m 2030, groei vanaf 2031), collegetarget 20 ha groen.
4. **Uitspraken RvS &amp; rechtbank** — kaartjes met ECLI-links, filterbaar op instantie (Raad van State / Rechtbank) en impact (projectontwikkelaar, extra gebouwen, groen). O.a. Parkhaven/Parkkade (RvS 2025:3076 + einduitspraak; Rechtbank Rotterdam okt 2024), Schiestraat (ECLI:NL:RBROT:2025:13854), RIVA, Schiekadeblok, Zalmhaventoren, Feijenoord.
5. **Kaarten, BomenSpotter &amp; data** — ingebedde BomenSpotter (bomenspotter.nl) en Cobra NHV-kaartviewer, links naar o.a. de open bomendata van gemeente Rotterdam (ArcGIS) en RotterdamRaad iBabs, data-import/export (JSON), embed-code-generator en bronnenlijst.

## Integreren op een website

Zet de map op een webserver (bijv. `https://jouwsite.nl/dashboard/`) en embed met:

```html
<iframe src="https://jouwsite.nl/dashboard/index.html?embed=1"
        width="100%" height="900"
        style="border:0;border-radius:12px"
        loading="lazy"
        title="Rotterdam Groen Dashboard"></iframe>
```

- Met `?embed=1` worden header en footer verborgen (strakke embed).
- In WordPress: blok **"Aangepaste HTML"** plakken. In andere CMS'en: "HTML/embed" blok.
- Het dashboard heeft ook een ingebouwde embed-code-generator (tabblad *Kaarten, BomenSpotter &amp; data*) die automatisch de juiste URL vult.
- Hoogte kun je aanpassen; intern scrollt de iframe.

## Data bijwerken

- Bewerk `assets/js/data.js` direct (elk item heeft een `bron`-veld), óf
- gebruik de **Importeer data (JSON)**-knop in het dashboard met een bestand zoals `data/voorbeeld-import.json`. Formaat:
  - `moties[]`: `id, titel, datum (YYYY-MM-DD), gremium ("raad"|"college"), onderwerp, indiener, status, richting ("groen"|"bouw"), votes ({"PARTIJ-ID": "voor"|"tegen"|"onthouden"} of "unaniem"), notitie, bron, link`
  - `uitspraken[]`: `id, datum, instantie, type, zaak (ECLI), titel, samenvatting, impact[] ("ontwikkelaar"|"extra_gebouwen"|"groen_impact"), voordeel, link, bron`
  - `bomen.jaren[]`: `jaar, aanplant, kap, kapVergunningen, totaalBeheer, netto, bron`
- Per-fractie/per-persoonstemmen haal je uit **RotterdamRaad iBabs** (publieksportaal → Stemmingen). Partij-id's staan in `data.js` bij `partijen`.

## Belangrijke bronnen

- Gemeente Rotterdam: [bomen](https://www.rotterdam.nl/bomen) (172.500 bomen), [college van B&W](https://www.rotterdam.nl/college-van-b-en-w)
- [RotterdamRaad iBabs](https://rotterdamraad.bestuurlijkeinformatie.nl/) — moties, stemmingen, bomenbalans 2024
- [Stichting Rotterdam Natuurlijk!](https://rotterdamnatuurlijk.nl/standpunten/) — standpunten; [Rotterdam kapt](https://rotterdamnatuurlijk.nl/project/rotterdam-kapt) (2.959 kapvergunningen in 2025)
- [Cobra Groeninzicht — Natuurherstelverordening](https://cobra-groeninzicht.nl/producten/natuurherstelverordening/) en [NHV-kaartviewer](https://kaartviewers.cobra360.nl/natuurherstelverordening/) — artikel 8 NHV, nulmeting 2024
- [BomenSpotter (Cobra)](https://bomenspotter.nl/) — alle bomen van Nederland; [open bomendata Rotterdam](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer)
- [Raad van State](https://www.raadvanstate.nl/uitspraken/) en [uitspraken.rechtspraak.nl](https://uitspraken.rechtspraak.nl/) — ECLI's in de sectie Uitspraken

## Let op

Per-fractie- en per-persoonstemmen worden alleen getoond waar publiek gedocumenteerd (o.a. unaniem aangenomen moties). De "overeenkomst"-scores worden berekend uit het in `data.js`{cases vastgelegde partijstandpunt (stance groen, 1–5) en de richting van de motie — pas deze naar eigen inzicht aan. Dit dashboard is een hulpmiddel voor transparantie, geen officiële publicatie van de gemeente.

## Next.js / React component

Wil je het dashboard als React-component in een Next.js project gebruiken (bijv. `import RotterdamGroenDashboard from "@/components/RotterdamGroenDashboard"` met prop `hoogte={720}`)? Zie `react/` — kopieer de map `react/RotterdamGroenDashboard/` naar `src/components/`. Zie `react/README.md` en `react/page-voorbeeld.tsx`.

### Bomenbestand 2021–2025 (tabblad "Bomen & groen")

Grafiek "Bomenbestand: geplant, gekapt en bomen in beheer (2021–2025)" bevat per jaar: aanplant (2021: 3.210, 2022: 2.946, 2023: 2.280, 2024: 3.050 — uit de jaarlijkse bomenbalans tabel 1; 2025: nog niet gepubliceerd, expres geen schatting), gerooid/gekapt via inboetprogramma (2021: 2.491, 2022: 2.781, 2023: 1.381, 2024: 1.223 — tabel 2 van achtereenvolgens Bomenbalans 2021–2022 [Doc ed57edc7], Wethoudersbrief Bomenbalans 2023 [24bb005239] en Bomenbalans 2024 [Doc 81a7e53e]; 2025: 2.959 via verleende kapvergunningen volgens RN!), kapvergunning-beschikkingen (2021: 509, 2022: 465, 2023: 353, 2024: 2.445 — tabel 4), totaal bomen in beheer in openbaar gebied (einde jaar: 164.082 → 165.972 → 168.061 → 168.597 → 169.752 — tabel 3) en de netto mutatie (+704, +1.890, +2.089, +536, +1.155). Ontbrekende waarden staan in de grafiek als "n.n.b."-markering met bronvermelding. Daarnaast toont het tabblad "Bomen & groen" een blok "Live open data - ArcGIS bomenlaag": live query (15-12-2026) op de publieke MapServer SB_Infra/Bomen (diensten.rotterdam.nl) met 193.681 aanwezige boomrecords (per beheerder uitgesplitst), 5.622 historische records en het aantal aanwezige bomen per AANLEGJAAR 2021-2026 (2025: 2.348). Let op: AANLEGJAAR uit de ArcGIS-laag is een live-indicatie en wijkt af van de officiele aanplant uit de bomenbalans (tabel 1) - beide reeksen staan apart gelabeld. Per boom is de laag raadpleegbaar via GisWeb (www.gis.rotterdam.nl > Beheer Openbare Ruimte > Bomen), zoals beschreven in Wethoudersbrief Bomenbalans 2023 [24bb005239] / RvW 21bb000757. De kapvergunningen-FeatureServer op ArcGIS is intussen token-beveiligd; publiek alternatief = verleende kapvergunningen in het Gemeenteblad (RN! telling 2025: 2.959 bomen). Bronnen: Bomenbalans 2021–2022 (Doc ed57edc7), Bomenbalans 2024 (Doc 81a7e53e), Wethoudersbrief Bomenbalans 2023 [24bb005239], Gemeenteblad 2024-170067, De Havenloods 11-06-2026 (bomenbalans 2025), rotterdamnatuurlijk.nl/project/rotterdam-kapt. Aanplant 2025 (tabel 1 bomenbalans 2025) kun je importeren zodra gepubliceerd.
