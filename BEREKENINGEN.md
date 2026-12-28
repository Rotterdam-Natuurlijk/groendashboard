# Berekeningen — controleerbaar overzicht

Alle berekeningen achter de tabbladen **Bomen & Groen**, **Parkhaven**, **Compensatie** en **NHV**, met formules en uitgewerkte voorbeelden. Automatische controle: `python3 compensatiemodel-controle.py` (checkt elke telling hieronder tegen de bronwaarden).

## 1. Constanten (uit `ITREE`-blok in `RotterdamGroenDashboard.tsx`)

| Constante | Waarde | Betekenis |
|---|---|---|
| `co2KgPerM2` | 1,32 kg/m²/jr | CO₂-vastlegging per m² kroon (volwassen, kroon 40–60 m²) |
| `co2JongKgPerM2` | 1,46 kg/m²/jr | CO₂ per m² (jonge aanplant, kroon ≤ 20 m²) |
| `waterLPerM2` | 21,2 L/m²/jr | waterafvang per m² kroon (volwassen) |
| `waterJongLPerM2` | 8,9 L/m²/jr | waterafvang (jong) |
| `luchtGPerM2` | 8,7 g/m²/jr | luchtzuivering per m² kroon (volwassen) |
| `luchtJongGPerM2` | 3,7 g/m²/jr | luchtzuivering (jong) |
| `eurPerM2` | € 15,97/m²/jr | jaarbaten per m² kroon (volwassen, EuroTrees) |
| `eurJongPerM2` | € 8,19/m²/jr | jaarbaten (jong, EuroTrees) |
| `kwhPerL` | 0,68 kWh/L | verdampingskoeling per liter (2,45 MJ/L, i-Tree-interceptie) |

Klasse-kengetallen Parkhaven (Bomenspotter/Cobra, monster 853 bomen, i-Tree ECO NL + EuroTrees, geraadpleegd 15-11-2026) — gebruikt in `compensatiemodel-controle.py`:

| max kroon | CO₂ kg/m²/jr | water L/m²/jr | lucht g/m²/jr | € /m²/jr |
|---|---|---|---|---|
| ≤ 20 m² | 1,46 | 8,9 | 3,74 | 8,19 |
| ≤ 40 m² | 1,49 | 20,9 | 8,60 | 16,08 |
| ≤ 60 m² | 1,32 | 21,2 | 8,70 | 15,97 |
| > 60 m² | (schaduw: 24,1 L en 9,97 g per m²) | | | |

## 2. Generieke formules (tab Compensatie — per hectare kroonoppervlak `ha`)

In code (TSX):
```
ton1    = ha × 10.000 × co2KgPerM2  / 1000          → ton CO₂/jr   (jong: co2JongKgPerM2)
mlnl2   = ha × 10.000 × waterLPerM2 / 1.000.000     → mln liter water/jr (jong: waterJongLPerM2)
mlnkwh2 = ha × 10.000 × waterLPerM2 × 0,68 / 1e6    → mln kWh koeling/jr
kg0     = ha × 10.000 × luchtGPerM2 / 1000          → kg luchtzuivering/jr (jong: luchtJongGPerM2)
eur0    = ha × 10.000 × eurPerM2                   → € jaarbaten (jong: eurJongPerM2)
```

**Uitgewerkt voorbeeld — 1 ha volgroeid kroon (10.000 m²):**
- CO₂: 10.000 × 1,32 = 13.200 kg = **13,2 ton/jr**
- Water: 10.000 × 21,2 = 212.000 L = **0,21 mln L/jr**
- Koeling: 212.000 × 0,68 = **144.160 kWh = 0,14 mln kWh/jr**
- Lucht: 10.000 × 8,7 g = 87.000 g = **87 kg/jr**
- Baten: 10.000 × € 15,97 = **€ 159.700/jr**

**1 ha jonge aanplant:** 14,6 ton CO₂ · 0,09 mln L · 0,06 mln kWh · 37 kg lucht · € 81.900.

## 3. Parkhaven 19 (tab Parkhaven) — worked example

**Invoer (kapzijde, 159 bomen):** kroon 9.301 m² (gem. 58,5 m²/boom), kroonvolume 61.513 m³, CO₂-voorraad 112.791 kg, boomwaarde € 980.519.

| Indicator | Berekening | Resultaat (kap) |
|---|---|---|
| CO₂/jr | 9.301 m² via klasse-kengetallen | **10.627 kg** (≈ 10,6 ton) |
| Water/jr | idem | **157.454 L** |
| Koeling/jr | 157.454 L × 0,68 kWh/L | **107.069 kWh** (107.068,72) |
| Lucht/jr | idem | **64,9 kg** |
| Baten/jr | kroonvolume × EuroTrees | **€ 155.013** |

