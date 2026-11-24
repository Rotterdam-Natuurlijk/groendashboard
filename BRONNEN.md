# Bronnen & rekenmethodes — Stemgedrag- en Groen Dashboard Rotterdam

Transparant overzicht van alle bronnen die het dashboard gebruikt, waarvoor ze dienen en hoe de informatie verkregen wordt. Laatste bijwerking: 23 november 2026.

## 1. Bronnenmatrix

| # | Bron | URL | Waarvoor gebruikt | Hoe verkregen | Licentie / frequentie |
|---|------|-----|------------------|---------------|----------------------|
| 1 | **OpenBesluitvorming API** (Open State Foundation) | `openbesluitvorming.nl/api/export/snapshot?source=rotterdam` | Moties, voorstellen en individuele stemmen van de Rotterdamse raad (668 moties, 44 raadsvoorstellen) | **API-export** (JSON snapshot, paginering via cursor/limit=200), opgehaald door `laad-raadsdata.py` | CC0 · dagelijks ververst om 08:00 NL |
| 2 | **Raadsinformatiesysteem (RIS) Rotterdam** | `gemeenteraad.rotterdam.nl` | Bronvermelding per individually besluit (iBabs-itemlinks) | **Handmatig gecureerd** (link per voorstel) | Publiek · bij elke wijziging |
| 3 | **Persberichten gemeente Rotterdam** | `persberichtenrotterdam.nl` | Besluiten per raadsvergadering (uitslag, indieners) | **Handmatig gecureerd** (link per raadsvergadering) | Publiek · wekelijks |
| 4 | **Bomenregister gemeente Rotterdam** (ArcGIS) | `diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0` | Aantal bomen in register (ca. 194.000), bomen per deelgebied | **Live API** vanuit de browser (`/query?...&returnCountOnly=true&f=json`); bij onbereikbaarheid ingebouwde momentopname | Publiek · live bij openen kaart |
| 5 | **Kapvergunningen openbare bomen** (ArcGIS FeatureServer) | `services.arcgis.com/zP1tGdLpGvt2qNJ6/.../Kapvergunningen_bomen_openbaar/FeatureServer/0/query` | Locaties en details van verleende kapvergunningen (laatste 500) | **Live API** vanuit de browser (`/query?where=1=1&resultRecordCount=500&outSR=4326&f=json`) | Publiek · live bij openen kaart |
| 6 | **Officiële bekendmakingen** (gemeenteblad) | `zoek.officielebekendmakingen.nl` | Verleende kapvergunningen zoals gepubliceerd in het gemeenteblad (GMB-nummers) | **Handmatig nagezocht en gecureerd** | Publiek · bij publicatie |
| 7 | **Bomenbalans gemeente Rotterdam** | `rotterdamraad.bestuurlijkeinformatie.nl` (document 81a7e53e…) | Jaarlijkse bomenbalans: 2024 +536, 2025 +1.155 (bij − weg) | **Vaste bron, handmatig overgenomen** met datum van publikatie | Publiek · jaarlijks |
| 8 | **Klimaateffectatlas** | `klimaateffectatlas.nl/nl/boomkroonbedekking` | Boomkroonbedekking per buurt/wijk (meting april 2025) | **Vaste bron met datum van meting** | Publiek · periodiek |
| 9 | **Natuur & Milieu Groenmonitor 2024** | natuurenmilieu.nl | Stedelijk groen-cijfers Rotterdam | **Vaste bron met datum** | Publiek · periodiek |
| 10 | **PBL-nulmeting stedelijk groen** | pbl.nl | Boomkroonbedekking Nederland (startjaar 2024; vastgesteld 18-2-2026, definitief 25-8-2026) | **Vaste bron met datum** | Publiek · eenmalig/herzien |
| 11 | **Copernicus-satellietdata (EU)** | via EU/NHV-kaartviewers | Officiële EU-beoordeling boomkroonbedekking onder de Natuurherstelverordening (hermeting vanaf 2030) | **Referentie naar methode**, niet zelf opgehaald | Publiek · vanaf 2030 |
| 12 | **Natuurherstelverordening (EU) 2024/1991** | EUR-Lex; `cobra-groeninzicht.nl`, `kaartviewers.cobra360.nl` | Juridische norm (art. 8: geen afname boomkroonbedekking in steden) voor NHV-conformiteit per voorstel | **Juridische tekst + kaartviewer**, conformiteit per voorstel handmatig bepaald | Publiek · statisch |
| 13 | **Raad van State** | `raadvanstate.nl` (22 zaken met @-id) | Juridische uitspraken groenzaken (incl. 4 gepubliceerde zaken waarin Rotterdam Natuurlijk! partij was) | **Handmatig gecureerd**, bron per uitspraak | Publiek · bij publicatie |
| 14 | **Rechtbank Rotterdam / rechtspraak.nl** | `uitspraken.rechtspraak.nl` (ECLI-nummers, o.a. RBROT) | Juridische uitspraken (o.a. 3 zaken) | **Handmatig gecureerd**, ECLI-link per uitspraak | Publiek · bij publicatie |
| 15 | **Bomenspotter.nl** | `bomenspotter.nl` (+individuele boom-links) | Burgermeldingen over bomen (o.a. 159 gekoppelde kapbomen Parkhaven) | **Handmatig bijgehouden lijst** — de site heeft geen openbare API (geen scraping) | Publiek · doorlopend |
| 16 | **Standaarden Stichting Rotterdam Natuurlijk!** | `rotterdamnatuurlijk.nl` | Eigen standaarden/standpunten ter vergelijking met partijstandpunten | **Handmatig gecureerd** | Publiek · bij wijziging |
| 17 | **Partijstandpunten** | diverse partijbronnen | Standpunt per partij per voorstel | **Handmatig gecureerd** | Publiek · bij wijziging |
| 18 | **Gemeentekaart (ArcGIS webmap)** | `arcgis.com/apps/instant/minimalist?...` + `experience.arcgis.com/...` | Interactieve gemeentekaart in het kaartoverzicht | **Live embed/iframe** van officiële webmap | Publiek · live |
| 19 | **Gemeente Rotterdam — bomenpagina's** | `rotterdam.nl/bomen`, `rotterdam.nl/monumentale-bomen` | Kaart kapvergunningen, monotone bomen | **Bronvermelding** (geen data-ophaal) | Publiek · — |
| 20 | **Rotterdam Natuurlijk! projectpagina** | `rotterdamnatuurlijk.nl/project/rotterdam-kapt/` | Verzameling kapvergunningen | **Bronvermelding** | Publiek · — |
| 21 | **Incidentele persbronnen** | `desteronline.nl`, `vandaagenmorgen.nl`, `omgevingsalert.nl` | Context/bronvermelding bij specifieke zaken | **Handmatig** | Publiek · incidenteel |

