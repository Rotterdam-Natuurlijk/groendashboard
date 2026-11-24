# Bronnen & rekenmethodes — Stemgedrag- en Groen Dashboard Rotterdam

Transparant overzicht van alle bronnen die het dashboard gebruikt, met hyperlinks, API-adressen (indien beschikbaar), waarvoor ze dienen, hoe de informatie verkregen wordt én in welk dashboard-inzicht ze gebundeld worden. Laatste bijwerking: 23 november 2026.

## 1. Bronnenmatrix

| # | Bron | Hyperlink | API-adres (indien beschikbaar) | Waarvoor gebruikt | Hoe verkregen | Licentie / frequentie | Gebundeld in (inzicht) |
|---|------|-----------|-------------------------------|------------------|---------------|----------------------|------------------------|
| 1 | **OpenBesluitvorming API** (Open State Foundation) | [openbesluitvorming.nl](https://openbesluitvorming.nl/?query=) | `https://openbesluitvorming.nl/api/export/snapshot?source=rotterdam&cursor={}&limit=200` | Moties, voorstellen en individuele stemmen van de Rotterdamse raad (668 moties, 44 raadsvoorstellen) | **API-export** (JSON snapshot, paginering via cursor/limit=200), opgehaald door `laad-raadsdata.py` | CC0 · dagelijks ververst om 08:00 NL | Tab **Stemgedrag** (stemmen per voorstel, filters) |
| 2 | **Raadsinformatiesysteem (RIS) Rotterdam** | [gemeenteraad.rotterdam.nl](https://gemeenteraad.rotterdam.nl/) | — (geen API; webpagina's) | Bronvermelding per individueel besluit (iBabs-itemlinks, bijv. [Reports/Item](https://gemeenteraad.rotterdam.nl/Reports/Item/b827e529-3e85-473f-81eb-c1b722d112fe)) | **Handmatig gecureerd** (link per voorstel) | Publiek · bij elke wijziging | Tab **Stemgedrag** (bron per voorstel) |
| 3 | **Persberichten gemeente Rotterdam** | [persberichtenrotterdam.nl](https://persberichtenrotterdam.nl/persbericht-categorie/gemeenteraad/) | — | Besluiten per raadsvergadering (uitslag, indieners), bijv. [besluiten 4-12-2025](https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-4-december-2025/) | **Handmatig gecureerd** (link per raadsvergadering) | Publiek · wekelijks | Tab **Stemgedrag** (context/uitslag) |
| 4 | **Bomenregister gemeente Rotterdam** (ArcGIS) | [diensten.rotterdam.nl — Bomen MapServer](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0) | Count-query: `.../MapServer/0/query?where=AANWEZIGHEID='Aanwezig'&returnCountOnly=true&f=json` | Aantal bomen in register (ca. 194.000), bomen per deelgebied | **Live API** vanuit de browser; bij onbereikbaarheid ingebouwde momentopname | Publiek · live bij openen kaart | Tab **Bomen & Groen** (aantallen, kaart) |
| 5 | **Kapvergunningen openbare bomen** (ArcGIS FeatureServer) | [services.arcgis.com — Kapvergunningen_bomen_openbaar](https://services.arcgis.com/zP1tGdLpGvt2qNJ6/arcgis/rest/services/Kapvergunningen_bomen_openbaar/FeatureServer/0) | `.../FeatureServer/0/query?where=1=1&outFields=BEHEEROBJECTOMSCHRIJVING,BOOMSORTIMENT,MAATREGEL,Datum_Kapvergunning_aangevraagd,Status_kapvergunning,KV_geldig_vanaf&orderByFields=Datum_Kapvergunning_aangevraagd DESC&resultRecordCount=500&outSR=4326&f=json` | Locaties en details van verleende kapvergunningen (laatste 500) | **Live API** vanuit de browser | Publiek · live bij openen kaart | Tab **Bomen & Groen** + **Parkhaven** (stippen op kaart) |
| 6 | **Officiële bekendmakingen** (gemeenteblad) | [zoek.officielebekendmakingen.nl](https://zoek.officielebekendmakingen.nl) | — (zoekportaal, geen REST-API gebruikt) | Verleende kapvergunningen zoals gepubliceerd in het gemeenteblad (GMB-nummers, bijv. [gmb-2025-443445](https://zoek.officielebekendmakingen.nl/gmb-2025-443445.html)) | **Handmatig nagezocht en gecureerd** | Publiek · bij publicatie | Tab **Bomen & Groen** (lijst vergunningen) |
| 7 | **Bomenbalans gemeente Rotterdam** | [Document via rotationraad.bestuurlijkeinformatie.nl](https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864) | — | Jaarlijkse bomenbalans: 2024 +536, 2025 +1.155 (bij − weg) | **Vaste bron, handmatig overgenomen** met datum van publicatie | Publiek · jaarlijks | Tab **Bomen & Groen** + **Overzicht** (balans-cijfers) |
| 8 | **Klimaateffectatlas** | [klimaateffectatlas.nl/nl/boomkroonbedekking](https://www.klimaateffectatlas.nl/nl/boomkroonbedekking) | — | Boomkroonbedekking per buurt/wijk (meting april 2025) | **Vaste bron met datum van meting** | Publiek · periodiek | Tab **Bomen & Groen** (kroonbedekking per wijk) |
| 9 | **Natuur & Milieu Groenmonitor 2024** | [natuurenmilieu.nl](https://www.natuurenmilieu.nl) | — | Stedelijk groen-cijfers Rotterdam | **Vaste bron met datum** | Publiek · periodiek | Tab **Bomen & Groen** (vergelijking) |
| 10 | **PBL-nulmeting stedelijk groen** | [pbl.nl](https://www.pbl.nl) | — | Boomkroonbedekking Nederland (startjaar 2024; vastgesteld 18-2-2026, definitief 25-8-2026) | **Vaste bron met datum** | Publiek · eenmalig/herzien | Tab **Bomen & Groen** (NL-referentie) |
| 11 | **Copernicus-satellietdata (EU)** | via [Cobra NHV-kaartviewer](https://kaartviewers.cobra360.nl/natuurherstelverordening/) | — | Officiële EU-beoordeling boomkroonbedekking onder de Natuurherstelverordening (hermeting vanaf 2030) | **Referentie naar methode**, niet zelf opgehaald | Publiek · vanaf 2030 | Tab **Bomen & Groen** (NHV-referentie) |
| 12 | **Natuurherstelverordening (EU) 2024/1991** | [Cobra Groeninzicht — NHV](https://cobra-groeninzicht.nl/producten/natuurherstelverordening/) · [kaartviewer](https://kaartviewers.cobra360.nl/natuurherstelverordening/) | — | Juridische norm (art. 8: geen afname boomkroonbedekking in steden) voor NHV-conformiteit per voorstel | **Juridische tekst + kaartviewer**; classificatie per voorstel handmatig bepaald | Publiek · statisch | Tab **Stemgedrag** (NHV-label per voorstel) + **Bomen & Groen** |
| 13 | **Raad van State** | [raadvanstate.nl](https://www.raadvanstate.nl) | — | Juridische uitspraken groenzaken (22 zaken, incl. 4 gepubliceerde zaken waarin Rotterdam Natuurlijk! partij was), bijv. [@157433/202301565-4-r3](https://www.raadvanstate.nl/@157433/202301565-4-r3/) | **Handmatig gecureerd**, bron per uitspraak | Publiek · bij publicatie | Tab **Juridische uitspraken** |
| 14 | **Rechtbank / rechtspraak.nl** | [uitspraken.rechtspraak.nl](https://uitspraken.rechtspraak.nl) | ECLI-lookup, bijv. `https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBROT:2025:13854` | Juridische uitspraken (o.a. 3 RBROT-zaken) | **Handmatig gecureerd**, ECLI-link per uitspraak | Publiek · bij publicatie | Tab **Juridische uitspraken** |
| 15 | **Bomenspotter.nl** | [bomenspotter.nl](https://bomenspotter.nl/) | — (site heeft geen openbare API) | Burgermeldingen over bomen (o.a. 159 gekoppelde kapbomen Parkhaven), bijv. [boom-link](https://bomenspotter.nl/?boom=84f3ca1f-1eb3-4149-92e1-b232807e4230) | **Handmatig bijgehouden lijst** — geen scraping | Publiek · doorlopend | Tab **Bomen & Groen** (meldingen) + **Parkhaven** (159 bomen) |
| 16 | **Standaarden Stichting Rotterdam Natuurlijk!** | [rotterdamnatuurlijk.nl](https://rotterdamnatuurlijk.nl) | — | Eigen standaarden/standpunten ter vergelijking met partijstandpunten | **Handmatig gecureerd** | Publiek · bij wijziging | Tab **Stemgedrag** (vergelijking standpunten) |
| 17 | **Partijstandpunten** | diverse partijbronnen | — | Standpunt per partij per voorstel | **Handmatig gecureerd** | Publiek · bij wijziging | Tab **Stemgedrag** (partijstandpunt per voorstel) |
| 18 | **Gemeentekaart (ArcGIS webmap)** | [Minimalist-app](https://www.arcgis.com/apps/instant/minimalist/index.html?webmap=986eda8d3c714e6cacbc6070be1bff1f) · [Experience](https://experience.arcgis.com/experience/e340ee1cba22404e815d26d963fcec41) | Webmap-id `986eda8d3c714e6cacbc6070be1bff1f` | Interactieve gemeentekaart in het kaartoverzicht | **Live embed/iframe** van officiële webmap | Publiek · live | Tab **Bomen & Groen** (kaartlaag) |
| 19 | **Gemeente Rotterdam — bomenpagina's** | [rotterdam.nl/bomen](https://www.rotterdam.nl/bomen) · [monumentale-bomen](https://www.rotterdam.nl/monumentale-bomen) | — | Kaart kapvergunningen, monumentale bomen | **Bronvermelding** (geen data-ophaal) | Publiek · — | Bronvermelding in tab **Bomen & Groen** |
| 20 | **Rotterdam Natuurlijk! projectpagina** | [rotterdamnatuurlijk.nl/project/rotterdam-kapt](https://rotterdamnatuurlijk.nl/project/rotterdam-kapt/) | — | Verzameling kapvergunningen | **Bronvermelding** | Publiek · — | Bronvermelding in tab **Bomen & Groen** |
| 21 | **Incidentele persbronnen** | [desteronline.nl](https://www.desteronline.nl) · [vandaagenmorgen.nl](https://www.vandaagenmorgen.nl) · [omgevingsalert.nl](https://www.omgevingsalert.nl) | — | Context/bronvermelding bij specifieke zaken | **Handmatig** | Publiek · incidenteel | Bronvermelding in tab **Juridische uitspraken** |

### Methodologische bronnen (rekenmodellen)

| Bron | Hyperlink | Wat | Hoe gebruikt | Gebundeld in (inzicht) |
|---|---|---|---|---|
| i-Tree Eco Nederland | [itreetools.org — Benefits of Trees NL (PDF)](https://www.itreetools.org/documents/511/The_Benefits_of_Trees_Results_of_i-Tree_Eco_in_the_Netherlands.pdf) · [interceptiemodel (PDF)](https://www.itreetools.org/eco/resources/iTree_Eco_Precipitation_Interception_Model_Descriptions.pdf) | CO₂, waterafvang, luchtzuivering per m² kroon | Constanten in `ITREE`-blok in code | Tab **Compensatie** + **Parkhaven** (verliezen per indicator) |
| EuroTrees — Norminstituut Bomen | [norminstituutbomen.nl/eurotrees](https://www.norminstituutbomen.nl/eurotrees/) | €-waarde per m² kroon / m³ kroonvolume | Constanten in code | Tab **Compensatie** + **Parkhaven** (boombaten in euro) |
| TU Delft (2025) — i-Tree 2.0-NL | [tudelft.nl — bomen als stadsairco](https://www.tudelft.nl/2025/io/juli/tu-delft-toont-aan-dat-bomen-echt-als-natuurlijke-stadsairco-werken) | Luchtverkoeling tot 2,6 °C | Bronvermelding bij koeling | Tab **Compensatie** (verdamingskoeling) |

## 2. Rekenmethodes

Alle formules zitten in het dashboard zelf (`ITREE`-blok in `RotterdamGroenDashboard.tsx`) en worden geverifieerd door `compensatiemodel-controle.py`.

| Onderdeel | Methode / formule | Bron van de methode |
|---|---|---|
| CO₂-vastlegging | 1,32 kg CO₂ per m² kroon per jaar (volwassen, kroon 40–60 m²); 1,46 kg/m² (jonge aanplant, kroon ≤20 m²). Per boom ook de vastgelegde CO₂-voorraad | i-Tree Eco NL |
| Waterafvang | 21,2 liter per m² kroon per jaar (volwassen); 8,9 L/m² (jong) | i-Tree-interceptiemodel |
| Luchtzuivering | 8,7 gram per m² kroon per jaar (volwassen); 3,7 g/m² (jong) | i-Tree Eco NL |
| Verdamingskoeling | 0,68 kWh per verdampte liter neerslag (2,45 MJ/L) × waterafvang | i-Tree-interceptiemodel; luchtverkoeling tot 2,6 °C volgens TU Delft / i-Tree 2.0-NL (2025) |
| Boombaten (euro) | € 15,97 per m² kroon per jaar (volwassen); € 8,19/m² (jong); alternatief kroonvolume × € 2,52 | EuroTrees — Norminstituut Bomen |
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

## 4. Traceerbaarheid per kerncijfer (wetenschappelijk-objectieve verificatie)

Elk kerncijfer dat het dashboard toont is tot op de bron te herleiden: waarde → bron → hoe opgehaald → hoe te verifiëren. Dezelfde karakters staan in de datablokken van `dashboard.html` / `RotterdamGroenDashboard.tsx` (zoek op de constante-naam).

| Kerncijfer in dashboard | Waarde | Bron (link) | Ophalen | Verifiëren |
|---|---|---|---|---|
| Laatst bijgewerkt | 19-11-2026 08:00 | OpenBesluitvorming export | `laad-raadsdata.py` (constante `We`) | run script, vergelijk timestamp |
| Aantal moties / voorstellen | 668 / 44 | [OpenBesluitvorming API](https://openbesluitvorming.nl/api/export/snapshot?source=rotterdam&cursor={}&limit=200) | API-export; tellingen gecheckt tegen officiële uitslag | `python3 laad-raadsdata.py --offline` valideert elke stemtelling |
| Stemmen per motie (v/t/x/−) | per zetel | OpenBesluitvorming + RIS | API + handmatige bronlink per besluit | idem; bronlink in datablok |
| Partijen / zetels / coalitie | 17 partijen; coalitie PRO+D66+VVD+CDA+Volt | Raadsledenlijst (constante `yt`/`Lt`) | RIS Rotterdam | gemeenteraad.rotterdam.nl |
| Bomen in register | ca. 194.000 | [Bomenregister ArcGIS](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0) | live count-query in browser | query zelf: `.../query?where=AANWEZIGHEID='Aanwezig'&returnCountOnly=true&f=json` |
| Kapvergunningen (kaart) | laatste 500 | [FeatureServer](https://services.arcgis.com/zP1tGdLpGvt2qNJ6/arcgis/rest/services/Kapvergunningen_bomen_openbaar/FeatureServer/0) | live query in browser | idem met `resultRecordCount=500` |
| Bomenbalans | 2024 +536, 2025 +1.155 | [Bomenbalans gemeente](https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864) | handmatig overgenomen met datum | document openen en totalen vergelijken |
| Boomkroonbedekking gemeente | 10,0% (29.533.306 m² / 294.298.579 m²) | [Klimaateffectatlas](https://www.klimaateffectatlas.nl/nl/boomkroonbedekking) (meting apr 2025) | constanten `KROON_OPP_M2`, `GEMEENTE_OPP_M2` | atlas-kaart + deling herberekenen |
| Kroon per inwoner | 43,9 m² (29.533.306 / 672.565) | Klimaateffectatlas + `INWONERS` | constante in code | deling herberekenen |
| Bomen per deelgebied | West 19.763 · Centrum 17.635 · Oost 44.030 · Charlois 16.667 · Zuid 12.285 · IJsselmonde 17.304 | Bomenregister + wijkindeling | momentopname in code | ArcGIS-query per deelgebied |
| Juridische uitspraken | 28 zaken | [Raad van State](https://www.raadvanstate.nl) + [rechtspraak.nl](https://uitspraken.rechtspraak.nl) | handmatig gecureerd, ECLI/@-link per zaak | elke link in datablok volgen |
| Parkhaven 19: kap | 159 bomen, 550 m² bosplantsoen, 9.301 m² kroon | Kapvergunning 30-10-2025 (GMB-2025-470477) + [Bomenspotter](https://bomenspotter.nl/) | handmatig; 159 gekoppelde bomen | gemeenteblad + bomenspotter-links |
| Parkhaven 19: herplantplicht | 236 bomen (Opa 5.1.1), 6.626 m² volgroeid | zelfde vergunning | drie klassen; volgroeid kroon = π×d²/4 per klasse | `compensatiemodel-controle.py` |
| Compensatie-indicatoren | zie BEREKENINGEN.md §1–§4 | i-Tree NL + EuroTrees + TU Delft | constanten `ITREE` in code | `python3 compensatiemodel-controle.py` (OK/FOUT per check) |
| NHV-label per voorstel | conform/strijdig/neutraal | [Verordening (EU) 2024/1991](https://cobra-groeninzicht.nl/producten/natuurherstelverordening/), art. 8 | handmatige classificatie per voorstel | tekst art. 8 + kaartviewer vergelijken |

**Ondergrens van objectiviteit:** geen enkel cijfer in het dashboard komt uit een ongedocumenteerde bron — elke rij hierboven heeft een bronlink én een manier om het zelf opnieuw op te halen/berekenen.

## 5. Nieuwe aanplant: vier vindplaatsen

Inzicht in aanplant is op vier plekken te vinden, elk met een eigen soort informatie:

1. **Gerealiseerde aanplant (achteraf): de jaarlijkse Bomenbalans.** Officiële telling van wat er daadwerkelijk is geplant en gekapt, per gebied. Over 2025 kwamen er 1.155 bomen bij ([De Havenloods](https://www.dehavenloods.nl)); de balans zelf staat in het raadsinformatiesysteem, bijv. de [bomenbalans 2024](https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864). **Reikwijdte:** alleen gemeentebezit onder Stadsbeheer — dus zonder haven, begraafplaatsen, volkstuinen en bouwterreinen.
2. **Geplande vervangingsaanplant: de Bomenvervangingskaart.** Op [kaartlaag.rotterdam.nl/bomenvervangingskaart](https://kaartlaag.rotterdam.nl/bomenvervangingskaart) staat per gekapte (dode of gevaarlijke) boom of er op dezelfde plek een nieuwe terugkomt, inclusief planning. Beste plek om te controleren of de herplantbelofte wordt nagekomen; de voortgang van het Bomenfonds staat in de [bomenbalans 2024](https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864).
3. **Beleidskaders en begrotingsafspraken (vooraf).** Omvang van de plannen in raadsstukken en begrotingen, o.a. het groenprogramma waarmee Rotterdam over vier jaar 57 miljoen euro uittrekt voor ca. 20 hectare extra groen ([Platform Rotterdamse Volkstuinen](https://www.vandaagenmorgen.nl)). Oudere kaders: motie Babybomen (2014) + jaarlijkse rapportage daarover in de bomenbalans. Zoeken in [rotterdamraad.bestuurlijkeinformatie.nl](https://rotterdamraad.bestuurlijkeinformatie.nl) op "bomen" of "groenprogramma".
4. **Ruwe data (real time): het bomenregister.** De [ArcGIS-laag Bomen](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0) (199.318 records, veld `AANWEZIGHEID`) laat zien welke bomen er nu daadwerkelijk staan en welke als "niet aanwezig" staan. Er bestaat **geen** apart open-data register van geplande aanplant — de kapvergunningen in het dashboard helpen dus alleen bij de afname, niet bij toekomstige aanplant ([De Bomenridders](https://www.desteronline.nl)).

**Praktisch voor Rotterdam Natuurlijk!:** de enige plek waar het volledige pad van kap naar herplant één-op-één te controleren is, is de **Bomenvervangingskaart in combinatie met de jaargang bomenbalans**. Als de kaart of de balans niet actueel of onvolledig wordt bijgehouden, ligt daar een dossierwaardig informatieverzoek of Woo-verzoek.
