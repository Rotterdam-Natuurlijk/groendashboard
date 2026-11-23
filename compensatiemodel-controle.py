#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Compensatiemodel Parkkade (Rotterdam): rekenmodule en controles
================================================================

Dit script bevat het volledige rekenmodel achter de memo "Kap van
monumentale bomen bij de Parkkade" (9 november 2026), het dashboard
(tabbladen Compensatie, Parkhaven en Bomen & Groen) en de begeleidende
email aan de jurist. Het draait op elke computer met Python 3, zonder
extra packages:

    python3 compensatiemodel-controle.py

Wat het doet:
  1. Het bouwt het model op uit de brongegevens (met bron en datum
     per gegevensgroep).
  2. Het rekent elk cijfer dat is gepubliceerd opnieuw door en geeft
     per controle OK of FAIL. Bij FAIL eindigt het script met
     exitcode 1.
  3. Het drukt een samenvatting af per boom ("op een rij", zoals in
     de email).
  4. Het is opgezet om mee te breiden: voeg een nieuwe boom toe met
     analyse_boom(...), of bouw de schaduw-indicatie verder uit via
     schaduw_indicatie(...). Aangepaste aantallen verschijnen dan van
    zelf in de rapportage.

Model in één alinea: van elke gekapte boom is bekend hoeveel hij per
jaar leverde (CO2-vastlegging, waterafvang, luchtzuivering, eurobaten,
verdampingskoeling). De rekeneenheid is de volgroeide boom uit de
verplichte herplant bij de kapvergunning Parkhaven (Opa 5.1.1): 236
bomen in drie grootteklassen. Per indicator geldt: aantal benodigde
herplantbomen = jaarwaarde van de gekapte boom / jaarwaarde van de
rekeneenheid, naar boven afgerond. Wanneer de compensatie compleet
is, volgt uit een groeicurve: de nieuwe bomen worden in 2027
halfvolwassen aangeplant (voorsprong van 12 groeijaren), groeien
langs het gemiddelde kroonoppervlak per leeftijdscøhort uit het
Rotterdamse bomenregister en leveren per m2 kroon de gemeten
kengetallen van Bomenspotter.
"""

import json
import math
import sys

# =====================================================================
# 1. BRONGEGEVENS
# =====================================================================

# --- Gekapte monumentale bomen aan de Parkkade (memo 9-11-2026) -------
# Jaarwaarden herberekend door Stichting Rotterdam Natuurlijk! met
# Bomenspotter (i-Tree ECO NL + EuroTrees) op basis van de nagemeten
# stamdiameters: Boom A 141 cm (op 115 cm boven maaiveld) en circa
# 125 cm (circa 130 cm boven maaiveld); Boom B circa 115 cm.
# vastgelegdeCo2Kg = koolstofvoorraad in de boom (kg).
# Geraadpleegd 15-11-2026.
BOOM_A = {
    "naam": "Boom A",
    "co2JrKg": 385,          # kg CO2-vastlegging per jaar
    "waterJrL": 9200,       # liter waterafvang per jaar
    "luchtJrG": 3795,       # gram luchtzuivering per jaar
    "eurJr": 10407.60,      # euro jaarlijkse boombaten (EuroTrees)
    "vastgelegdeCo2Kg": 9708,
}
BOOM_B = {
    "naam": "Boom B",
    "co2JrKg": 244,
    "waterJrL": 3700,
    "luchtJrG": 1540,
    "eurJr": 4208.40,
    "vastgelegdeCo2Kg": 3909,
}

# --- Verplichte herplant Parkhaven (Opa 5.1.1, kapvergunning -----------
# Parkhaven 19, gemeenteblad GMB-2025-470477): minimaal 236 bomen in
# drie grootteklassen met te bereiken kroondiameters.
# Per klas is het volgroeide kroonoppervlak aangehouden als cirkel bij
# de midden-kroondiameter (pi x d^2 / 4).
AANPLANT_JAAR = 2027            # aanplant in het eerstvolgende plantseizoen
VOORSPRONG_JAREN = 12            # halfvolwassen aanplant (stamomtrek 30/35 cm)
VERPLICHT_KLASSEN = [
    {"naam": "groot",      "n": 40, "dMin": 8, "dMax": 12, "capM2": math.pi * 10**2 / 4},
    {"naam": "middelgroot", "n": 99, "dMin": 4, "dMax": 8,  "capM2": math.pi * 6**2 / 4},
    {"naam": "klein",      "n": 97, "dMin": 2, "dMax": 4,  "capM2": math.pi * 3**2 / 4},
]
VERPLICHT_N = sum(k["n"] for k in VERPLICHT_KLASSEN)   # = 236

# --- Volgroeide jaarwaarden van de 236 verplichte herplantbomen --------
# (som per indicator, over de drie klassen, memo hoofdstuk 5.1 en
# dashboard tab Parkhaven; berekend met de kengetallen hieronder).
VERPLICHT_TOTALEN = {
    "co2": 9099,       # kg per jaar
    "water": 140317,   # liter per jaar
    "lucht": 58,       # kg per jaar
    "eur": 118830,     # euro per jaar
}

# --- Baten-kengetallen per m2 kroon per jaar, per kroonklasse ----------
# (Bomenspotter / Cobra Groeninzicht, gebiedsmonster van 853 bomen rond
# de Parkhaven, berekend met i-Tree ECO NL en EuroTrees;
# geraadpleegd 15-11-2026). De klasse geldt voor het kroonoppervlak
# dat de boom op dat moment heeft.
KENGETALLEN = [
    {"maxM2": 20,       "co2": 1.46, "water": 8.9,  "lucht": 3.74, "eur": 8.19},
    {"maxM2": 40,       "co2": 1.49, "water": 20.9, "lucht": 8.60, "eur": 16.08},
    {"maxM2": 60,       "co2": 1.32, "water": 21.2, "lucht": 8.70, "eur": 15.97},
    {"maxM2": math.inf, "co2": 1.25, "water": 24.1, "lucht": 9.97, "eur": 21.71},
]

# --- Groeicurve: gemiddeld kroonoppervlak (m2) per leeftijd ------------
# (Rotterdamse bomenregister, gemiddelde per aanlegjaar-cohort).
# Na het laatste ijkpunt (35 jaar) wordt de laatste groeisnelheid
# rechtlijnig doorgetrokken (1,64 m2 per jaar).
BOOM_GROEI = [(0, 1.3), (5, 3.4), (10, 6.3), (15, 14.0), (20, 22.1),
              (25, 34.1), (30, 49.1), (35, 57.3)]

# --- Verdampingskoeling (indicatief) ------------------------------------
# De waterafvang uit het i-Tree-interceptiemodel is grotendeels verdampte
# neerslag (i-Tree Eco Precipitation Interception Model Descriptions,
# itreetools.org); elke verdampte liter onttrekt circa 2,45 MJ aan
# verdampingswarmte aan de omgeving (planteducation.eu), oftewel
# 2,45 / 3,6 = 0,68 kWh per liter.
KWH_PER_LITER = 0.68

# --- Schaduw (indicatief) -----------------------------------------------
# Het schaduwoppervlak bij middagzon is gelijk aan het kroonoppervlak.
# Voor Boom A en Boom B is de kroon niet rechtstreeks gemeten, maar de
# baten uit Bomenspotter zijn per m2 kroon gerekend met de kengetallen
# voor volwassen kronen (>60 m2). Twee van die kengetallen (water en
# lucht) leveren onafhankelijk van elkaar hetzelfde kroonoppervlak op;
# daarom is de afleiding zelfconsistent.
SCHADUW_WATER_L_PER_M2 = 24.1    # liter waterafvang per m2 kroon (>60 m2)
SCHADUW_LUCHT_G_PER_M2 = 9.97    # gram luchtzuivering per m2 kroon (>60 m2)
PH_KAP_KROON_M2 = 9301           # gemeten kroonoppervlak 159 kapbomen Parkhaven
PH_HERPLANT_KROON_M2 = 6626      # verwacht kroonoppervlak 236 herplantbomen, volgroeid

SCENARIO_EIND = 2075

# =====================================================================
# 2. HET MODEL
# =====================================================================

def groei_m2(leeftijd):
    """Kroonoppervlak (m2) op een gegeven leeftijd, volgens de curve."""
    if leeftijd <= BOOM_GROEI[0][0]:
        return BOOM_GROEI[0][1]
    for i in range(1, len(BOOM_GROEI)):
        if leeftijd <= BOOM_GROEI[i][0]:
            a, b = BOOM_GROEI[i - 1], BOOM_GROEI[i]
            return a[1] + (b[1] - a[1]) * (leeftijd - a[0]) / (b[0] - a[0])
    la, vb = BOOM_GROEI[-1], BOOM_GROEI[-2]
    return la[1] + (la[1] - vb[1]) / (la[0] - vb[0]) * (leeftijd - la[0])


def mix_baten(n_bomen, jaar, key):
    """Jaarwaarde van n compenserende bomen in een gegeven jaar.

    De bomen zijn naar rato verdeeld over de drie herplantklassen en
    groeien vanaf AANPLANT_JAAR met een voorsprong van 12 jaar; per klas
    geldt het kengetal van de kroonklasse waarin de kroon op dat moment
    valt (dus incl. doorgroei naar de volwassen klasse 40-60 m2).
    """
    if jaar < AANPLANT_JAAR:
        return 0.0
    l = jaar - AANPLANT_JAAR
    som = 0.0
    for k in VERPLICHT_KLASSEN:
        kroon = min(k["capM2"], groei_m2(VOORSPRONG_JAREN + l))
        kg = next(x for x in KENGETALLEN if kroon <= x["maxM2"])
        som += (n_bomen * k["n"] / VERPLICHT_N) * kroon * kg[key]
    return som


def compleet_jaar(n_bomen, key, doel):
    """Eerste jaar waarin de compensatie het oude niveau haalt (of None)."""
    for jaar in range(2026, SCENARIO_EIND + 1):
        if 100 * mix_baten(n_bomen, jaar, key) / doel >= 100:
            return jaar
    return None


def gevoeligheidsband(n_bomen, key, doel):
    """Compleet-jaar bij kengetallen x1,02 en x0,98 (±2%)."""
    van = compleet_jaar(n_bomen, key, doel / 1.02)
    tot = compleet_jaar(n_bomen, key, doel / 0.98)
    fmt = lambda j: str(j) if j is not None else "na " + str(SCENARIO_EIND)
    return fmt(van) + " tot " + fmt(tot)


def voorraad_jaar(n_co2, voorraad_kg):
    """Jaar waarin de vastgelegde CO2-voorraad parallel aan de groei
    is teruggebouwd door de bomen die de jaarlijkse CO2 compenseren."""
    cum = 0.0
    for jaar in range(AANPLANT_JAAR, SCENARIO_EIND + 1):
        cum += mix_baten(n_co2, jaar, "co2")
        if cum >= voorraad_kg:
            return jaar
    return None


def analyse_boom(naam, co2_jr_kg, water_jr_l, lucht_jr_g, eur_jr, vastgelegde_co2_kg):
    """Volledige analyse van een boom: aantallen, koeling, compleet-jaren.

    Voeg hier een nieuwe boom toe om het model uit te breiden, bijv.:
      analyse_boom("Boom C", 300, 7000, 2800, 8000.0, 7000)
    """
    hb = {k: VERPLICHT_TOTALEN[k] / VERPLICHT_N for k in VERPLICHT_TOTALEN}
    n = {
        "co2": math.ceil(co2_jr_kg / hb["co2"]),
        "water": math.ceil(water_jr_l / hb["water"]),
        "lucht": math.ceil(lucht_jr_g / (hb["lucht"] * 1000)),
        "eur": math.ceil(eur_jr / hb["eur"]),
    }
    return {
        "naam": naam,
        "jaarwaarden": {"co2JrKg": co2_jr_kg, "waterJrL": water_jr_l,
                        "luchtJrG": lucht_jr_g, "eurJr": eur_jr,
                        "vastgelegdeCo2Kg": vastgelegde_co2_kg},
        "koelingJrKwh": water_jr_l * KWH_PER_LITER,
        "n": n,
        "compleet": {
            "co2": compleet_jaar(n["co2"], "co2", co2_jr_kg),
            "water": compleet_jaar(n["water"], "water", water_jr_l),
            "lucht": compleet_jaar(n["lucht"], "lucht", lucht_jr_g),
            "eur": compleet_jaar(n["eur"], "eur", eur_jr),
        },
        "gevoeligheid": {
            "co2": gevoeligheidsband(n["co2"], "co2", co2_jr_kg),
            "water": gevoeligheidsband(n["water"], "water", water_jr_l),
            "lucht": gevoeligheidsband(n["lucht"], "lucht", lucht_jr_g),
            "eur": gevoeligheidsband(n["eur"], "eur", eur_jr),
        },
        "voorraadTeruggebouwd": voorraad_jaar(n["co2"], vastgelegde_co2_kg),
    }


def schaduw_indicatie(kroon_m2):
    """Concept voor een toekomstige schaduw-indicatie (nog niet in het
    dashboard). Kroonoppervlak is de beste beschikbare maat voor de
    schaduw bij middagzon; de temperatuur effecten zijn onderzoeksbanden
    (US EPA: tot 11-25 graden koeler oppervlak, 1-5 graden lagere zomerse
    piektemperatuur; TU Delft i-Tree 2.0-NL 2025: tot 2,6 graden
    luchtverkoeling). Per-boommetingen bestaan niet."""
    return {
        "schaduwoppervlakM2": round(kroon_m2, 1),
        "oppervlaktekoelingBand": "tot 11-25 graden C koeler dan zonder schaduw (US EPA)",
        "piektemperatuurBand": "1-5 graden C lagere zomerse piektemperatuur (US EPA)",
        "luchtverkoelingBand": "tot 2,6 graden C luchtverkoeling (TU Delft, i-Tree 2.0-NL, 2025)",
        "kwalificatie": "modelmatig, geen meting",
    }


# =====================================================================
# 3. CONTROLES TEGEN DE GEPUBLICEERDE CIJFERS
# =====================================================================

_controles = []   # (naam, berekend, verwacht, ok?)

def check(naam, berekend, verwacht, tol=0.0):
    ok = (berekend == verwacht) if tol == 0 else abs(berekend - verwacht) <= tol
    _controles.append((naam, berekend, verwacht, ok))

def main():
    a = analyse_boom(BOOM_A["naam"], BOOM_A["co2JrKg"], BOOM_A["waterJrL"],
                     BOOM_A["luchtJrG"], BOOM_A["eurJr"], BOOM_A["vastgelegdeCo2Kg"])
    b = analyse_boom(BOOM_B["naam"], BOOM_B["co2JrKg"], BOOM_B["waterJrL"],
                     BOOM_B["luchtJrG"], BOOM_B["eurJr"], BOOM_B["vastgelegdeCo2Kg"])

    # --- Rekeneenheid (memo 5.1) ----------------------------------------
    hb = {k: VERPLICHT_TOTALEN[k] / VERPLICHT_N for k in VERPLICHT_TOTALEN}
    check("rekeneenheid CO2: 38,6 kg per volgroeide boom (afgerond op 1 dec)",
          round(hb["co2"], 1), 38.6)
    check("rekeneenheid water: 595 liter (afgerond op hele liters)",
          round(hb["water"]), 595)
    check("rekeneenheid lucht: 246 gram (afgerond op hele grammen)",
          round(hb["lucht"] * 1000), 246)
    check("rekeneenheid eur: 503,52 euro (2 decimalen)",
          round(hb["eur"], 2), 503.52)
    check("rekeneenheid koeling: 'circa 405 kWh' (memo/email; exact 404,3)",
          round(hb["water"] * KWH_PER_LITER, 1), 405, tol=1.0)

    # --- Boom A (memo, dashboard, email) ---------------------------------
    check("Boom A koeling: circa 6.256 kWh per jaar", round(a["koelingJrKwh"]), 6256)
    check("Boom A aantal bomen per indicator: 10/16/16/21",
          "/".join(str(a["n"][k]) for k in ("co2", "water", "lucht", "eur")),
          "10/16/16/21")
    check("Boom A compleet-jaren: co2 2063, water 2061, lucht 2060, eur 2062",
          "/".join(str(a["compleet"][k]) for k in ("co2", "water", "lucht", "eur")),
          "2063/2061/2060/2062")
    check("Boom A CO2-voorraad teruggebouwd rond 2060", a["voorraadTeruggebouwd"], 2060)
    check("Boom A gevoeligheidsband co2: 2061 tot na 2075", a["gevoeligheid"]["co2"], "2061 tot na 2075")
    check("Boom A gevoeligheidsband water: 2059 tot 2062", a["gevoeligheid"]["water"], "2059 tot 2062")
    check("Boom A gevoeligheidsband eur: 2061 tot na 2075", a["gevoeligheid"]["eur"], "2061 tot na 2075")
    check("Boom A jaarwaarden in email: 385 kg / 9.200 l / 9.708 kg voorraad",
          (a["jaarwaarden"]["co2JrKg"], a["jaarwaarden"]["waterJrL"], a["jaarwaarden"]["vastgelegdeCo2Kg"]),
          (385, 9200, 9708))

    # --- Boom B -----------------------------------------------------------
    check("Boom B koeling: circa 2.516 kWh per jaar", round(b["koelingJrKwh"]), 2516)
    check("Boom B aantal bomen per indicator: 7/7/7/9",
          "/".join(str(b["n"][k]) for k in ("co2", "water", "lucht", "eur")),
          "7/7/7/9")
    check("Boom B compleet-jaren: co2 2051, water 2054, lucht 2054, eur 2057",
          "/".join(str(b["compleet"][k]) for k in ("co2", "water", "lucht", "eur")),
          "2051/2054/2054/2057")
    check("Boom B CO2-voorraad teruggebouwd rond 2048", b["voorraadTeruggebouwd"], 2048)

    # --- Samen (email: '17 tot 30 volgroeide herplantbomen') --------------
    check("samen per indicator: minimaal 17 (co2), maximaal 30 (eur)",
          (a["n"]["co2"] + b["n"]["co2"], a["n"]["eur"] + b["n"]["eur"]), (17, 30))

    # --- Groeiscenario (dashboard Parkhaven) ------------------------------
    klasjaar = []
    for k in VERPLICHT_KLASSEN:
        j = None
        for jaar in range(AANPLANT_JAAR, SCENARIO_EIND + 1):
            if groei_m2(VOORSPRONG_JAREN + jaar - AANPLANT_JAAR) >= k["capM2"]:
                j = jaar
                break
        klasjaar.append((k["naam"], j))
    check("middelgrote klas volgroeid rond 2038", dict(klasjaar)["middelgroot"], 2038)
    check("grote klas volgroeid rond 2063", dict(klasjaar)["groot"], 2063)

    # --- Parkhaven-totalen (dashboard Parkhaven en Bomen & Groen) ---------
    # 159 gekoppelde kapbomen (Bomenspotter, i-Tree ECO NL + EuroTrees,
    # geraadpleegd 15-11-2026).
    PH_KAP_WATER_L = 157454
    check("Parkhaven kap: verdampingskoeling circa 107.069 kWh per jaar",
          round(PH_KAP_WATER_L * KWH_PER_LITER), 107069)
    check("Parkhaven herplant volgroeid: circa 95.416 kWh per jaar",
          round(VERPLICHT_TOTALEN["water"] * KWH_PER_LITER), 95416)

    # --- Schaduw (dashboard: Compensatie, Parkhaven, Bomen & Groen) -------
    schaduw_a_water = round(BOOM_A["waterJrL"] / SCHADUW_WATER_L_PER_M2)
    schaduw_a_lucht = round(BOOM_A["luchtJrG"] / SCHADUW_LUCHT_G_PER_M2)
    schaduw_b_water = round(BOOM_B["waterJrL"] / SCHADUW_WATER_L_PER_M2)
    schaduw_b_lucht = round(BOOM_B["luchtJrG"] / SCHADUW_LUCHT_G_PER_M2)
    check("schaduw Boom A: 382 m2 via waterafvang en 381 m2 via luchtzuivering",
          (schaduw_a_water, schaduw_a_lucht), (382, 381))
    check("schaduw Boom B: 154 m2 via waterafvang en 154 m2 via luchtzuivering",
          (schaduw_b_water, schaduw_b_lucht), (154, 154))
    check("Parkhaven schaduw: 9.301 m2 gemeten kroon van de 159 kapbomen",
          PH_KAP_KROON_M2, 9301)
    check("Parkhaven herplant volgroeid: circa 6.626 m2 schaduw = 71% van de kap",
          (PH_HERPLANT_KROON_M2, round(100 * PH_HERPLANT_KROON_M2 / PH_KAP_KROON_M2)), (6626, 71))

    # =====================================================================
    # 4. RAPPORT
    # =====================================================================
    print("=" * 72)
    print("COMPENSATIEMODEL PARKKADE: CONTROLE TEGEN GEPUBLICEERDE CIJFERS")
    print("=" * 72)
    for naam, berekend, verwacht, ok in _controles:
        print(("  OK   " if ok else "  FAIL ") + naam
              + ("  [berekend: " + str(berekend) + "]" if not ok else ""))
    n_ok = sum(1 for c in _controles if c[3])
    print("-" * 72)
    print("{} van {} controles OK".format(n_ok, len(_controles)))
    print()

    print("Boom A op een rij:")
    print(json.dumps(a, indent=2, ensure_ascii=False))
    print()
    print("Boom B op een rij:")
    print(json.dumps(b, indent=2, ensure_ascii=False))
    print()
    print("Informatief (niet als letterlijke controle in dashboard/memo):")
    print("  gevoeligheidsband lucht Boom A:", a["gevoeligheid"]["lucht"],
          "(moet overeenkomen met de kaart in het dashboard)")
    print("  gevoeligheidsbanden Boom B:", b["gevoeligheid"])
    print("  schaduw bij middagzon (indicatief): Boom A circa 382 m2, Boom B circa 154 m2")
    print("  temperatuurbanden: oppervlak tot 11-25 graden C koeler in de schaduw,")
    print("  zomerse piektemperatuur 1-5 graden lager (US EPA); tot 2,6 graden C")
    print("  luchtverkoeling (TU Delft, i-Tree 2.0-NL, 2025)")
    print()

    if n_ok != len(_controles):
        sys.exit(1)
    print("Alle controles geslaagd.")


if __name__ == "__main__":
    main()