## 2. Rekenmethodes

Alle formules zitten in het dashboard zelf (`ITREE`-blok in `RotterdamGroenDashboard.tsx`) en worden geverifieerd door `compensatiemodel-controle.py`.

| Onderdeel | Methode / formule | Bron van de methode |
|---|---|---|
| CO₂-vastlegging | 1,32 kg CO₂ per m² kroon per jaar (volwassen, kroon 40–60 m²); 1,46 kg/m² (jonge aanplant, kroon ≤20 m²). Per boom ook de vastgelegde CO₂-voorraad | i-Tree Eco NL (itreetools.org) |
| Waterafvang | 21,2 liter per m² kroon per jaar (volwassen); 8,9 L/m² (jong) | i-Tree-interceptiemodel (itreetools.org) |
| Luchtzuivering | 8,7 gram per m² kroon per jaar (volwassen); 3,7 g/m² (jong) | i-Tree Eco NL |
| Verdampingskoeling | 0,68 kWh per verdampte liter neerslag (2,45 MJ/L) × waterafvang | i-Tree-interceptiemodel; luchtverkoeling tot 2,6 °C volgens TU Delft / i-Tree 2.0-NL (2025) |
| Boombaten (euro) | € 15,97 per m² kroon per jaar (volwassen); € 8,19/m² (jong); alternatief kroonvolume × € 2,52 | EuroTrees — Norminstituut Bomen (norminstituutbomen.nl/eurotrees) |
| Schaduwindicatie | m² schaduw afgeleid uit waterafvang en luchtzuivering per m² | i-Tree/EuroTrees (indicatief) |
| Stemverdelingen | Per motie een stemstring (v/t/x/− per zetel); tellingen worden automatisch gecontroleerd tegen de officiële uitslag (voor/tegen) | OpenBesluitvorming; `laad-raadsdata.py` valideert elke telling |
| NHV-conformiteit | Per voorstel classificatie conform / strijdig / neutraal t.o.v. art. 8 Verordening (EU) 2024/1991 (geen afname boomkroonbedekking in stedelijk gebied) | EU-verordening; Cobra Groeninzicht |
| Boomkroonbedekking | % per wijk/deelgebied; label: ≥30% "voldoet", ≥20% "richting 30%", ≥10% "onderweg", <10% "vergroeningsopgave" | Klimaateffectatlas (meting apr 2025), PBL-nulmeting, NHV-doel 30% |
| Bomenbalans | aantal aangeplant − aantal verwijderd per jaar | Bomenbalans gemeente Rotterdam |
| Parkhaven 19 | 159 kapbomen + 550 m² bosplantsoen; herplantplicht 236 bomen (Opa 5.1.1); scenario's weg vs. volgroeid | Kapvergunning 30-10-2025 + Bomenspotter/i-Tree/EuroTrees |

## 3. Datastroom (samenvatting)

```
OpenBesluitvorming API ──(laad-raadsdata.py, dagelijks 08:00)──▶ datablokken in dashboard.html + .tsx
ArcGIS bomenregister + kapvergunningen ──(live query in browser)──▶ kaartoverzicht (fallback: momentopname)
Vaste bronnen (bomenbalans, atlas, PBL, gemeenteblad, rechtspraak) ──(handmatig gecureerd)──▶ tabbladen & bronvermelding per punt
Rekenmethodes (i-Tree NL, EuroTrees, TU Delft) ──(constanten in code, geverifieerd door compensatiemodel-controle.py)──▶ compensatie- & Parkhaven-tab
```