**Herplantplicht (Opa 5.1.1): 236 bomen** in 3 klassen (40 groot 8–12 m, 99 middel 4–8 m, 97 klein ≤4 m; volgroeid kroon = cirkel bij midden-diameter: π×d²/4). Volgroeid totaal: **6.626 m²**.

| Indicator | Berekening | Resultaat (volgroeid) |
|---|---|---|
| CO₂/jr | 6.626 m² via kengetallen | **9.099 kg** → per boom 9.099/236 = **38,6 kg** |
| Water/jr | | **140.317 L** → per boom **595 L** |
| Koeling/jr | 140.317 × 0,68 | **95.416 kWh** |
| Lucht/jr | | **58 kg** → per boom **246 g** |
| Baten/jr | | **€ 118.830** → per boom **€ 503,52** |
| Schaduw | 6.626 m² vs 9.301 m² kap | **71% van de kap** |

**Rekeneenheid-check (per volgroeide herplantboom):** 38,6 kg CO₂ · 595 L · 246 g · € 503,52 · koeling 595 × 0,68 = 404,3 ≈ "circa 405 kWh".

## 4. Losse boom analyse (tab Compensatie — Boom A / Boom B uit controle-script)

Formule: `n = ceil(jaarwaarde boom / jaarwaarde per herplantboom)`; koeling = water × 0,68; compleet-jaar = jaar waarop n herplantbomen de jaarwaarde evenaren; voorraad teruggebouwd = jaar waarop CO₂-voorraad is ingehaald.

**Boom A** (385 kg CO₂, 9.200 L, 3.795 g, € 10.407,60, voorraad 9.708 kg):
- n: CO₂ ⌈385/38,55⌉ = **10** · water ⌈9.200/594,56⌉ = **16** · lucht ⌈3.795/245,8⌉ = **16** · € ⌈10.407,6/503,52⌉ = **21**
- koeling: 9.200 × 0,68 = **6.256 kWh/jr**
- compleet-jaren: CO₂ 2063, water 2061, lucht 2060, € 2062 · CO₂-voorraad terug rond **2060**

**Boom B** (244 kg, 3.700 L, 1.540 g, € 4.208,40, voorraad 3.909 kg):
- n: 7 / 7 / 7 / 9 · koeling 3.700 × 0,68 = **2.516 kWh/jr** · compleet 2051/2054/2054/2057 · voorraad 2048
- schaduwindicatie: Boom A 382 m² (water) / 381 m² (lucht); Boom B 154 m²

## 5. Bomen & Groen — gemeente- en wijkcijfers

| Grootheid | Formule | Waarde |
|---|---|---|
| Boomkroonbedekking gemeente | 29.533.306 m² kroon ÷ 294.298.579 m² gemeenteopp. | **10,0%** |
| Kroon per inwoner | 29.533.306 m² ÷ 672.565 inwoners | **43,9 m²** |
| Per deelgebied (ha, aandeel) | openbaar 2.139 ha (72%) · particulier 516 (17%) · water 204 (7%) · overig 94 (3%) | 100% |
| Bomen per deelgebied | West 19.763 · Centrum 17.635 · Oost 44.030 · Charlois 16.667 · Zuid 12.285 · IJsselmonde 17.304 | som ≈ 127.684 (register subset) |
| Bomenbalans | aangeplant − verwijderd per jaar | 2024: **+536**, 2025: **+1.155** |
| Kroonlabel per wijk | ≥30% voldoet · ≥20% richting 30% · ≥10% onderweg · <10% opgave | NHV-doel 30% |
| Wijk-KPI: kroon per wijkbewoner | (ha kroon × 10.000 m²) ÷ inwoners wijk | Rotterdam West: 100 ha × 10.000 ÷ 76.883 = **13,0 m²** |
| Wijk-KPI: bomen per wijkbewoner (schatting) | m² per inwoner ÷ GEM_KROON_PER_BOOM (43 m²) | Rotterdam West: 13,0 ÷ 43 = **0,30** |
| Boom-smiley (BoomSmiley) | pct ≥30 → 3 vol · ≥20 → 2 half vol · ≥10 → 1 paar blaadjes · <10 → 0 kaal | boomNiveau(pct) |
| Bomenregister live | ArcGIS count: `AANWEZIGHEID='Aanwezig'` | ca. 194.000 |

## 6. Zelf controleren

```bash
python3 compensatiemodel-controle.py
```
Print per check `OK/FOUT` met berekende vs. verwachte waarde (o.a. alle waarden in §3–§4). Nieuwe boom toevoegen kan via `analyse_boom("Boom C", …)` in het script.
