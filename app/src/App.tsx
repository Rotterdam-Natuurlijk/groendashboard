import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  IconCheck,
  IconXmark,
  IconMinus,
  IconLeaf,
  IconGavel,
  IconMapPin,
  IconApartmentBuilding,
  IconUsers2,
  IconClock,
  IconArrowTrendUp,
  IconArrowTrendDown,
  IconChart,
  IconEye,
  IconMagnifier,
} from "@/lib/icons";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";

/* ==========================================================================
   DATA — geëxtraheerd uit de originele TSX (tools/extract-data.mjs).
   Afgeleide constanten (LEDEN, VOORSTELLEN, STADSDELEN, ...) blijven hier
   staan omdat ze berekend worden uit deze ruwe data.
   resolveJsonModule leidt nauwe literal-types zonder index-signaturen af,
   daarom casten we per constante naar het type uit de originele TSX.
   ========================================================================== */
import raads from "@/data/raads.json";
import partijen from "@/data/partijen.json";
import bomen from "@/data/bomen.json";
import kaart from "@/data/kaart.json";
import meldingen from "@/data/meldingen.json";
import uitspraken from "@/data/uitspraken.json";
import config from "@/data/config.json";

const {
  RAADS_GELADEN, RAADS_P, RAADS_L, RAADS_M, RAADS_T, RAADS_C,
} = raads as Record<string, any>;
const { PARTIJKLEUR, ZETELS, COALITIE } = partijen as {
  PARTIJKLEUR: Record<string, string>;
  ZETELS: Record<string, number>;
  COALITIE: string[];
  [key: string]: any;
};
const {
  BOMEN_TREND, NETTO_TOENAME_2025, NHV_NULPUNT, BOMEN_KAP_2025,
  BOMEN_TOTAAL_INCL_BOS, INWONERS, KROON_OPP_M2, KROON_OPP_HA,
  GEMEENTE_OPP_M2, KROON_PCT_GEMEENTE, KROON_BRON, KROON_M2_PER_INWONER,
  KROON_PER_TYPE, KROON_PER_WIJK, WIJK_INFO, WIJK_INWONERS,
  GEM_KROON_PER_BOOM, BOMEN_REGISTER, LIVE_SNAPSHOT, KAP_2026_REG,
  AANPLANT_REG, AANPLANT_5JAAR, ITREE, PARKHAVEN, BOOM_GROEI, MONUMENTAAL,
} = bomen as {
  BOMEN_TREND: { jaar: string; geplant: number | null; gekapt: number | null; stand: number }[];
  KROON_PER_TYPE: { label: string; ha: number; deel: number }[];
  KROON_PER_WIJK: { wijk: string; pct: number; ha: number }[];
  WIJK_INFO: Record<string, { naam: string; pct: number; ha: number; opp: string; mutatie?: string }>;
  WIJK_INWONERS: Record<string, number>;
  AANPLANT_REG: { jaar: number; n: number; ha: number }[];
  BOOM_GROEI: { leeftijd: number; m2: number }[];
  PARKHAVEN: {
    verplichtKlassen: { n: number; dMin: number; dMax: number; naam: string; label: string }[];
    [key: string]: any;
  };
  MONUMENTAAL: {
    bomen: {
      id: string; naam: string; metingen: string; monumentaal: string;
      vastgelegdeCo2Kg: number; waterJrL: number; co2JrKg: number;
      luchtJrG: number; eurJr: number; link: string;
    }[];
    [key: string]: any;
  };
  [key: string]: any;
};
const {
  WIJK_VIEWBOX, WIJK_LABELS, WIJK_PADEN, WIJK_GEBIED,
  STADSDEEL_VOLGORDE, STADSDEEL_KLEUR, WIJKEN, WIJK_MIDDEN,
} = kaart as {
  WIJK_LABELS: { key: string; x: number; y: number; naam: string; pct: string; fs: number; groot: boolean }[];
  WIJK_PADEN: { key: string; d: string }[];
  WIJK_GEBIED: Record<string, string>;
  STADSDEEL_KLEUR: Record<string, string>;
  STADSDEEL_VOLGORDE: string[];
  WIJK_MIDDEN: Record<string, { x: number; y: number }>;
  [key: string]: any;
};
const { MELDING_LABEL, MELDING_WIJK, MELDINGEN } = meldingen as {
  MELDING_LABEL: Record<string, string>;
  MELDING_WIJK: Record<string, string>;
  MELDINGEN: Melding[];
};
const { UITSPRAKEN } = uitspraken as { UITSPRAKEN: Uitspraak[] };
const {
  THEME, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, BOMENSPOTTER,
  ONDERWERP_NL, RAADSPERIODES, UITKOMST_FILTERS, ZOEK_SOORT_INFO,
} = config as {
  ONDERWERP_NL: Record<string, string>;
  RAADSPERIODES: string[];
  UITKOMST_FILTERS: { key: string; label: string }[];
  ZOEK_SOORT_INFO: Record<ZoekFocusSoort, { label: string; tab: string }>;
  [key: string]: any;
};


/* ==========================================================================
   CONFIG — kleuren en afmetingen configureerbaar voor embedding
   ========================================================================== */
/* Kleurenschema: primair groen green-700, tekst slate, achtergrond #f8faf7,
   tegen red-600; configureerbaar voor embedding. */




/* ==========================================================================
   ECHTE DATA. Stemgedrag: OpenBesluitvorming (Woozi, openbare iBabs-data van
   de gemeente Rotterdam). Raadsperioden 2022-2026 en 2026-2030 (verkiezing
   18 maart 2026, 45 zetels). Zetels en coalitie-aanduiding:
   uitslagen.stembureausinrotterdam.nl en RIS. Coalitie sinds juli 2026:
   PRO, D66, VVD, CDA, Volt.
   ========================================================================== */








 // officiële bomenkaart van de gemeente Rotterdam; login nodig voor meldingen

type Stem = "voor" | "tegen" | "onthouding" | "afwezig";

interface Lid {
  id: string;
  naam: string;
  partij: string;
  rol: "raadslid" | "wethouder";
  portefeuille?: string;
  van?: string;
  tot?: string;
  zetels?: number;
  coalitie?: boolean;
  partijHistorie?: [string, string][];
}

interface Voorstel {
  id: string;
  titel: string;
  datum: string;
  onderwerp: string;
  indieners?: string;
  uitslag: string;
  stemverdelingBekend: boolean;
  partijStandpunt: Record<string, Stem>;
  stemmen?: Record<string, Stem>;
  college?: { standpunt: Stem; toelichting: string };
  rn?: "voor" | "tegen";
  rnMotivatie?: string;
  nhv: {
    status: "conform" | "strijdig" | "neutraal";
    bepaling: string;
    toelichting: string;
  };
  bron: string;
  bronLabel: string;
}

/* ECHTE RAADSDATA. Bron: OpenBesluitvorming / Woozi (publieke iBabs-data,
   hergebruik onder CC0). Bevat alle moties en amendementen sinds 18 maart
   2026 (raadsperiode 2026-2030) en groengerelateerde moties met individuele
   stemmen uit 2022-2026; Rotterdam publiceert individuele stemmen sinds
   25 januari 2022. Opslag per motie: fractiemeerderheid per partij plus
   afwijkingen en afwezigen per raadslid; het dashboard reconstrueert
   hieruit elke individuele stem exact. Partijlabels zijn per lid
   genormaliseerd over de gehele periode. Leden die midden in de
   raadsperiode van partij wisselden dragen een partijHistorie, zodat
   hun stemmen bij de fractie van dát moment horen.
   Laatst geladen: RAADS_GELADEN. */







/* Onderwerpcodes uit de automatische classificatie van de motietitels. */


/* Is dit voorstel relevant voor de doelstellingen en statuten van Stichting
   Rotterdam Natuurlijk! (rotterdamnatuurlijk.nl/doel-van-de-stichting)?
   Statutaire doelen: behouden en bevorderen van ruimte voor water en
   natuur, open water, openbaar groen en recreatie, en het tegenhouden van
   plans waarbij openbaar groen wordt vervangen door bebouwing; daarnaast
   aandacht voor luchtkwaliteit (WHO-omgevingswaarden). Een voorstel telt
   mee als er een expliciet RN-standpunt is, als het onderwerp Groen,
   Bomen of Natuur is, of als de titel op een statutair thema matcht. */
const RN_RE = /(boom|bomen|groen|natuur|park(?!er)|volkstuin|tuin|bos|biodivers|ecolog|vergroen|snoei|bloeien|kapvergun|luchtkwaliteit|lucht\b|water|recreatie|buitenruimte)/i;
function rnRelevant(v: Voorstel): boolean {
  if (v.rn) return true;
  const t = v.titel.toLowerCase();
  if (t.includes("zonnepark")) return false;
  /* Parkeerbeleid valt buiten de statuten; Parkhaven- en groenmoties
     over parkeren (de eigen zaak van de stichting) blijven wel meetellen. */
  if (/parkeer|parkeren/.test(t) && !/(parkhaven|parkkade|groen|boom|bomen|natuur|volkstuin|tuin|bos)/.test(t)) return false;
  if (["Groen & bomen", "Natuur", "Groen", "Bomen"].includes(v.onderwerp)) return true;
  return RN_RE.test(t);
}

/* Zetelt dit lid op datum d? Wethouders tot hun termijn eindigt; raadsleden
   uit de vorige periode vallen weg na hun laatst geregistreerde stem
   vóór 18 maart 2026 (overgang naar de nieuwe raadsperiode). */
function actiefOp(l: Lid, d: string): boolean {
  if (!l.van || d < l.van) return false;
  if (l.rol === "wethouder") return !l.tot || d <= l.tot;
  return !(l.tot && d > l.tot && l.tot < "2026-03-18");
}

/* Partij van een lid op een bepaalde datum. Leden die midden in de
   raadsperiode van partij wisselden (zoals de PvdD-leden en 50PLUS
   in 2022-2026 die in februari 2026 eigen fracties vormden) hebben
   een partijHistorie; die is leidend voor stemmen uit die tijd. */
function partijOp(l: Lid, d: string): string {
  const h = l.partijHistorie;
  if (!h || h.length === 0) return l.partij;
  let partij = l.partij;
  for (const seg of h) {
    if (d >= seg[0]) partij = seg[1];
    else break;
  }
  return partij;
}

/* Zat dit lid ooit (in de dataset) voor deze partij in de raad? */
function lidHadPartij(l: Lid, p: string): boolean {
  return l.partij === p || (l.partijHistorie || []).some((seg) => seg[1] === p);
}

const LEDEN: Lid[] = RAADS_L.map((l: any, i: number) => ({
  id: "r" + i,
  naam: l[0] as string,
  partij: l[1] as string,
  rol: (l[2] === "w" ? "wethouder" : "raadslid") as Lid["rol"],
  van: (l[3] as string) || undefined,
  tot: (l[4] as string) || undefined,
  portefeuille: (l[5] as string) || undefined,
  coalitie: l[6] === 1,
  zetels: l[7] as number,
  partijHistorie: (l[8] as string | undefined)
    ? (l[8] as string).split("|").map((s: string) => {
        const i = s.indexOf(":");
        return [s.slice(0, i), s.slice(i + 1)] as [string, string];
      })
    : undefined,
}));

const VOORSTELLEN: Voorstel[] = RAADS_M.map((m: any, i: number) => {
  const datum = "20" + m[1].slice(0, 2) + "-" + m[1].slice(2, 4) + "-" + m[1].slice(4);
  const partijStandpunt: Record<string, Stem> = {};
  RAADS_P.forEach((p: string, j: number) => {
    const c = (m[3] as string)[j];
    if (c === "v") partijStandpunt[p] = "voor";
    else if (c === "t") partijStandpunt[p] = "tegen";
  });
  const stemmen: Record<string, Stem> = {};
  LEDEN.forEach((l, k) => {
    if (actiefOp(l, datum) && partijStandpunt[partijOp(l, datum)]) stemmen[l.id] = partijStandpunt[partijOp(l, datum)];
  });
  ((m[4] as string).match(/\d+[vtx]/g) || []).forEach((e: string) => {
    const k = parseInt(e, 10);
    if (e.slice(-1) === "x") delete stemmen["r" + k];
    else stemmen["r" + k] = e.slice(-1) === "v" ? "voor" : "tegen";
  });
  let nVoor = 0, nTegen = 0;
  Object.values(stemmen).forEach((s) => { if (s === "voor") nVoor++; else if (s === "tegen") nTegen++; });
  const t = (RAADS_T as Record<string, any>)[String(i)] || {};
  return {
    id: "m" + i,
    titel: m[0] as string,
    datum,
    onderwerp: ONDERWERP_NL[m[2] as string] || "Overig",
    indieners: t.ind || undefined,
    uitslag: nVoor + nTegen === 0 ? "Nog niet gepubliceerd" : nVoor > nTegen ? "Aangenomen" : "Verworpen",
    stemverdelingBekend: nVoor + nTegen > 0,
    partijStandpunt,
    stemmen,
    college: t.college,
    rn: t.rn,
    rnMotivatie: t.rnm,
    nhv: {
      status: (t.nhv || "neutraal") as "conform" | "strijdig" | "neutraal",
      bepaling: t.bev || "Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen",
      toelichting: t.toel || "Voor dit voorstel is nog geen NHV-toetsing vastgesteld.",
    },
    bron: t.bron || "https://openbesluitvorming.nl/?query=" + encodeURIComponent(m[0] as string) + "&organization=rotterdam",
    bronLabel: t.bronlabel || "OpenBesluitvorming (Woozi)",
  };
}).concat(RAADS_C as unknown as Voorstel[]);

/* Bomenbestand openbaar gebied (beheer Stadsbeheer, excl. bosplantsoen).
   stand = bomen in beheer aan het einde van het jaar (= per 1 januari van het
   jaar erna), volgens de jaarlijkse bomenbalans: brief 2021-2022: 163.378 ->
   165.972; bomenbalans 2024, tabel 3: 168.061 (1-1-2024) -> 168.597
   (1-1-2025), mutatie +536; 2025: +1.155 -> 169.752 (per 1-1-2026).
   Geplant = totaal nieuw aangeplante bomen (2024: 3.050); gekapt = gerooide
   bomen volgens het inboetprogramma (2024: 1.223 gerooid, 1.008 vervangen).
   Let op: geplant - gekapt is NIET de jaarmutatie van de stand; bomen
   verdwijnen ook via ruimtelijke projecten, uitgifte en overdracht van gebied
   (bomenbalans 2024, toelichting bij tabel 3). 2023: aanplant en kap niet
   afzonderlijk gepubliceerd; aanplant 2025 volgt in de bomenbalans 2025.
   2025: 2.959 bomen in verleende kapvergunningen, geteld in de officiële
   besluiten (gemeentebladpublicaties, zoek.officielebekendmakingen.nl;
   verzameld door Stichting Rotterdam Natuurlijk!). */


 // bomenbalans 2025
/* NHV-nulpunt: 18 augustus 2024 (inwerkingtreding Verordening (EU) 2024/1991).
   Art. 8: geen nettoverlies van stedelijk groen en boomkroonbedekking t.o.v. 2024,
   hermeting door de EU (Copernicus, nulmeting 2024) vanaf 2030.
   Lokaal ijkpunt: bomenbalans openbaar gebied, dichtstbijzijnde meting vóór het
   nulpunt is 1 januari 2024 (bomenbalans 2023). Cijfers: bomenbalans 2024 en 2025. */

 // verleende kapvergunningen 2025, geteld in officiële besluiten (gemeenteblad); verzameld door Stichting Rotterdam Natuurlijk!
 // incl. bosplantsoen e.a., bomenbalans 2025
 // 1 januari 2025
// Boomkroonoppervlakte volgens de NHV-maatstaf (Klimaateffectatlas "Bomen per buurt", actualiteit april 2025)
 // totale boomkroonoppervlakte gemeente Rotterdam (som van alle buurten)
 // circa 2.953 hectare
 // oppervlakte gemeente Rotterdam incl. havengebied
 // 10,0%

// Detailuitsplitsingen (zelfde meting, april 2025): sommatie per buurt van de Klimaateffectatlas
 // m2 boomkroon per Rotterdammer


// Wijkinfo voor de kaart: bedekking (april 2025), oppervlakte en mutatie bomenbestand 2025 (bomenbalans)

/* Inwoners per wijk per 1 januari 2025 (bron: OIS/wijkprofiel.rotterdam.nl,
   bewerking BRP: Centrum 42.082, Delfshaven/Rotterdam West 76.883, Overschie
   20.693, Noord 52.306, Hillegersberg-Schiebroek 44.887, Kralingen-Crooswijk
   55.885, Feijenoord 80.723, IJsselmonde 63.358, Pernis 4.900, Prins Alexander
   97.807, Charlois 70.483, Hoogvliet 36.369, Rozenburg 12.550). Haven- en
   bedrijventerreinen is vrijwel onbewoond. */

/* Gemiddelde boomkroonoppervlakte per boom (m2) in Rotterdam: totale
   kroonoppervlakte (Klimaateffectatlas, april 2025) gedeeld door het
   bomenbestand incl. bosplantsoen (bomenbalans 2025). Gebruikt om per wijk
   een bomenaantal te schatten; de bomenbalans publiceert geen aantallen per wijk. */
 // ±43 m2 kroon per boom
/* BOOMBATEN-BALANS. Harde aantallen uit het officiële bomenregister van de
   gemeente Rotterdam (ArcGIS-laag "Bomen", diensten.rotterdam.nl, dagelijks
   bijgewerkt; geraadpleegd 15-11-2026). Per boom is het kroonoppervlak
   berekend als pi x (KROONOMVANG / 2)^2, met KROONOMVANG = gemeten
   kroonbreedte in meters. "Niet aanwezig" = verwijderde bomen; het register
   noteert de mutatiedatum van verwijdering pas sinds 2026, dus de kap-kant
   van de balans beslaat 2026 tot en met 15 november 2026. */


/* LIVE-KOPPELING: officiële open data van de gemeente Rotterdam (ArcGIS), rechtstreeks
   in de browser op te halen; beide servers staan browserverbindingen toe.
   - Bomenregister: aantal aanwezige bomen in het openbare bomenbestand.
   - Kapvergunningenregister: alle kapvergunningen voor openbare bomen, met soort,
     maatregel, status en aanvraagdatum. */
const LIVE_BOMEN_URL =
  "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0/query?where=AANWEZIGHEID%3D%27Aanwezig%27&returnCountOnly=true&f=json";
const LIVE_KAP_URL =
  "https://services.arcgis.com/zP1tGdLpGvt2qNJ6/arcgis/rest/services/Kapvergunningen_bomen_openbaar/FeatureServer/0/query?where=1%3D1&outFields=BEHEEROBJECTOMSCHRIJVING%2CBOOMSORTIMENT%2CMAATREGEL%2CDatum_Kapvergunning_aangevraagd%2CStatus_kapvergunning%2CKV_geldig_vanaf&orderByFields=Datum_Kapvergunning_aangevraagd%20DESC&resultRecordCount=500&outSR=4326&f=json";
const LIVE_KAP_KAART = "https://experience.arcgis.com/experience/e340ee1cba22404e815d26d963fcec41";
/* Officiële webmap "Kapvergunningen voor onveilige bomen" (GISSB Rotterdam) in een
   kaartvullende viewer: de ArcGIS-Experience van de gemeente reserveert zelf maar
   ~71% breedte voor de kaart (legenda- en toelichtingspaneel rechts, kop van 75px),
   de Minimalist-viewer toont alleen de kaart op de volle breedte. */
const LIVE_KAP_MINI = "https://www.arcgis.com/apps/instant/minimalist/index.html?webmap=986eda8d3c714e6cacbc6070be1bff1f";
// momentopname 17-11-2026 als de live servers tijdelijk niet reageren

/* Omrekening van WGS84 (lon/lat) naar de SVG-kaart van het dashboard (640x280),
   bepaald met kleinste-kwadraten via de wijkcentra van de bekende meldingen (17-11-2026). */
const KAP_SVG = { ax: 951.2355, bx: 26.3105, cx: -5109.2663, ay: 25.8251, by: -1394.3266, cy: 72424.4326 };
type LiveKapPunt = {
  id: string;
  boom: string;
  soort: string;
  maatregel: string;
  status: string;
  datum: string;
  datumMs: number;
  kx: number;
  ky: number;
};
type LiveData = { bomen: number | null; kap: LiveKapPunt[]; verleend: number; aangevraagd: number; verwijderen: number; snoei: number };
 // verwijderd in 2026 t/m 15-11

 // som 2022 t/m 2026
/* Baten-kengetallen per m2 kroonoppervlak per jaar, geverifieerd tegen
   Bomenspotter (de Bomenmonitor van Cobra Groeninzicht, die per boom rekent
   met i-Tree ECO NL en EuroTrees; geraadpleegd 15-11-2026). Uit een
   gebiedsmonster van 853 bomen rond de Parkhaven zijn per kroonklasse de
   volgende kengetallen afgeleid. Volwassen stadboom (kroon 40-60 m2, zoals
   de gemiddelde kapboom van 2026): 1,32 kg CO2, 21,2 liter water, 8,7 gram
   luchtverontreiniging en EUR 15,97 jaarlijkse boombaten per m2 (EuroTrees:
   kroonvolume x EUR 2,52). Jonge aanplant (kroon tot 20 m2): 1,46 kg CO2,
   8,9 liter water, 3,7 gram lucht en EUR 8,19 per m2. De eerdere
   kengetallen uit het i-Tree Eco NL-onderzoek (0,12 kg CO2 en EUR 0,86 per
   m2) bleken bij deze controle op echte per-boomwaarden circa 10x (CO2)
   resp. 20x (euro's) te laag; zie de uitleg bij de Boombaten-balans. */

/* Locatiefilter Parkhaven: impact van de kapvergunning voor Parkhaven 19
   (gemeenteblad GMB-2025-470477, verleend 30-10-2025: 159 bomen en
   550 m2 bosplantsoen). Registercijfers aan de Parkhaven (geraadpleegd
   15-11-2026): 179 aanwezige bomen met samen 1,0 ha kroon (gemiddeld 56 m2
   per boom, meest geplant 1955-1990, 21 bomen hoger dan 24 m); in 2026 zijn
   er al 4 verwijderd; als herplant staat 1 zuileik (2022, kroonbreedte 1 m,
   0,8 m2) in het register. De vergunning bevat geen openbare bomenlijst.
   De bs*-velden hieronder zijn geverifieerd met Bomenspotter (Bomenmonitor,
   i-Tree ECO NL + EuroTrees, geraadpleegd 15-11-2026): 159 van de 179
   registerbomen zijn 1-op-1 gekoppeld (binnen 3 m) aan echte per-boom-
   waarden. Samen meten ze 9.301 m2 kroon (0,93 ha; gemiddeld 58,5 m2 per
   boom) en 61.513 m3 kroonvolume. Per jaar: 10.627 kg CO2-vastlegging,
   157.454 liter waterafvang en 64,9 kg luchtverontreiniging; EuroTrees
   telt dit om naar EUR 155.013 jaarlijkse boombaten en een geschatte
   actuele boomwaarde van EUR 980.519. In de bomen ligt bovendien
   112.791 kg CO2 vastgelegd (voorraad). */

/* Empirische groeicurve: gemiddeld kroonoppervlak (m2) per boom per
   leeftijd, afgeleid uit het Rotterdamse bomenregister (gemiddelde
   kroonbreedte per aanlegjaar-cohort, stand 15-11-2026, alleen cohorten met
   30+ bomen; lineair geinterpoleerd tussen ijkpunten). Een boom bereikt de
   gemiddelde Parkhavenkroon (56 m2) pas rond 33 jaar. */

// Echte wijkvormen (CBS/klimaateffectatlas-geometrie, vereenvoudigd weergegeven) voor de kaart hieronder




/* Stadsdeelindeling: gangbare CBS/OIS-aggregatie van de veertien Rotterdamse
   CBS-wijken (Centrum apart; haven- en industriegebieden apart). */



const wijkOppHa = (key: string) => parseFloat(WIJK_INFO[key].opp.replace(",", ".")) * 100;

/* Totaal voor het héle stedelijke gebied: alle veertien CBS-wijken samen,
   exclusief het haven- en industriegebied (zelfde meting: Klimaateffectatlas,
   actualiteit april 2025). Voorheen toonde het dashboard de 20,8% van het
   zeer sterk stedelijke gebied (CBS-klasse 1, 69,5 km2); dit is het totaal
   over het complete stedelijke gebied. */
const STED_WIJKEN = Object.keys(WIJK_INFO).filter((k) => k !== "HAV");
const KROON_HA_STED = STED_WIJKEN.reduce((t, k) => t + WIJK_INFO[k].ha, 0); // 2.641 ha
const KROON_KM2_STED = Math.round(STED_WIJKEN.reduce((t, k) => t + wijkOppHa(k), 0)) / 100; // 141 km2
const KROON_PCT_STED = (KROON_HA_STED / KROON_KM2_STED).toFixed(1).replace(".", ","); // 18,7%
const STADSDELEN = STADSDEEL_VOLGORDE.map((naam) => {
  const wijken = Object.keys(WIJK_GEBIED).filter((k) => WIJK_GEBIED[k] === naam);
  const ha = wijken.reduce((t, k) => t + WIJK_INFO[k].ha, 0);
  const opp = wijken.reduce((t, k) => t + wijkOppHa(k), 0);
  const pct = wijken.length === 1 ? WIJK_INFO[wijken[0]].pct : Math.round((1000 * ha) / opp) / 10;
  return { naam, wijken, ha, opp, pct, kleur: STADSDEEL_KLEUR[naam] };
});
const WIJK_TABEL = (() => {
  const rijen: { soort: "deel" | "wijk" | "totaal"; naam: string; key?: string; ha: number; pct: number; mutatie?: string }[] = [];
  STADSDELEN.forEach((s) => {
    rijen.push({ soort: "deel", naam: s.naam, ha: s.ha, pct: s.pct });
    s.wijken.forEach((k) => {
      const info = WIJK_INFO[k];
      rijen.push({ soort: "wijk", naam: info.naam, key: k, ha: info.ha, pct: info.pct, mutatie: info.mutatie });
    });
  });
  rijen.push({ soort: "totaal", naam: "Rotterdam totaal", ha: KROON_OPP_HA, pct: 10.0 });
  return rijen;
})();
function kroonStatusKort(pct: number) {
  if (pct >= 30) return { label: "voldoet", kleur: "bg-emerald-100 text-emerald-800" };
  if (pct >= 20) return { label: "richting 30%", kleur: "bg-emerald-50 text-emerald-800" };
  if (pct >= 10) return { label: "onderweg", kleur: "bg-amber-100 text-amber-800" };
  return { label: "vergroeningsopgave", kleur: "bg-rose-100 text-rose-800" };
}


interface Melding {
  id: string;
  datum: string;
  type: "geplant" | "gekapt" | "ziek" | "kapVerleend" | "kapAangevraagd";
  locatie: string;
  status: string;
  detail?: string;
  bron?: string;
  link?: string;
  x: number;
  y: number;
  lat: number;
  lon: number;
  kx?: number; /* exacte kaartpositie (live kapvergunningen), SVG-coördinaat 0-640 */
  ky?: number; /* exacte kaartpositie (live kapvergunningen), SVG-coördinaat 0-280 */
}

/* Echte verleende kapvergunningen uit officiële besluiten (gemeentebladpublicaties,
   verleende omgevingsvergunningen en de officiële kapkaart van de gemeente Rotterdam)
   en bomenbalans-cijfers per gebied. Posities op de kaart zijn indicatief. */


/* Schematische gebiedsindeling met het echte bomenaantal per gebied
   per 1 januari 2025 (bomenbalans 2024, tabel 3). */

const MELDING_KLEUR: Record<string, string> = { geplant: THEME.voor, gekapt: THEME.tegen, ziek: "#d97706", kapVerleend: "#7f1d1d", kapAangevraagd: "#ea580c" };


/* Wijktoewijzing per melding: de stip op de kaart is indicatief, geschat op
   de wijk/stadsdeel waarin de kapvergunning of het bomenbalans-cijfer geldt. */


/* Indicatieve middens van de wijkvormen (gemiddelde van de SVG-hoekpunten),
   gebruikt om meldingenstippen op de kaart te plaatsen. */


/* Zwevende tooltip die de muis volgt; positie in beeldschermcoordinaten. */
function KaartTip({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  const links = Math.max(8, Math.min(x + 14, (typeof window !== "undefined" ? window.innerWidth : 1200) - 232));
  const boven = Math.max(8, Math.min(y + 14, (typeof window !== "undefined" ? window.innerHeight : 800) - 150));
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 w-56 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-xl"
      style={{ left: links, top: boven }}
    >
      {children}
    </div>
  );
}

/* Stand van zaken per wijk voor de kaart-tooltips */
function WijkTipInhoud({ wijkKey }: { wijkKey: string }) {
  const info = WIJK_INFO[wijkKey];
  if (!info) return <p className="font-bold text-slate-800">Rotterdam</p>;
  return (
    <div>
      <p className="font-bold text-slate-800">{info.naam}</p>
      <p className="mt-1">{String(info.pct).replace(".", ",")}% boomkroonbedekking · {info.ha} ha kroon · {info.opp}</p>
      <p className="mt-1 text-slate-500">Mutatie bomenbestand 2025: {info.mutatie ?? "onbekend"}</p>
    </div>
  );
}

/* Interactieve kaart met echte meldingen en feiten op de wijkvormen van
   Rotterdam: verslepen met muis of touch, zoomknoppen, wijk-tooltips en
   klikbare stippen per verleende kapvergunning of bomenbalans-cijfer.
   Posities indicatief, op wijk/stadsdeel geschat. In productie vervang je
   deze weergave door een Leaflet-kaart met de NHV-kaartviewer als officiële
   laag voor herstelzones. */
function MeldingenKaart({ meldingen, geselecteerd, onSelect }: { meldingen: Melding[]; geselecteerd: string | null; onSelect: (id: string) => void }) {
  const [vb, setVb] = useState<[number, number, number, number]>([0, 0, 640, 280]);
  const sleepRef = useRef<{ px: number; py: number; breed: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [hoverMelding, setHoverMelding] = useState<Melding | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  /* Een stip per melding, verspreid rond het wijkmidden (gouden hoek);
     live kapvergunningen hebben een exacte kaartpositie (kx/ky) */
  const posities = useMemo(() => {
    const gezien: Record<string, number> = {};
    return meldingen.map((m) => {
      if (m.kx != null && m.ky != null) return { m, x: m.kx, y: m.ky };
      const key = MELDING_WIJK[m.id] ?? "HAV";
      const c = WIJK_MIDDEN[key] ?? { x: 320, y: 140 };
      const i = gezien[key] ?? 0;
      gezien[key] = i + 1;
      const hoek = i * 2.39996;
      const r = i === 0 ? 0 : 8 + 2.5 * i;
      return { m, x: c.x + r * Math.cos(hoek), y: c.y + r * 0.8 * Math.sin(hoek) };
    });
  }, [meldingen]);

  const zoom = (f: number) => {
    setVb(([x, y, w, h]) => {
      const nw = Math.min(640, Math.max(80, w * f));
      const nh = nw * (280 / 640);
      const kx = Math.max(0, Math.min(x + w / 2 - nw / 2, 640 - nw));
      const ky = Math.max(0, Math.min(y + h / 2 - nh / 2, 280 - nh));
      return [kx, ky, nw, nh];
    });
  };
  const zoomIn = () => zoom(0.75);
  const zoomUit = () => zoom(1 / 0.75);
  const reset = () => setVb([0, 0, 640, 280]);

  const slepenStart = (e: React.PointerEvent<HTMLDivElement>) => {
    sleepRef.current = { px: e.clientX, py: e.clientY, breed: e.currentTarget.clientWidth || 640 };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer capture niet beschikbaar */ }
  };
  const slepenBeweeg = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sleepRef.current;
    if (!s) return;
    const schaal = vb[2] / s.breed;
    const dx = (e.clientX - s.px) * schaal;
    const dy = (e.clientY - s.py) * schaal;
    sleepRef.current = { px: e.clientX, py: e.clientY, breed: s.breed };
    setVb(([x, y, w, h]) => [Math.max(0, Math.min(x - dx, 640 - w)), Math.max(0, Math.min(y - dy, 280 - h)), w, h]);
  };
  const slepenStop = () => { sleepRef.current = null; };

  return (
    <div
      className="relative cursor-grab touch-none select-none overflow-hidden rounded-xl border border-slate-200 bg-[#eef6ef]"
      role="application"
      aria-label="Kaart van Rotterdam met meldingen en feiten. Versleep met muis of touch, gebruik de zoomknoppen, beweeg over een wijk voor cijfers en klik op een stip voor details."
      onPointerDown={slepenStart}
      onPointerMove={slepenBeweeg}
      onPointerUp={slepenStop}
      onPointerCancel={slepenStop}
    >
      <svg viewBox={`${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]}`} className="block h-auto w-full">
        {WIJK_PADEN.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill={hoverWijk === p.key ? "#d8ecd9" : "#e9f3ea"}
            fillRule="evenodd"
            stroke="#ffffff"
            strokeWidth={0.8}
            className="cursor-pointer"
            onPointerEnter={(e) => { setHoverWijk(p.key); setTip({ x: e.clientX, y: e.clientY }); }}
            onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY })}
            onPointerLeave={() => setHoverWijk(null)}
          />
        ))}
        {WIJK_LABELS.map((l) => (
          <text key={l.key} x={l.x} y={l.y - 4} fontSize={Math.max(5, l.fs)} fill="#3f5b46" textAnchor="middle" opacity="0.9" className="pointer-events-none select-none">{l.naam}</text>
        ))}
        {posities.map(({ m, x, y }) => {
          const actief = geselecteerd === m.id;
          return (
            <g
              key={m.id}
              transform={`translate(${x} ${y})`}
              className="cursor-pointer"
              tabIndex={0}
              role="button"
              aria-label={`${m.locatie}, ${MELDING_LABEL[m.type]}, ${m.datum}. Klik voor details.`}
              onPointerEnter={(e) => { e.stopPropagation(); setHoverMelding(m); setHoverWijk(null); setTip({ x: e.clientX, y: e.clientY }); }}
              onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY })}
              onPointerLeave={() => setHoverMelding(null)}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onSelect(m.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(m.id); } }}
            >
              {actief && <circle r="10.5" fill="none" stroke="#0f172a" strokeWidth="1.4" />}
              <circle r={7} fill={MELDING_KLEUR[m.type]} stroke="#ffffff" strokeWidth="1.6" />
              <text y="2.2" fontSize="7" fill="#ffffff" textAnchor="middle" className="pointer-events-none select-none font-bold">{m.type === "geplant" ? "+" : m.type === "ziek" ? "!" : "−"}</text>
            </g>
          );
        })}
      </svg>
      <div className="absolute right-2 top-2 z-30 flex flex-col gap-1">
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-lg font-bold leading-none text-slate-700 shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={zoomIn} aria-label="Inzoomen">+</button>
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-lg font-bold leading-none text-slate-700 shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={zoomUit} aria-label="Uitzoomen">&#8722;</button>
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={reset} aria-label="Terug naar heel Rotterdam"><IconMapPin className="h-3.5 w-3.5 text-slate-700" /></button>
      </div>
      {(hoverWijk || hoverMelding) && tip && (
        <KaartTip x={tip.x} y={tip.y}>
          {hoverWijk && <WijkTipInhoud wijkKey={hoverWijk} />}
          {hoverMelding && (
            <div>
              <p className="font-bold text-slate-800">{hoverMelding.locatie}</p>
              <p className="mt-1">{hoverMelding.datum} · {MELDING_LABEL[hoverMelding.type]} ({hoverMelding.status})</p>
              {hoverMelding.detail && <p className="mt-1 text-slate-500">{hoverMelding.detail}</p>}
              <p className="mt-1 text-slate-500">Klik op de stip voor de bron en details.</p>
            </div>
          )}
        </KaartTip>
      )}
    </div>
  );
}

type Uitkomst = "wel" | "deels" | "niet" | "nvt";
interface Uitspraak {
  id: string;
  datum: string;
  instantie: "Raad van State" | "Rechtbank" | "Hoge Raad" | "EHRM";
  zaaknummer: string;
  titel: string;
  samenvatting: string;
  /* Uitkomst voor burgers, stichtingen en verenigingen die partij waren ("nvt" = geen burgerpartij in de zaak) */
  uitkomstBurgers: Uitkomst;
  /* Uitkomst voor commerciële projectontwikkelaars/eigenaren ("nvt" = geen ontwikkelaar partij) */
  uitkomstOntwikkelaar: Uitkomst;
  gebouwenToename: boolean;
  behoudGroen: boolean;
  toevoegingGroen: boolean;
  link: string;
}



/* ==========================================================================
   HELPERS
   ========================================================================== */
const nf = new Intl.NumberFormat("nl-NL");

function voteOf(lid: Lid, v: Voorstel): Stem {
  if (v.stemmen) return v.stemmen[lid.id] ?? "afwezig";
  if (lid.rol === "wethouder") return v.college?.standpunt ?? "afwezig";
  return v.partijStandpunt[partijOp(lid, v.datum)] ?? "afwezig";
}

/* Leden die bij dit voorstel konden stemmen: bij echte stemdata iedereen die
   op de vergaderdatum zetelde; bij gecureerde voorstellen de partijen met een
   standpunt plus het college. */
function relevanteLeden(v: Voorstel): Lid[] {
  if (v.stemmen) return LEDEN.filter((l) => actiefOp(l, v.datum));
  const metPartij = Object.keys(v.partijStandpunt);
  return LEDEN.filter((l) => metPartij.includes(partijOp(l, v.datum)) || (l.rol === "wethouder" && v.college));
}

function stemmenTelling(v: Voorstel) {
  const kiesleden = v.stemmen
    ? LEDEN.filter((l) => actiefOp(l, v.datum))
    : LEDEN.filter((l) => l.rol === "raadslid");
  let voor = 0, tegen = 0, onthouding = 0, afwezig = 0;
  kiesleden.forEach((l) => {
    const s = voteOf(l, v);
    if (s === "voor") voor++;
    else if (s === "tegen") tegen++;
    else if (s === "onthouding") onthouding++;
    else afwezig++;
  });
  let aangenomen: boolean | null;
  if (v.stemmen) aangenomen = voor + tegen > 0 ? voor > tegen : null;
  else if (v.uitslag.startsWith("Aangenomen") || v.uitslag.startsWith("Vastgesteld") || v.uitslag.startsWith("Geopend") || v.uitslag.startsWith("In behandeling")) aangenomen = true;
  else if (v.uitslag.startsWith("Verworpen") || v.uitslag.startsWith("Afgewezen")) aangenomen = false;
  else aangenomen = null;
  return { voor, tegen, onthouding, afwezig, aangenomen };
}

function nhvVerwacht(v: Voorstel): Stem | null {
  if (v.nhv.status === "conform") return "voor";
  if (v.nhv.status === "strijdig") return "tegen";
  return null;
}

function lidScores(lid: Lid) {
  let partijT = 0, partijN = 0, rnT = 0, rnN = 0, nhvT = 0, nhvN = 0;
  VOORSTELLEN.forEach((v) => {
    const s = voteOf(lid, v);
    if (s === "afwezig") return;
    const ps = v.stemmen ? v.partijStandpunt[partijOp(lid, v.datum)] : lid.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(lid, v.datum)];
    if (ps && ps !== "afwezig") { partijN++; if (s === ps) partijT++; }
    if ((v.rn === "voor" || v.rn === "tegen") && (s === "voor" || s === "tegen")) {
      rnN++; if (s === v.rn) rnT++;
    }
    const verwacht = nhvVerwacht(v);
    if (verwacht && (s === "voor" || s === "tegen")) { nhvN++; if (s === verwacht) nhvT++; }
  });
  const pct = (t: number, n: number) => (n === 0 ? null : Math.round((t / n) * 100));
  return {
    partij: pct(partijT, partijN),
    rn: pct(rnT, rnN),
    nhv: pct(nhvT, nhvN),
  };
}

function fmtDatum(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
}

/* Raadsperiode op vergaderdatum (Rotterdamse verkiezingen: 16 maart 2022
   en 18 maart 2026). Het dashboard focust op de laatste twee raadsperioden;
   oudere voorstellen blijven als historisch ijkpunt zichtbaar en filterbaar. */
function raadsperiodeVan(datum: string) {
  if (datum >= "2026-03-18") return "2026-2030";
  if (datum >= "2022-03-16") return "2022-2026";
  return "2018-2022";
}


function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ==========================================================================
   KLEINE UI-ONDERDELEN
   ========================================================================== */
function StemIcon({ stem, withLabel = false }: { stem: Stem; withLabel?: boolean }) {
  const map: Record<Stem, { icon: React.ReactNode; label: string; kleur: string }> = {
    voor: { icon: <IconCheck className="h-4 w-4" />, label: "Voor", kleur: THEME.voor },
    tegen: { icon: <IconXmark className="h-4 w-4" />, label: "Tegen", kleur: THEME.tegen },
    onthouding: { icon: <IconMinus className="h-4 w-4" />, label: "Onthouding", kleur: "inherit" },
    afwezig: { icon: <IconMinus className="h-4 w-4" />, label: "Afwezig", kleur: "inherit" },
  };
  const m = map[stem];
  return (
    <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: m.kleur }}>
      {m.icon}
      {withLabel && <span className="text-sm">{m.label}</span>}
    </span>
  );
}

function ScoreMeter({ label, pct, kleur }: { label: string; pct: number | null; kleur: string }) {
  return (
    <div className="min-w-[150px] flex-1">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="text-lg font-bold" style={{ color: kleur }}>
          {pct === null ? "n.v.t." : `${pct}%`}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="meter" aria-valuenow={pct ?? undefined} aria-label={label}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct ?? 0}%`, backgroundColor: kleur }} />
      </div>
    </div>
  );
}

function NhBadge({ status }: { status: "conform" | "strijdig" | "neutraal" }) {
  if (status === "conform")
    return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> NHV: conform</Badge>;
  if (status === "strijdig")
    return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> NHV: strijdig</Badge>;
  return <Badge variant="outline">NHV: neutraal</Badge>;
}

/* Tooltip bij hover of toetsenbordfocus: beweeg over het element om de
   toelichting te zien; op een touchapparaat werkt tikken ook. */
function ClickTooltip({
  inhoud,
  placement = "bottom",
  className = "",
  children,
}: {
  inhoud: React.ReactNode;
  placement?: "top" | "bottom";
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`relative ${className}`}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-label="Toelichting"
        className="block cursor-pointer rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {children}
      </div>
      {open && (
        <div
          role="tooltip"
          className={`absolute left-0 z-50 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xl ${
            placement === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
          }`}
        >
          {inhoud}
          <div className="mt-2 text-right">
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false); }}
              className="rounded-md px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   TAB: STEMGEDRAG
   ========================================================================== */
function StemgedragTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
  const onderwerpen = ["Rotterdam Natuurlijk!", ...Array.from(new Set(VOORSTELLEN.map((v) => v.onderwerp))).sort()];
  const partijen = Object.keys(PARTIJKLEUR);
  const jaren = Array.from(new Set(VOORSTELLEN.map((v) => v.datum.slice(0, 4)))).sort().reverse();
  const [fOnderwerp, setFOnderwerp] = useState("alle");
  const [fPartij, setFPartij] = useState("alle");
  const [fLid, setFLid] = useState("alle");
  const [fStem, setFStem] = useState("alle");
  const [fNhv, setFNhv] = useState("alle");
  const [fJaar, setFJaar] = useState("alle");
  const [fPeriode, setFPeriode] = useState<string[]>([]);
  const [fVan, setFVan] = useState("");
  const [fTot, setFTot] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [openLid, setOpenLid] = useState<Lid | null>(null);
  const [limiet, setLimiet] = useState(60);

  /* Bij het aanpassen van filters terug naar de eerste pagina */
  useEffect(() => { setLimiet(60); }, [fOnderwerp, fPartij, fLid, fStem, fNhv, fJaar, fPeriode, fVan, fTot]);

  /* Zoekresultaat uit de globale zoekbalk openen (filter reset, detail tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "lid") {
      const lid = LEDEN.find((l) => l.id === focus.id);
      if (lid) setOpenLid(lid);
      onFocusHandled();
    } else if (focus.soort === "voorstel") {
      setFOnderwerp("alle");
      setFPartij("alle");
      setFLid("alle");
      setFStem("alle");
      setFNhv("alle");
      setFJaar("alle");
      setFPeriode([]);
      setFVan("");
      setFTot("");
      setOpenId(focus.id);
      onFocusHandled();
    }
  }, [focus]);

  const gefilterd = useMemo(() => {
    return [...VOORSTELLEN]
      .sort((a, b) => (a.datum < b.datum ? 1 : -1))
      .filter((v) => {
        if (fOnderwerp !== "alle" && (fOnderwerp === "Rotterdam Natuurlijk!" ? !rnRelevant(v) : v.onderwerp !== fOnderwerp)) return false;
        if (fNhv !== "alle" && v.nhv.status !== fNhv) return false;
        if (fPeriode.length > 0 && !fPeriode.includes(raadsperiodeVan(v.datum))) return false;
        if (fJaar !== "alle" && !v.datum.startsWith(fJaar)) return false;
        if (fVan && v.datum < fVan) return false;
        if (fTot && v.datum > fTot) return false;
        if (fLid !== "alle") {
          const lid = LEDEN.find((l) => l.id === fLid);
          if (!lid || voteOf(lid, v) !== (fStem === "alle" ? voteOf(lid, v) : fStem)) return false;
        } else if (fPartij !== "alle") {
          const stem = fStem === "alle" ? null : (fStem as Stem);
          const partijStemt = LEDEN.filter((l) => partijOp(l, v.datum) === fPartij).some((l) => voteOf(l, v) !== "afwezig" && (stem === null || voteOf(l, v) === stem));
          if (!partijStemt) return false;
        }
        return true;
      });
  }, [fOnderwerp, fPartij, fLid, fStem, fNhv, fJaar, fPeriode, fVan, fTot]);

  /* Partijanalyse: hoe vaak stemde een partij tegen groen-positieve en voor
     groen-negatieve voorstellen, en hoe fractieleden in lijn stemmen */
  const analyse = useMemo(() => {
    if (fPartij === "alle") return null;
    const partij = fPartij;
    const metStem = VOORSTELLEN.filter((v) => v.stemverdelingBekend && v.partijStandpunt[partij]);
    const tegenGroenPositief = metStem.filter((v) => v.partijStandpunt[partij] === "tegen" && v.nhv.status === "conform");
    const voorGroenNegatief = metStem.filter((v) => v.partijStandpunt[partij] === "voor" && v.nhv.status === "strijdig");
    const fractie = LEDEN.filter((l) => lidHadPartij(l, partij) && l.rol === "raadslid");
    let inLijn = 0, totaal = 0;
    fractie.forEach((l) => {
      VOORSTELLEN.forEach((v) => {
        const s = voteOf(l, v);
        if (s === "afwezig") return;
        const ps = v.stemmen ? v.partijStandpunt[partijOp(l, v.datum)] : l.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(l, v.datum)];
        if (ps && ps !== "afwezig") { totaal++; if (s === ps) inLijn++; }
      });
    });
    return { partij, metStem, tegenGroenPositief, voorGroenNegatief, fractie, inLijn, totaal };
  }, [fPartij]);

  /* Stemgedrag per partij over het filterresultaat, met de mate waarin
     fractieleden in lijn stemmen met het partijstandpunt (fractielijn) */
  const partijStemmen = useMemo(() => {
    const metStem = gefilterd.filter((v) => v.stemmen);
    return partijen.map((p) => {
      const fractie = LEDEN.filter((l) => lidHadPartij(l, p) && l.rol === "raadslid");
      let voor = 0, tegen = 0, inLijn = 0, totaal = 0;
      metStem.forEach((v) => {
        if (v.partijStandpunt[p] === "voor") voor++;
        else if (v.partijStandpunt[p] === "tegen") tegen++;
        fractie.forEach((l) => {
          const s = voteOf(l, v);
          const ps = v.partijStandpunt[p];
          if (s !== "afwezig" && ps && ps !== "afwezig") { totaal++; if (s === ps) inLijn++; }
        });
      });
      return { partij: p, voor, tegen, inLijn, totaal, pct: totaal > 0 ? Math.round((100 * inLijn) / totaal) : null };
    }).filter((x) => x.voor + x.tegen > 0).sort((a, b) => b.tegen - a.tegen || b.voor - a.voor);
  }, [gefilterd, partijen]);

  const filterChips: { label: string; waarde: string; set: (v: string) => void; opties: string[] }[] = [
    { label: "Onderwerp", waarde: fOnderwerp, set: setFOnderwerp, opties: ["alle", ...onderwerpen] },
    { label: "Partij", waarde: fPartij, set: setFPartij, opties: ["alle", ...partijen] },
    { label: "Stem", waarde: fStem, set: setFStem, opties: ["alle", "voor", "tegen", "onthouding"] },
    { label: "NHV", waarde: fNhv, set: setFNhv, opties: ["alle", "conform", "strijdig", "neutraal"] },
    { label: "Jaar", waarde: fJaar, set: setFJaar, opties: ["alle", ...jaren] },
  ];

  return (
    <div className="space-y-5">
      {/* FILTERS */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {filterChips.map((f) => (
            <div key={f.label}>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">{f.label}</label>
              <Select value={f.waarde} onValueChange={f.set}>
                <SelectTrigger className="bg-white" aria-label={f.label}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {f.opties.map((o) => (
                    <SelectItem key={o} value={o}>{o === "alle" ? "Alle" : o.charAt(0).toUpperCase() + o.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Raadsperiode</label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Raadsperiodes filteren">
              <button
                type="button"
                onClick={() => setFPeriode([])}
                aria-pressed={fPeriode.length === 0}
                className={"rounded-md border px-2.5 py-1.5 text-xs font-semibold " + (fPeriode.length === 0 ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700")}
              >
                Alle periodes
              </button>
              {RAADSPERIODES.map((p) => {
                const aan = fPeriode.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFPeriode((oud) => (oud.includes(p) ? oud.filter((x) => x !== p) : [...oud, p]))}
                    aria-pressed={aan}
                    className={"rounded-md border px-2.5 py-1.5 text-xs font-semibold " + (aan ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700")}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
            {fPeriode.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">{fPeriode.length} raadsperiode{fPeriode.length === 1 ? "" : "s"} geselecteerd</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Raadslid / wethouder</label>
            <Select value={fLid} onValueChange={setFLid}>
              <SelectTrigger className="bg-white" aria-label="Raadslid of wethouder">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="alle">Alle</SelectItem>
                {LEDEN.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.naam} ({l.partij})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="filter-van" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Van datum</label>
            <Input id="filter-van" type="date" className="bg-white" value={fVan} onChange={(e) => setFVan(e.target.value)} />
          </div>
          <div>
            <label htmlFor="filter-tot" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Tot datum</label>
            <Input id="filter-tot" type="date" className="bg-white" value={fTot} onChange={(e) => setFTot(e.target.value)} />
          </div>
          {fOnderwerp === "Rotterdam Natuurlijk!" && (
            <p className="sm:col-span-2 lg:col-span-4 text-xs text-slate-500">
              Alleen voorstellen die te maken hebben met de doelstellingen en statuten van Stichting Rotterdam Natuurlijk!: ruimte voor water en natuur, openbaar groen, bomen en parken, volkstuinen, recreatie en luchtkwaliteit (bron: rotterdamnatuurlijk.nl/doel-van-de-stichting). {VOORSTELLEN.filter(rnRelevant).length} van de {VOORSTELLEN.length} voorstellen vallen onder dit onderwerp.
            </p>
          )}
        </CardContent>
      </Card>

      {/* STEMMEN OVERZICHT: stemgedrag per partij */}
        <Card className="p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <div className="text-sm font-bold text-slate-800">Hoe stemden de partijen?</div>
            <div className="text-xs font-medium text-slate-500">{partijStemmen.length} {partijStemmen.length === 1 ? "partij" : "partijen"} met stempositie</div>
          </div>
          <p className="mt-1 text-xs text-slate-500">Groen is vóór, rood is tegen.</p>
          <div className="mt-3 space-y-2">
            {partijStemmen.map((x) => (
              <div key={x.partij} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PARTIJKLEUR[x.partij] }} aria-hidden />
                <span className="w-32 shrink-0 truncate text-xs font-semibold text-slate-800">{x.partij}</span>
                <div className="flex h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200" role="meter" aria-label={`${x.partij}: ${x.voor} keer voor, ${x.tegen} keer tegen gestemd.`}>
                  <div className="h-2.5 bg-emerald-600" style={{ width: `${x.voor + x.tegen > 0 ? (100 * x.voor) / (x.voor + x.tegen) : 0}%` }} />
                  <div className="h-2.5 bg-red-500" style={{ width: `${x.voor + x.tegen > 0 ? (100 * x.tegen) / (x.voor + x.tegen) : 0}%` }} />
                </div>
                <span className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{x.voor} voor · {x.tegen} tegen</span>
              </div>
            ))}
          </div>
        </Card>

      {/* PARTIJANALYSE: zichtbaar zodra op een partij is gefilterd */}
      {analyse && (
        <Card className="p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[analyse.partij] }} />
              Partijanalyse: {analyse.partij}
            </div>
            <div className="text-xs font-medium text-slate-500">
              {analyse.metStem.length} {analyse.metStem.length === 1 ? "voorstel" : "voorstellen"} met gepubliceerde stemverdeling
            </div>
          </div>
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Tegen gestemd op groen-positieve voorstellen</p>
                  <p>Voorstellen die positief zijn voor groen, bomen en de doelen van de Natuurherstelverordening (NHV: conform), maar waar {analyse.partij} tegen stemde.</p>
                  {analyse.tegenGroenPositief.length === 0 ? (
                    <p className="text-slate-500">Geen van de voorstellen met bekende stemverdeling.</p>
                  ) : (
                    analyse.tegenGroenPositief.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span> <span className="text-slate-500">({v.datum})</span></p>
                    ))
                  )}
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Tegen op groen-positieve voorstellen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{analyse.tegenGroenPositief.length}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">voorstellen die conform groen, bomen en NHV zijn</div>
                <button
                  className="mt-2 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  onClick={() => { setFStem("tegen"); setFNhv("conform"); }}
                >
                  <IconEye className="h-3.5 w-3.5" /> Bekijk voorstellen
                </button>
              </div>
            </ClickTooltip>
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Voor gestemd op groen-negatieve voorstellen</p>
                  <p>Voorstellen die een negatief effect hebben op groen, bomen en de NHV-doelen (NHV: strijdig) en die bouwen en stedelijke gebiedsontwikkeling bevorderen, maar waar {analyse.partij} voor stemde.</p>
                  {analyse.voorGroenNegatief.length === 0 ? (
                    <p className="text-slate-500">Geen van de voorstellen met bekende stemverdeling.</p>
                  ) : (
                    analyse.voorGroenNegatief.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span> <span className="text-slate-500">({v.datum})</span></p>
                    ))
                  )}
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Voor op groen-negatieve voorstellen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{analyse.voorGroenNegatief.length}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">strijdig met groen, bomen en NHV, wel bouw en verdichting</div>
                <button
                  className="mt-2 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  onClick={() => { setFStem("voor"); setFNhv("strijdig"); }}
                >
                  <IconEye className="h-3.5 w-3.5" /> Bekijk voorstellen
                </button>
              </div>
            </ClickTooltip>
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Gestemd volgens het partijstandpunt</p>
                  {analyse.totaal === 0 ? (
                    <p className="text-slate-500">Van deze partij zijn in dit dashboard nog geen individuele stemmen gepubliceerd in het officiële raadsverslag.</p>
                  ) : (
                    <p>{analyse.inLijn} van {analyse.totaal} bekende stemmen van de raadsfractie waren in lijn met het officiële partijstandpunt.</p>
                  )}
                  <p className="text-slate-500">Per stem is dit ook zichtbaar in de details van elk voorstel, in de kolom partijlijn.</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">In lijn met het partijstandpunt</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">
                  {analyse.totaal === 0 ? <span className="text-slate-400">n.v.t.</span> : `${analyse.inLijn}/${analyse.totaal}`}
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  {analyse.totaal === 0
                    ? "nog geen individuele stemmen bekend"
                    : `${Math.round((analyse.inLijn / analyse.totaal) * 100)}% van de bekende fractiestemmen`}
                </div>
              </div>
            </ClickTooltip>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-slate-500">{gefilterd.length} {gefilterd.length === 1 ? "voorstel" : "voorstellen"} · klik op een kaart voor een toelichting, of op Details voor alle stemmen en standpunten</p>
        {(fOnderwerp !== "alle" || fPartij !== "alle" || fLid !== "alle" || fStem !== "alle" || fNhv !== "alle" || fJaar !== "alle" || fVan !== "" || fTot !== "") && (
          <button
            className="rounded-md px-3 py-1.5 text-sm font-medium text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            onClick={() => { setFOnderwerp("alle"); setFPartij("alle"); setFLid("alle"); setFStem("alle"); setFNhv("alle"); setFJaar("alle"); setFVan(""); setFTot(""); }}
          >
            Filters wissen
          </button>
        )}
      </div>
      <p className="px-1 text-xs text-slate-400">Bron stemgedrag: OpenBesluitvorming (openbare iBabs-gegevens) · alle moties sinds 18 maart 2026 plus groenmoties sinds 2022 · dagelijks ververst om 08:00 · laatst geladen: {RAADS_GELADEN}</p>

      {/* VOORSTELLEN */}
      <div className="grid gap-4 lg:grid-cols-2">
        {gefilterd.slice(0, limiet).map((v) => {
          const t = stemmenTelling(v);
          const totaal = t.voor + t.tegen + t.onthouding + t.afwezig;
          const open = openId === v.id;
          return (
            <ClickTooltip
              key={v.id}
              placement="top"
              className={open ? "lg:col-span-2" : ""}
              inhoud={
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-slate-800">{v.titel}</p>
                  {v.stemverdelingBekend ? (
                    <p>Uitslag: <strong>{t.voor} voor</strong> · {t.tegen} tegen · {t.onthouding} onthouding → <strong>{t.aangenomen === null ? "uitslag volgt" : t.aangenomen ? "aangenomen" : "verworpen"}</strong>.</p>
                  ) : (
                    <p>Uitslag: <strong>{v.uitslag}</strong> — stemverdeling volgt na publicatie raadsverslag.</p>
                  )}
                  {v.rn ? (
                    <p>Rotterdam Natuurlijk!: <StemIcon stem={v.rn} withLabel /></p>
                  ) : (
                    <p>Standpunt Rotterdam Natuurlijk!: nog niet gepubliceerd</p>
                  )}
                  <p>NHV: {v.nhv.status} — {v.nhv.bepaling}.</p>
                  <button
                    className="mt-1 inline-flex items-center gap-1.5 rounded-md font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={(e) => { e.stopPropagation(); setOpenId(v.id); }}
                  >
                    <IconEye className="h-3.5 w-3.5" /> Alle details openen
                  </button>
                </div>
              }
            >
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="pb-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{v.onderwerp}</Badge>
                  <NhBadge status={v.nhv.status} />
                  {t.aangenomen === null ? (
                    <Badge className="bg-slate-100 text-slate-700">Uitslag volgt</Badge>
                  ) : (
                    <Badge className={t.aangenomen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}>
                      {t.aangenomen ? "Aangenomen" : "Verworpen"}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-base leading-snug">{v.titel}</CardTitle>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <IconClock className="h-3.5 w-3.5" /> {fmtDatum(v.datum)} · Vergadering gemeenteraad
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {v.stemverdelingBekend ? (
                  <div className="flex h-6 w-full overflow-hidden rounded-full" role="img" aria-label={`${t.voor} voor, ${t.tegen} tegen, ${t.onthouding} onthouding`}>
                    <div className="flex items-center justify-center bg-emerald-500 text-[11px] font-bold text-white" style={{ width: `${(t.voor / totaal) * 100}%` }}>{t.voor}</div>
                    <div className="flex items-center justify-center bg-red-500 text-[11px] font-bold text-white" style={{ width: `${(t.tegen / totaal) * 100}%` }}>{t.tegen}</div>
                    <div className="flex items-center justify-center bg-amber-400 text-[11px] font-bold text-slate-900" style={{ width: `${(t.onthouding / totaal) * 100}%` }}>{t.onthouding}</div>
                    <div className="bg-slate-300" style={{ width: `${(t.afwezig / totaal) * 100}%` }} />
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">Uitslag: <strong>{v.uitslag}</strong> — stemverdeling per partij volgt na publicatie van het officiële raadsverslag.</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  {v.stemverdelingBekend && (
                    <div className="flex gap-3">
                      <span className="inline-flex items-center gap-1"><IconCheck className="h-3.5 w-3.5 text-emerald-600" /> {t.voor} voor</span>
                      <span className="inline-flex items-center gap-1"><IconXmark className="h-3.5 w-3.5 text-red-600" /> {t.tegen} tegen</span>
                      <span className="inline-flex items-center gap-1"><IconMinus className="h-3.5 w-3.5 text-amber-600" /> {t.onthouding} onthouding</span>
                    </div>
                  )}
                  <button
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : v.id); }}
                    aria-expanded={open}
                  >
                    <IconEye className="h-4 w-4" /> {open ? "Inklappen" : "Details"}
                  </button>
                </div>
                {open && (
                  <div
                    className="mt-4 space-y-5 border-t border-slate-100 pt-4"
                    style={{ animation: "dashOpen 0.3s ease-out" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <VoorstelUitgebreid v={v} onOpenLid={(l) => setOpenLid(l)} />
                  </div>
                )}
              </CardContent>
            </Card>
            </ClickTooltip>
          );
        })}
      </div>
      {gefilterd.length > limiet && (
        <div className="flex justify-center">
          <button
            className="rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            onClick={() => setLimiet((x) => x + 60)}
          >
            Toon meer ({gefilterd.length - limiet} van {gefilterd.length} voorstellen nog niet zichtbaar)
          </button>
        </div>
      )}
      {gefilterd.length === 0 && (
        <Card><CardContent className="py-10 text-center text-slate-500">Geen voorstellen gevonden met deze filters.</CardContent></Card>
      )}

      {/* DETAIL: LID */}
      <Dialog open={openLid !== null} onOpenChange={(o) => !o && setOpenLid(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          {openLid && <LidProfiel lid={openLid} onOpenVoorstel={(v) => { setOpenLid(null); setFOnderwerp("alle"); setFPartij("alle"); setFLid("alle"); setFStem("alle"); setFNhv("alle"); setFJaar("alle"); setFVan(""); setFTot(""); setOpenId(v.id); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VoorstelUitgebreid({ v, onOpenLid }: { v: Voorstel; onOpenLid: (l: Lid) => void }) {
  const verwacht = nhvVerwacht(v);
  const partijen = Object.keys(PARTIJKLEUR);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Linkerkolom: uitslag, standpunten en bronnen */}
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline">Uitslag: {v.uitslag}</Badge>
            <Badge variant="outline">Raadsperiode {raadsperiodeVan(v.datum)}</Badge>
            {v.indieners && <span className="text-xs text-slate-600">Indieners: {v.indieners}</span>}
          </div>
          <a href={v.bron} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
            <IconEye className="h-3.5 w-3.5" /> {v.bronLabel}
          </a>
          {!v.stemverdelingBekend && (
            <p className="mt-2 text-xs text-slate-600">De stemverdeling per partij volgt na publicatie van het officiële raadsverslag.</p>
          )}
        </div>
        {v.rn ? (
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 bg-emerald-50 p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconLeaf className="h-3.5 w-3.5" /> Rotterdam Natuurlijk!</div>
            <p className="mb-2"><StemIcon stem={v.rn} withLabel /></p>
            <p className="text-sm leading-relaxed text-slate-700">{v.rnMotivatie}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">Rotterdam Natuurlijk!</div>
            <p className="text-sm text-slate-600">Voor dit voorstel heeft Stichting Rotterdam Natuurlijk! (nog) geen gepubliceerd standpunt.</p>
          </div>
        )}
        <div className={`rounded-xl border border-slate-200 border-l-4 p-4 ${v.nhv.status === "strijdig" ? "border-l-red-500 bg-red-50" : "border-l-emerald-500 bg-emerald-50"}`}>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700"><IconGavel className="h-3.5 w-3.5" /> Natuurherstelverordening</div>
          <p className="mb-2"><NhBadge status={v.nhv.status} /></p>
          <p className="text-sm leading-relaxed text-slate-700">{v.nhv.toelichting}</p>
          <p className="mt-2 text-xs text-slate-600">Bron: {v.nhv.bepaling} ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Cobra Groeninzicht</a>{" "}·{" "}
            <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Kaartviewer</a>
          </p>
        </div>
        {v.college ? (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-700"><StemIcon stem={v.college.standpunt} withLabel /> — {v.college.toelichting}</p>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-600">Het collegestandpunt volgt via het officiële raadsverslag.</p>
          </div>
        )}
      </div>

      {/* Rechterkolom: partijstandpunten en stemmen */}
      <div className="space-y-4">
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Officiële partijstandpunten</div>
        <div className="flex flex-wrap gap-2">
          {partijen.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[p] }} />
              <span className="font-semibold">{p}</span>
              <StemIcon stem={v.partijStandpunt[p] ?? "afwezig"} />
            </span>
          ))}
        </div>
        </div>

      {/* Stemmen per persoon */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Stemmen per persoon</div>
          <span className="text-[11px] font-medium text-slate-400">{verwacht ? `NHV-verwachting: ${verwacht}` : "NHV: neutraal"}</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Raadslid / wethouder</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {relevanteLeden(v).map((l) => {
                const s = voteOf(l, v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? (s === verwacht) : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(l, v.datum)] : l.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(l, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={l.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <button
                        className="inline-flex flex-wrap items-center gap-1.5 font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenLid(l)}
                        aria-label={`Open profiel van ${l.naam}`}
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PARTIJKLEUR[l.partij] }} />
                        {l.naam}
                        <span className="text-xs font-normal text-slate-500">({l.partij})</span>
                        {l.rol === "wethouder" && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">B&amp;W</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2"><StemIcon stem={s} withLabel /></td>
                    <td className="px-3 py-2">
                      {lijn === null ? <span className="text-slate-400">—</span> : lijn
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> in lijn</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> afwijkend</span>}
                    </td>
                    <td className="px-3 py-2">
                      {conform === null ? <span className="text-slate-400">—</span> : conform
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> conform</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> strijdig</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-400">Partijlijn: gestemd in lijn met de fractiemeerderheid van de eigen partij. Wethouders hebben in de raad geen stemrecht; hun stemmen van vóór aantreden als college (juli 2026) telden nog als raadslid. Klik op een naam voor het stemoverzicht en conformiteitsscores van deze persoon.</p>
      </div>
      </div>
    </div>
  );
}

function LidProfiel({ lid, onOpenVoorstel }: { lid: Lid; onOpenVoorstel: (v: Voorstel) => void }) {
  const scores = lidScores(lid);
  return (
    <div className="space-y-5">
      <DialogHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }}>
            {lid.naam.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div>
            <DialogTitle className="text-left text-xl">{lid.naam}</DialogTitle>
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }} />
              {lid.partij} · {lid.zetels ?? ZETELS[lid.partij] ?? "?"} zetels{(lid.coalitie ?? COALITIE.includes(lid.partij)) ? " · coalitie" : " · oppositie"} · {lid.rol === "wethouder" ? `Wethouder${lid.portefeuille ? ` (${lid.portefeuille})` : ""}` : "Raadslid"}{lid.van ? ` · zetel ${lid.van.slice(0, 4)}${lid.tot ? `-${lid.tot.slice(0, 4)}` : "-nu"}` : ""} · <IconUsers2 className="h-3.5 w-3.5" /> {VOORSTELLEN.filter((v) => voteOf(lid, v) !== "afwezig").length} stemmen
            </p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-wrap gap-4">
        <ScoreMeter label="Conform eigen partijstandpunt" pct={scores.partij} kleur={PARTIJKLEUR[lid.partij]} />
        <ScoreMeter label="Overeenkomst Rotterdam Natuurlijk!" pct={scores.rn} kleur="#0d9488" />
        <ScoreMeter label="Overeenkomst NHV-doelen" pct={scores.nhv} kleur="#15803d" />
      </div>

      <div>
        <h4 className="mb-2 text-sm font-bold text-slate-700">Stemoverzicht over tijd</h4>
        {lid.rol === "wethouder" && (
          <p className="mb-2 text-xs text-slate-500">Wethouders hebben in de gemeenteraad geen stemrecht; onderstaande stemmen zijn geplaatst vóór aantreden als college van B&amp;W.</p>
        )}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Datum</th>
                <th className="px-3 py-2">Voorstel</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {[...VOORSTELLEN].sort((a, b) => (a.datum < b.datum ? 1 : -1)).filter((v) => voteOf(lid, v) !== "afwezig").map((v) => {
                const s = voteOf(lid, v);
                const verwacht = nhvVerwacht(v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? s === verwacht : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(lid, v.datum)] : lid.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(lid, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={v.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fmtDatum(v.datum)}</td>
                    <td className="px-3 py-2">
                      <button
                        className="text-left font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenVoorstel(v)}
                      >
                        {v.titel}
                      </button>
                    </td>
                    <td className="px-3 py-2"><StemIcon stem={s} withLabel /></td>
                    <td className="px-3 py-2">
                      {lijn === null ? <span className="text-slate-400">—</span> : lijn
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> in lijn</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> afwijkend</span>}
                    </td>
                    <td className="px-3 py-2">
                      {conform === null ? <span className="text-slate-400">—</span> : conform
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /></span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /></span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   TAB: BOMEN & GROEN
   ========================================================================== */
function kroonKleur(pct: number) {
  if (pct >= 30) return "#14532d";
  if (pct >= 20) return "#22c55e";
  if (pct >= 10) return "#fbbf24";
  return "#f97316";
}

function kroonStatusTekst(pct: number, key: string) {
  if (key === "HAV") return "Haven- en bedrijventerrein: de 30%-norm voor woonbuurten geldt hier niet, en dit gebied valt grotendeels buiten de officiële stedelijke ecosysteemgebieden van de NHV.";
  if (pct >= 30) return "Voldoende: voldoet aan de 30% boomkroonbedekking uit de 3-30-300-vuistregel.";
  if (pct >= 20) return "Matig: ruim boven het Rotterdamse gemiddelde van 10%, maar nog onder de 30%-norm voor woonbuurten.";
  if (pct >= 10) return "Onvoldoende: duidelijk onder de 30%-norm voor woonbuurten, een vergroeningsopgave.";
  return "Grote vergroeningsopgave: ver onder de 30%-norm voor woonbuurten.";
}

/* Informatie-pictogram (.inline, geen externe iconenlibrary nodig) */
function IcoonInfo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function BomenTab({ focus, onFocusHandled, onOpenParkhaven }: { focus: ZoekFocus | null; onFocusHandled: () => void; onOpenParkhaven: () => void }) {
  const [view, setView] = useState<"kaart" | "lijst" | "gemeente">("kaart");
  const [selMelding, setSelMelding] = useState<string | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);
  const [selWijk, setSelWijk] = useState<string | null>(null);
  const [wijkTabelOpen, setWijkTabelOpen] = useState(true);
  const [wijkRestOpen, setWijkRestOpen] = useState(false);
  const [batenPeriode, setBatenPeriode] = useState<"aanplant2026" | "aanplant5jaar">("aanplant5jaar");
  const [batenUitlegOpen, setBatenUitlegOpen] = useState(false);
  const [batenLocatie, setBatenLocatie] = useState<"stad" | "parkhaven">("stad");
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [wijkTip, setWijkTip] = useState<{ x: number; y: number } | null>(null);
  const [kaartTypes, setKaartTypes] = useState<Record<string, boolean>>({ geplant: true, gekapt: true, ziek: true, kapVerleend: true, kapAangevraagd: true });
  const countUp = useCountUp(KROON_OPP_M2);

  /* Zoekresultaat uit de globale zoekbalk openen (melding op de kaart tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "melding") {
      const melding = MELDINGEN.find((m) => m.id === focus.id);
      if (melding) {
        setKaartTypes((t) => ({ ...t, [melding.type]: true }));
        setSelMelding(focus.id);
        setView("kaart");
      }
      onFocusHandled();
    }
  }, [focus]);

  /* LIVE: bomenregister en kapvergunningenregister direct bij de gemeente ophalen */
  const [live, setLive] = useState<LiveData | null>(null);
  const [liveOk, setLiveOk] = useState(false);

  useEffect(() => {
    let actief = true;
    (async () => {
      try {
        const kapJson = await (await fetch(LIVE_KAP_URL)).json();
        let bomen: number | null = null;
        try {
          const bomenJson = await (await fetch(LIVE_BOMEN_URL)).json();
          if (typeof bomenJson.count === "number") bomen = bomenJson.count;
        } catch {
          /* boomteller valt terug op de momentopname */
        }
        const features: { attributes?: Record<string, unknown>; geometry?: { x: number; y: number } }[] = kapJson.features || [];
        if (!features.length) return;
        const kap: LiveKapPunt[] = features.map((f) => {
          const a = (f.attributes || {}) as Record<string, string | number | null>;
          const g = (f.geometry || { x: 0, y: 0 }) as { x: number; y: number };
          const ms = Number(a.Datum_Kapvergunning_aangevraagd || 0);
          return {
            id: "KAP-" + String(a.BEHEEROBJECTOMSCHRIJVING || g.x + "-" + g.y),
            boom: String(a.BEHEEROBJECTOMSCHRIJVING || "onbekend"),
            soort: String(a.BOOMSORTIMENT || "onbekende soort"),
            maatregel: String(a.MAATREGEL || ""),
            status: String(a.Status_kapvergunning || "onbekend"),
            datum: ms ? new Date(ms).toLocaleDateString("nl-NL") : "onbekend",
            datumMs: ms,
            kx: KAP_SVG.ax * g.x + KAP_SVG.bx * g.y + KAP_SVG.cx,
            ky: KAP_SVG.ay * g.x + KAP_SVG.by * g.y + KAP_SVG.cy,
          };
        });
        if (!actief) return;
        setLive({
          bomen,
          kap,
          verleend: kap.filter((i) => i.status === "verleend").length,
          aangevraagd: kap.filter((i) => i.status === "aangevraagd").length,
          verwijderen: kap.filter((i) => i.maatregel === "Boom verwijderen").length,
          snoei: kap.length - kap.filter((i) => i.maatregel === "Boom verwijderen").length,
        });
        setLiveOk(true);
      } catch {
        /* momentopname blijft staan */
      }
    })();
    return () => {
      actief = false;
    };
  }, []);

  /* Live kapvergunningen als punten op de kaart, met exacte positie */
  const livePunten: Melding[] = useMemo(
    () =>
      live
        ? live.kap.map((p) => ({
            id: p.id,
            datum: p.datum,
            type: p.status === "verleend" ? "kapVerleend" : "kapAangevraagd",
            locatie: p.soort,
            status: "kapvergunning " + p.status,
            detail: "Boom nr. " + p.boom + (p.maatregel ? " · " + p.maatregel : ""),
            bron: "Kapvergunningenregister gemeente Rotterdam (live)",
            link: LIVE_KAP_KAART,
            x: 0,
            y: 0,
            lat: 0,
            lon: 0,
            kx: p.kx,
            ky: p.ky,
          }))
        : [],
    [live]
  );

  /* Kapvergunningen per aanvraag gegroepeerd: aantal bomen per aanvraag */
  const kapGroepen = useMemo(() => {
    if (!live) return [];
    const groepen = new Map<string, { key: string; datumMs: number; datum: string; status: string; aantal: number; soorten: string[] }>();
    for (const p of live.kap) {
      const key = p.datumMs + "-" + p.status;
      const g = groepen.get(key) || { key, datumMs: p.datumMs, datum: p.datum, status: p.status, aantal: 0, soorten: [] };
      g.aantal += 1;
      if (p.soort && p.soort !== "onbekende soort" && g.soorten.length < 3 && !g.soorten.includes(p.soort)) g.soorten.push(p.soort);
      groepen.set(key, g);
    }
    return Array.from(groepen.values()).sort((a, b) => b.datumMs - a.datumMs);
  }, [live]);

  const liveBomen = live && live.bomen != null ? live.bomen : LIVE_SNAPSHOT.bomen;
  const liveKapAantal = live ? live.kap.length : LIVE_SNAPSHOT.kapTotaal;
  const liveKapVerleend = live ? live.verleend : LIVE_SNAPSHOT.verleend;
  const liveKapAangevraagd = live ? live.aangevraagd : LIVE_SNAPSHOT.aangevraagd;
  const liveKapVerwijderen = live ? live.verwijderen : LIVE_SNAPSHOT.verwijderen;
  const liveKapSnoei = live ? live.snoei : LIVE_SNAPSHOT.snoei;
  const alleKaartMeldingen = useMemo(() => [...MELDINGEN, ...livePunten], [livePunten]);
  const kaartMeldingen = alleKaartMeldingen.filter((m) => kaartTypes[m.type]);

  const typeTelling = {
    geplant: MELDINGEN.filter((m) => m.type === "geplant").length,
    gekapt: MELDINGEN.filter((m) => m.type === "gekapt").length,
    ziek: MELDINGEN.filter((m) => m.type === "ziek").length,
  };

  return (
    <div className="space-y-5">
      {/* Bomenteller */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-emerald-100">
              <IconLeaf className="h-4 w-4" /> Netto boomkroonoppervlakte in Rotterdam (NHV-artikel 8)
              <ClickTooltip
                className="ml-1"
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Wat is boomkroonoppervlakte?</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner. 72% groeit op openbare grond.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies t.o.v. de nulmeting, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend. Steden onder de referentiewaarde hebben een vergroeningsopgave.</p>
                  </div>
                }
              >
                <IcoonInfo className="h-4 w-4 text-emerald-100" />
              </ClickTooltip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-6">
              <div>
                <div className="text-5xl font-extrabold tabular-nums">{nf.format(countUp)} <span className="text-xl font-semibold text-emerald-100">m²</span></div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100">
                  <IconArrowTrendUp className="h-4 w-4" /> {nf.format(KROON_OPP_HA)} hectare · {KROON_PCT_GEMEENTE}% van het gemeentegebied
                </p>
              </div>
              <div className="flex gap-4 rounded-xl bg-emerald-900/30 p-4 text-sm">
                <div>
                  <div className="text-2xl font-bold tabular-nums">{KROON_PCT_STED}%</div>
                  <div className="text-emerald-100">bedekking in het hele stedelijke gebied ({KROON_KM2_STED} km², excl. haven- en industriegebied)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tabular-nums">+{nf.format(NETTO_TOENAME_2025)}</div>
                  <div className="text-emerald-100">bomen erbij in 2025 (netto) · {nf.format(BOMEN_KAP_2025)} bomen in verleende kapvergunningen</div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-50">
              <span className="font-semibold">Wat betekent dit getal?</span>{" "}
              De boomkroonoppervlakte is het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële NHV-maat voor stedelijk groen. Rotterdam telt {nf.format(KROON_OPP_HA)} hectare ({KROON_PCT_GEMEENTE}% van het gemeentegebied, {KROON_M2_PER_INWONER} m² per inwoner), gemeten in april 2025. Bij middagzon is dit oppervlak ook de schaduw die alle bomen samen werpen; op schaduwplekken liggen oppervlakken volgens de US EPA tot 11-25°C koeler dan in de volle zon. Beweeg over het info-pictogram voor de volledige uitleg.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-emerald-200">
                NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking in stedelijk gebied, vanaf 2031 elke zes jaar een toenemende trend · Meting:{" "}
                <a href={KROON_BRON} target="_blank" rel="noreferrer" className="underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Klimaateffectatlas — Bomen per buurt (april 2025)</a>
              </p>
              <button
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                onClick={() => setKroonOpen(true)}
              >
                <IconEye className="h-3.5 w-3.5" /> Details: per wijk en type
              </button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
              <IconChart className="h-4 w-4" /> Boomkroon per Rotterdammer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-extrabold text-emerald-700">{KROON_M2_PER_INWONER} <span className="text-xl font-semibold text-slate-400">m²</span></div>
            <p className="mt-1 text-sm text-slate-600">{nf.format(KROON_OPP_M2)} m² boomkroon ÷ {nf.format(INWONERS)} inwoners (1 jan 2025) · ±{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per inwoner ({nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen incl. bosplantsoen)</p>
            <p className="mt-2 text-xs text-slate-400">Trend bomenbestand openbaar gebied (beweeg over de lijn voor jaartallen):</p>
            <div
              className="mt-2 h-28"
              role="img"
              aria-label={`Trend bomenbestand openbaar gebied, ${BOMEN_TREND[0].jaar} tot ${BOMEN_TREND[BOMEN_TREND.length - 1].jaar}: van ${nf.format(BOMEN_TREND[0].stand)} naar ${nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)} bomen`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="jaar"
                    interval={0}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    domain={["dataMin - 1500", "dataMax + 1500"]}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => [nf.format(value), "Bomen in beheer"]}
                    labelFormatter={(jaar: string) => `Per 1 januari ${Number(jaar) + 1}`}
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* STAND T.O.V. NHV-NULPUNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconArrowTrendUp className="h-4 w-4 text-emerald-700" /> Stand t.o.v. het NHV-nulpunt (18 augustus 2024)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Bomenbestand (openbaar gebied)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</span>
                <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> toename</Badge>
              </div>
              <p className="mt-1 text-xs text-emerald-900/80">
                netto sinds 1 januari 2024, de meting vlak vóór het nulpunt: {nf.format(NHV_NULPUNT.start)} bomen {">"} {nf.format(NHV_NULPUNT.stand)} bomen (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Boomkroon (officiële NHV-maatstaf)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-slate-800">{KROON_PCT_GEMEENTE}%</span>
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> EU-hermeting vanaf 2030</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Eerste meting ná het nulpunt: april 2025 ({nf.format(KROON_OPP_HA)} ha boomkroon). De officiële vergelijking met de Copernicus-nulmeting 2024 volgt pas bij de EU-hermeting vanaf 2030.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Tijdlijn naar de 2030-norm</p>
              <div
                className="relative mt-6 h-2 rounded-full bg-slate-200"
                role="img"
                aria-label={`Tijdlijn van het nulpunt op ${NHV_NULPUNT.datum} naar de norm van 31 december 2030. Positie nu: ${NHV_NULPUNT.voortgangPct} procent van de periode verstreken. Meting april 2025: ${nf.format(KROON_OPP_HA)} hectare boomkroon.`}
              >
                <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 left-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-700 shadow" />
                <div className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-600 shadow" style={{ left: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 right-0 h-4 w-4 translate-x-1/2 rounded-full border-2 border-white bg-amber-500 shadow" />
                {/* Hover-zones: per fase uitleg bij de cursor */}
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: 0, width: `${NHV_NULPUNT.voortgangPct}%` }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, right: 0 }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: 0, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ right: 0, transform: "translateX(50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
              </div>
              {tijdlijnTip && (
                <KaartTip x={tijdlijnTip.x} y={tijdlijnTip.y}>
                  {tijdlijnTip.fase === "nulpunt" && (
                    <div>
                      <p className="font-bold text-slate-800">18 augustus 2024 · nulpunt</p>
                      <p className="mt-1">De Natuurherstelverordening treedt in werking. Uitgangspunt is de boomkroonbedekking in het stedelijke gebied op dit moment (Copernicus-nulmeting 2024).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nulpunt-nu" && (
                    <div>
                      <p className="font-bold text-slate-800">18 aug 2024 tot nu</p>
                      <p className="mt-1">Eerste meting na het nulpunt (april 2025): {nf.format(KROON_OPP_HA)} ha boomkroon. Bomenbestand openbaar gebied: +{nf.format(NHV_NULPUNT.nettoSinds)} bomen sinds 1 januari 2024 (bomenbalans).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu" && (
                    <div>
                      <p className="font-bold text-slate-800">Nu · {LAATST_BIJGEWERKT.split(",")[0]}</p>
                      <p className="mt-1">{nf.format(KROON_OPP_HA)} ha boomkroon (meting april 2025): {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_PCT_STED}% van het stedelijke gebied.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu-norm" && (
                    <div>
                      <p className="font-bold text-slate-800">Van nu tot 31 december 2030</p>
                      <p className="mt-1">Norm: geen nettoverlies van boomkroonbedekking t.o.v. de nulmeting (NHV-art. 8). De officiële vergelijking volgt bij de EU-hermeting vanaf 2030.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "norm" && (
                    <div>
                      <p className="font-bold text-slate-800">31 december 2030 · norm</p>
                      <p className="mt-1">Geen nettoverlies van boomkroonbedekking. Vanaf 1 januari 2031 geldt: elke zes jaar een aantoonbaar toenemende trend.</p>
                    </div>
                  )}
                </KaartTip>
              )}
              <div className="mt-3 flex flex-wrap justify-between gap-1 text-[11px] font-medium text-slate-500">
                <span>18 aug 2024 · nulpunt</span>
                <span className="font-bold text-emerald-700">nu: {nf.format(KROON_OPP_HA)} ha boomkroon</span>
                <span>31 dec 2030 · geen nettoverlies</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">Landelijke status: de nulmeting is vastgelegd (PBL, 18 februari 2026); de definitieve nulmeting met alle gegevens over het startjaar 2024 volgde op 25 augustus 2026. Of Nederland in 2030 boven de nulmeting uitkomt, wordt pas dan beoordeeld.</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Toelichting: de bomenbalans telt alleen bomen in openbaar gebied (bosplantsoen buiten beschouwing gelaten); kap op particuliere grond is daarin niet meegewogen (in 2025: 2.959 bomen in verleende kapvergunningen, geteld in officiële besluiten). De gemeente spreekt van toename van groen, terwijl Natuur &amp; Milieu in 2024 voor Rotterdam een afname van het totale groenoppervlak constateerde; de gemeente gaat dat verschil onderzoeken. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (2024: +536; 2025: +1.155), officiële gemeentebladpublicaties van verleende kapvergunningen, Klimaateffectatlas (meting april 2025), PBL-nulmeting groen (18 februari 2026; definitieve versie met alle gegevens over startjaar 2024: 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMKROONTREND: officiële trend nog niet meetbaar, wel richting-indicatoren */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Boomkroontrend: neemt het kroonvolume af of toe?
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> officiële trend volgt bij de tweede meting</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-slate-700">
            Er is pas <span className="font-semibold">één</span> kroonmeting na het nulpunt (april 2025: {nf.format(KROON_OPP_HA)} hectare). Of het kroonvolume officieel afneemt of toeneemt, valt daarmee nog niet te zeggen: de vergelijking met de PBL-nulmeting 2024 volgt bij de EU-hermeting vanaf 2030. De beschikbare cijfers laten wél zien waar de druk op de kroonbedekking vandaan komt:
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Omhoog: netto aanwas bomen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                bomen erbij netto sinds 1 januari 2024 (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025; bomenbalans openbaar gebied). Let op: jonge bomen dragen de eerste jaren nog weinig bij aan de kroonbedekking; een volwassen boom bedekt gemiddeld ±{GEM_KROON_PER_BOOM} m².
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-red-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconArrowTrendDown className="h-3.5 w-3.5" /> Omlaag: verleende kapvergunningen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-red-700">{nf.format(BOMEN_KAP_2025)}</p>
              <p className="mt-1 text-xs leading-relaxed text-red-900/80">
                bomen met kapvergunning in 2025 (inclusief particuliere grond, geteld in officiële besluiten). Samen goed voor tot ±{((BOMEN_KAP_2025 * GEM_KROON_PER_BOOM) / 10000).toFixed(1).replace(".", ",")} hectare kroon die kan verdwijnen. Kap van volwassen bomen slaat direct op de kroonbedekking; herplant compenseert dat pas na jaren.
              </p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconEye className="h-3.5 w-3.5" /> Signaal: totaal groen daalt</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-800">2024</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                Natuur &amp; Milieu constateerde voor Rotterdam een afname van het totale groenoppervlak. Groen is een bredere maat dan boomkroon (ook gras en struiken tellen mee), maar het is wel een signaal in dezelfde richting. De gemeente gaat het verschil met eigen cijfers onderzoeken.
              </p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm leading-relaxed text-slate-700">
            <span className="font-semibold">Indicatief beeld:</span> korte termijn lichte druk omlaag (kap van volwassen bomen werkt direct), langere termijn lichte druk omhoog door de netto aanwas. Of het netto-resultaat in 2030 plus of min is, bepaalt de officiële hermeting van de boomkroonbedekking vanaf 2030.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Bronnen: jaarlijkse bomenbalans gemeente Rotterdam, verleende kapvergunningen uit officiële gemeentebladpublicaties (geteld door Stichting Rotterdam Natuurlijk!), Klimaateffectatlas — Bomen per buurt (april 2025), Natuur &amp; Milieu Groenmonitor (2024), PBL-nulmeting stedelijk groen en boomkroonbedekking (2024, definitieve versie 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMBATEN-BALANS: wat verwijdering wegneemt en wat aanplant toevoegt */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconChart className="h-4 w-4" /> Boombaten-balans: wat er weggaat en wat aanplant toevoegt
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> baten geverifieerd (Bomenspotter, i-Tree ECO NL)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-2xl text-sm leading-relaxed text-slate-700">
              Van elke boom in het officiële bomenregister is de kroonbreedte gemeten. Daarmee is per boom het kroonoppervlak te berekenen en, met kengetallen uit echte per-boomwaarden van Bomenspotter (i-Tree ECO NL en EuroTrees), ook de CO2-vastlegging, waterafvang, luchtzuivering en de geschatte jaarlijkse boombaten. Hier staat de som van al die waarden aan twee kanten van de balans.
            </p>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies de locatie van de boombaten-balans">
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "stad" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("stad")}
                >
                  hele stad
                </button>
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "parkhaven" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("parkhaven")}
                >
                  Parkhaven
                </button>
              </div>
              {batenLocatie === "stad" ? (
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies met welke aanplant de verwijderingen worden vergeleken">
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant2026" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant2026")}
                  >
                    aanplant 2026
                  </button>
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant5jaar" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant5jaar")}
                  >
                    aanplant 2022 t/m 2026
                  </button>
                </div>
              ) : (
                <p className="text-right text-[11px] leading-snug text-slate-500">Locatiefilter: kapvergunning Parkhaven 19, {PARKHAVEN.kapN} bomen + {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen (verleend 30 oktober 2025)</p>
              )}
            </div>
          </div>
          {(() => {
            const isParkhaven = batenLocatie === "parkhaven";
            const weg = isParkhaven
              ? { kop: "Kap Parkhaven 19 (vergunning)", n: PARKHAVEN.bsN, ha: PARKHAVEN.bsKroonM2 / 10000 }
              : { kop: "Weg (2026)", n: KAP_2026_REG.n, ha: KAP_2026_REG.ha };
            const bij = isParkhaven
              ? { kop: "Herplant Parkhaven (verplicht, volgroeid)", n: PARKHAVEN.verplichtN, ha: PARKHAVEN.verplichtKroonM2 / 10000 }
              : batenPeriode === "aanplant2026"
                ? { kop: "Aanplant 2026 (t/m 15 november)", n: AANPLANT_REG[AANPLANT_REG.length - 1].n, ha: AANPLANT_REG[AANPLANT_REG.length - 1].ha }
                : { kop: "Aanplant 2022 t/m 2026 (huidige kroon)", n: AANPLANT_5JAAR.n, ha: AANPLANT_5JAAR.ha };
            const ha1 = (x: number) => x.toFixed(1).replace(".", ",");
            const ha2 = (x: number) => x.toFixed(2).replace(".", ",");
            // volwassen kengetallen voor de kap-kant, jonge voor de aanplant-kant
            const ton1 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.co2JongKgPerM2 : ITREE.co2KgPerM2)) / 1000).toFixed(1).replace(".", ",");
            const mlnl2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2)) / 1000000).toFixed(2).replace(".", ",");
            const mlnkwh2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2) * ITREE.kwhPerL) / 1000000).toFixed(2).replace(".", ",");
            const kg0 = (ha: number, jong = false) => nf.format(Math.round((ha * 10000 * (jong ? ITREE.luchtJongGPerM2 : ITREE.luchtGPerM2)) / 1000));
            const eur0 = (ha: number, jong = false) => "€ " + nf.format(Math.round(ha * 10000 * (jong ? ITREE.eurJongPerM2 : ITREE.eurPerM2)));
            // Parkhaven: geen schatting maar de exacte per-boomsommen uit Bomenspotter
            const ton1Ph = ((PARKHAVEN.bsCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtPh = nf.format(Math.round(PARKHAVEN.bsLuchtJrKg));
            const eurPh = "€ " + nf.format(PARKHAVEN.bsEurJr);
            const kwhPh = nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL));
            // Parkhaven herplantzijde: uitkomst van de verplichte nieuwe aanplant (Opa 5.1.1), volgroeid,
            // per grootteklasse gerekend met de gemeten kengetallen per kroonklasse (Bomenspotter/i-Tree ECO NL)
            const ton1H = ((PARKHAVEN.verplichtCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtH = nf.format(Math.round(PARKHAVEN.verplichtLuchtJrKg));
            const eurH = "€ " + nf.format(PARKHAVEN.verplichtEurJr);
            const rijen = [
              { label: "Aantal bomen", weg: nf.format(weg.n), bij: nf.format(bij.n), extra: isParkhaven ? "in de kapvergunning van 30 oktober 2025 · verplichte herplant (Opa 5.1.1); waarden volgroeid" : "verwijderd uit het register in 2026 · aangeplant" },
              { label: isParkhaven ? "Kroonoppervlak" : "Kroonoppervlak (nu)", weg: ha2(weg.ha) + " ha", bij: isParkhaven ? ha2(bij.ha) + " ha" : ha1(bij.ha) + " ha", extra: isParkhaven ? "gemeten per boom via Bomenspotter (0,93 ha) · herplant volgroeid, midden-kroondiameter per grootteklasse (0,66 ha)" : "weggehaald · nu aanwezig" },
              { label: isParkhaven ? "Schaduw (gemeten kroon)" : "Schaduw (kroonoppervlak)", weg: nf.format(Math.round(weg.ha * 10000)) + " m²", bij: isParkhaven ? "circa " + nf.format(Math.round(bij.ha * 10000)) + " m² (71%)" : nf.format(Math.round(bij.ha * 10000)) + " m²", extra: isParkhaven ? "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen · volgroeide herplant dekt 71%" : "kroonoppervlak als schaduwoppervlak bij middagzon · nu aanwezig" },
              { label: "CO2-vastlegging (per jaar)", weg: isParkhaven ? ton1Ph + " ton" : ton1(weg.ha) + " ton", bij: isParkhaven ? ton1H + " ton" : ton1(bij.ha, true) + " ton", extra: isParkhaven ? "jaarlijkse vastlegging die verdwijnt · erbij als de herplant volgroeid is" : "jaarlijkse vastlegging die verdwijnt · erbij" },
              { label: "Waterafvang (per jaar)", weg: isParkhaven ? nf.format(PARKHAVEN.bsWaterJrL) + " liter" : mlnl2(weg.ha) + " mln liter", bij: isParkhaven ? nf.format(PARKHAVEN.verplichtWaterJrL) + " liter" : mlnl2(bij.ha, true) + " mln liter", extra: isParkhaven ? "regenwater dat niet meer wordt onderschept · erbij als de herplant volgroeid is" : "regenwater dat niet meer wordt onderschept · erbij" },
              { label: "Verdampingskoeling (indicatief)", weg: isParkhaven ? "circa " + kwhPh + " kWh" : mlnkwh2(weg.ha) + " mln kWh", bij: isParkhaven ? "circa " + nf.format(Math.round(PARKHAVEN.verplichtWaterJrL * ITREE.kwhPerL)) + " kWh" : mlnkwh2(bij.ha, true) + " mln kWh", extra: isParkhaven ? "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij als de herplant volgroeid is" : "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij" },
              { label: "Luchtzuivering (per jaar)", weg: isParkhaven ? luchtPh + " kg" : kg0(weg.ha) + " kg", bij: isParkhaven ? luchtH + " kg" : kg0(bij.ha, true) + " kg", extra: isParkhaven ? "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij als de herplant volgroeid is" : "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij" },
              { label: "Geschatte jaarlijkse boombaten", weg: isParkhaven ? eurPh : eur0(weg.ha), bij: isParkhaven ? eurH : eur0(bij.ha, true), extra: isParkhaven ? "jaarlijkse baten (EuroTrees) die verdwijnen · erbij als de herplant volgroeid is" : "jaarlijkse baten (EuroTrees) die verdwijnen · erbij" },
            ];
            const compensatie = Math.round((100 * bij.ha) / weg.ha);
            return (
              <div>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <span>Wat de balans opmaakt</span>
                    <span className="w-32 text-right text-red-700">{weg.kop}</span>
                    <span className="w-32 text-right text-emerald-700">{bij.kop}</span>
                  </div>
                  {rijen.map((r) => (
                    <div key={r.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{r.label}</p>
                        <p className="text-xs text-slate-500">{r.extra}</p>
                      </div>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-red-700">{r.weg}</span>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-emerald-700">{r.bij}</span>
                    </div>
                  ))}
                </div>
                {isParkhaven && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-300 bg-white p-4">
                    <p className="max-w-xl text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold">Toekomstbeeld: de totale balans van kap en herplant.</span>{" "}
                      De 236 verplichte herplantbomen (Opa 5.1.1) bedekken volgroeid naar verwachting 0,66 hectare: {compensatie}% van de {ha2(weg.ha)} hectare die weggaat. Hoe het kroonoppervlak zich jaar voor jaar herstelt, tot 2075, staat op de aparte tab <span className="font-semibold">Parkhaven</span>.
                    </p>
                    <button
                      className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
                      onClick={onOpenParkhaven}
                    >
                      <IconClock className="h-3.5 w-3.5" /> Open het Parkhaven-scenario
                    </button>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                  {isParkhaven ? (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Impact van de Parkhavenkap bij uitvoering van de vergunning:</span>{" "}-{nf.format(PARKHAVEN.bsN)} bomen en {ha2(weg.ha)} hectare gemeten kroon (plus {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen): {ton1Ph} ton CO2, {nf.format(PARKHAVEN.bsWaterJrL)} liter water, {luchtPh} kg luchtzuivering, {eurPh} aan jaarlijkse baten en circa {kwhPh} kWh aan verdampingskoeling (indicatief) (gemeten per boom via Bomenspotter, i-Tree ECO NL + EuroTrees). Dat is {((100 * weg.ha) / KAP_2026_REG.ha).toFixed(1).replace(".", ",")}% van wat er in heel Rotterdam in 2026 (tot 15 november) uit het register verdween. Stand nu: de {PARKHAVEN.registerN} Parkhavenbomen staan er nog (21 bomen hoger dan 24 m); in 2026 zijn er al {PARKHAVEN.verwijderd2026N} verwijderd.
                    </p>
                  ) : (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Netto beeld 2026 (tot 15 november):</span> {" -"}{nf.format(KAP_2026_REG.n - AANPLANT_REG[AANPLANT_REG.length - 1].n)} bomen en {" -"}{ha1(KAP_2026_REG.ha - AANPLANT_REG[AANPLANT_REG.length - 1].ha)} hectare kroon. {batenPeriode === "aanplant2026" ? "De aanplant van dit jaar bedekt nu" : "De volledige aanplant van vijf jaar samen bedekt nu"} {compensatie}% van het kroonoppervlak dat in 2026 uit het register is weggehaald.
                    </p>
                  )}
                  <button
                    className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
                    onClick={() => setBatenUitlegOpen(!batenUitlegOpen)}
                    aria-expanded={batenUitlegOpen}
                  >
                    <IconEye className="h-3.5 w-3.5" /> {batenUitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
                  </button>
                </div>
                {batenUitlegOpen && (
                  <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                    <p><span className="font-semibold">Harde kant van de balans:</span> alle aantallen en kroonoppervlaktes komen uit het officiële bomenregister van de gemeente Rotterdam ({nf.format(BOMEN_REGISTER.aanwezigN)} aanwezige bomen, samen {ha1(BOMEN_REGISTER.aanwezigHa)} hectare kroon; geraadpleegd 15 november 2026, dagelijks bijgewerkt). Per boom is het kroonoppervlak berekend als 3,14 x (kroonbreedte / 2)². {"Weg"} in de standaardweergave zijn alle bomen die in 2026 uit het register zijn verwijderd: kap, maar ook dode en gevaarlijke bomen. Het register noteert de verwijderdatum pas sinds 2026, daarom begint de balans bij dit jaar.</p>
                    {isParkhaven && (
                      <p><span className="font-semibold">Over de Parkhaven-cijfers:</span> de{" "}<a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning voor Parkhaven 19</a>{" "}(verleend 30 oktober 2025) staat het verwijderen van {PARKHAVEN.kapN} bomen en {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen toe. De cijfers hierboven aan de Parkhaven-zijde zijn geen schatting maar exacte per-boomsommen uit Bomenspotter (de Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees, geraadpleegd 15 november 2026): 159 van de {PARKHAVEN.registerN} registerbomen zijn 1-op-1 gekoppeld aan echte per-boomwaarden ({PARKHAVEN.registerN} aanwezige bomen, samen {ha1(PARKHAVEN.registerHa)} hectare, meest geplant tussen 1955 en 1990, {PARKHAVEN.hoogBomen} bomen hoger dan 24 m). De kap is op 15 november 2026 nog grotendeels niet uitgevoerd; dit jaar zijn er al {PARKHAVEN.verwijderd2026N} Parkhavenbomen uit het register verdwenen. Als herplant staat er nu één zuileik (2022) in het register; de wettelijke herplantplicht schrijft minimaal 236 bomen voor (Opa 5.1.1). De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken. Stichting Rotterdam Natuurlijk! stelt dat de geborgde herplant niet gelijkwaardig is aan wat er verdwijnt: volgroeid bedekken de verplichte 236 bomen naar verwachting circa 0,73 hectare, tegenover 1,0 hectare nu. Het volledige scenario, inclusief het toekomstbeeld en de correctie van eerdere schattingen, staat op de aparte tab Parkhaven.</p>
                    )}
                    <p><span className="font-semibold">Baten-kant (geverifieerd met Bomenspotter):</span> de CO2-vastlegging, waterafvang, luchtzuivering en eurobaten zijn omgerekend per m² kroonoppervlak met kengetallen die zijn afgeleid uit echte per-boomwaarden in Bomenspotter (Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees; gebiedsmonster van 853 bomen rond de Parkhaven, geraadpleegd 15 november 2026). Volwassen bomen (kroon 40-60 m²): 1,32 kg CO2, 21,2 liter water, 8,7 gram luchtverontreiniging en € 15,97 aan jaarlijkse baten per m²; jonge aanplant (tot 20 m²): 1,46 kg CO2, 8,9 liter, 3,7 gram en € 8,19. De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. Eerdere kengetallen (0,12 kg CO2 en € 0,86 per m²) bleken bij deze controle circa 10x, resp. 20x te laag en zijn gecorrigeerd; de Parkhaven-zijde toont sindsdien exacte per-boomsommen. De verdampingskoeling is een indicatieve afleiding van de waterafvang: die neerslag verdampt grotendeels via het bladerdak (i-Tree-interceptiemodel) en elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte. Het kroonoppervlak in deze balans is bovendien het schaduwoppervlak bij middagzon: op de Parkhaven-zijde is dat gemeten (9.301 m² weg, circa 6.626 m² erbij volgroeid).</p>
                    <p><span className="font-semibold">Jonge bomen tellen nog nauwelijks mee:</span> de aanplant staat op de balans met de kroon die de bomen nú hebben. Een boom van vijf jaar oud bedekt gemiddeld nog maar een paar m²; de baten van aanplant groeien pas in de decennia daarna naar het niveau van een volwassen boom (gemiddeld {BOMEN_REGISTER.gemKroonM2.toString().replace(".", ",")} m² in het register).</p>
                    <p className="text-xs text-slate-500">
                      Bronnen:{" "}
                      <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
                      {" "}·{" "}
                      <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
                      {" "}·{" "}
                      <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
                      {" "}·{" "}
                      <a href="https://www.itreetools.org/documents/511/The_Benefits_of_Trees_Results_of_i-Tree_Eco_in_the_Netherlands.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">De baten van bomen: i-Tree Eco in Nederland</a>
                      . Kengetallen geraadpleegd 15 november 2026.
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* NHV-DOELEN */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconGavel className="h-4 w-4 text-emerald-700" /> NHV-doelstellingen voor de stad (artikel 8, Verordening (EU) 2024/1991)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Nulmeting</div>
              <p className="text-sm font-semibold text-slate-800">18 augustus 2024</p>
              <p className="text-xs text-slate-600">Inwerkingtreding van de Natuurherstelverordening: de boomkroonbedekking in stedelijk gebied is vanaf deze datum het uitgangspunt.</p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconChart className="h-3.5 w-3.5" /> Nu (april 2025)</div>
              <p className="text-sm font-semibold text-slate-800">{nf.format(KROON_OPP_HA)} ha boomkroon</p>
              <p className="text-xs text-slate-600">{KROON_PCT_GEMEENTE}% van het gemeentegebied · {KROON_PCT_STED}% in het hele stedelijke gebied (excl. haven- en industriegebied).</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconCheck className="h-3.5 w-3.5" /> Tot 2030</div>
              <p className="text-sm font-semibold text-emerald-900">Geen nettoverlies van boomkroonbedekking</p>
              <p className="text-xs text-emerald-800">De boomkroonbedekking en stedelijke groene ruimte mogen niet dalen onder het niveau van de nulmeting.</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Vanaf 1 januari 2031</div>
              <p className="text-sm font-semibold text-emerald-900">Toenemende trend</p>
              <p className="text-xs text-emerald-800">Elke zes jaar aantoonbaar meer boomkroonbedekking, tot het bevredigende niveau is bereikt.</p>
            </li>
          </ol>
          <p className="mt-3 text-xs text-slate-500">
            Deze doelen gelden binnen de officiële stedelijke ecosysteemgebieden van de NHV ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Natuurherstelverordening — Cobra Groeninzicht</a>
            {" "}·{" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Meting boomkroonbedekking — Klimaateffectatlas</a>
          </p>
        </CardContent>
      </Card>

      {/* Wijkkaart boomkroonoppervlakte */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconMapPin className="h-5 w-5 text-emerald-700" /> Netto boomkroonoppervlakte per wijk</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <svg viewBox={WIJK_VIEWBOX} className="h-auto w-full" role="img" aria-label="Boomkroonbedekking per Rotterdamse wijk">
              {WIJK_PADEN.map((p) => {
                const info = WIJK_INFO[p.key];
                const actief = selWijk === p.key;
                return (
                  <path
                    key={p.key}
                    d={p.d}
                    fill={kroonKleur(info.pct)}
                    fillRule="evenodd"
                    stroke={actief ? "#0f172a" : hoverWijk === p.key ? "#0f766e" : "#ffffff"}
                    strokeWidth={actief ? 1.4 : 0.7}
                    tabIndex={0}
                    role="button"
                    aria-label={`${info.naam}: ${String(info.pct).replace(".", ",")} procent boomkroonbedekking, ${info.ha} hectare${info.mutatie ? `, mutatie 2025: ${info.mutatie}` : ""}`}
                    className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                    onPointerEnter={(e) => { setHoverWijk(p.key); setWijkTip({ x: e.clientX, y: e.clientY }); }}
                    onPointerMove={(e) => setWijkTip({ x: e.clientX, y: e.clientY })}
                    onPointerLeave={() => setHoverWijk(null)}
                    onClick={() => setSelWijk(selWijk === p.key ? null : p.key)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(selWijk === p.key ? null : p.key); } }}
                  />
                );
              })}
              {WIJK_LABELS.map((l) => {
                const info = WIJK_INFO[l.key];
                const licht = info.pct >= 30;
                return (
                  <g key={l.key} className="pointer-events-none select-none">
                    {(l.groot || l.fs >= 7) && (
                      <text x={l.x} y={l.y - 4} fontSize="4.4" fill={licht ? "#e2e8f0" : "#0f172a"} textAnchor="middle" opacity="0.85">{l.naam}</text>
                    )}
                    <text x={l.x} y={(l.groot || l.fs >= 7) ? l.y + 4 : l.y + 2} fontSize={l.fs} fontWeight="bold" fill={licht ? "#ffffff" : "#0f172a"} textAnchor="middle">{l.pct}%</text>
                  </g>
                );
              })}
            </svg>
            {hoverWijk && wijkTip && (
              <KaartTip x={wijkTip.x} y={wijkTip.y}>
                <WijkTipInhoud wijkKey={hoverWijk} />
              </KaartTip>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#14532d" }} /> ≥ 30% — voldoet aan 30%-norm</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#22c55e" }} /> 20–30%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#fbbf24" }} /> 10–20%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#f97316" }} /> &lt; 10% — vergroeningsopgave</span>
          </div>
          {selWijk && (() => {
            const info = WIJK_INFO[selWijk];
            const positief = info.mutatie?.startsWith("+");
            const negatief = info.mutatie?.startsWith("-");
            return (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: kroonKleur(info.pct) }} />
                  <span className="font-bold text-slate-900">{info.naam}</span>
                  {positief ? (
                    <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> Toegenomen (bomenbestand 2025)</Badge>
                  ) : negatief ? (
                    <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> Afgenomen (bomenbestand 2025)</Badge>
                  ) : (
                    <Badge variant="outline" className="text-slate-600">Mutatie 2025: onbekend</Badge>
                  )}
                  <span className="ml-auto text-sm font-semibold text-slate-700">{info.opp} · {info.ha} ha boomkroon · {String(info.pct).replace(".", ",")}% bedekking</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-800">{kroonStatusTekst(info.pct, selWijk)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {info.mutatie
                    ? `Bomenbestand-mutatie 2025: ${info.mutatie}. Bron: bomenbalans gemeente Rotterdam. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting.`
                    : "Voor dit gebied is uit de bomenbalans 2025 geen aparte mutatie bekend; het bomenbestand bleef hier nagenoeg gelijk. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting."}
                  {" "}De NHV verplicht vanaf 2031 een toenemende trend in de boomkroonbedekking.
                </p>
              </div>
            );
          })()}
          <p className="mt-3 text-xs text-slate-500">
            Boomkroonbedekking per wijk: meting april 2025 ({" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Klimaateffectatlas — Bomen per buurt</a>
            ), wijkvormen op basis van CBS-wijken. Klik op een wijk (of Tab + Enter) voor de netto-uitkomst. NHV (EU) 2024/1991, art. 8: geen nettoverlies tot 2030, elke 6 jaar aantoonbaar toenemende trend vanaf 2031.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconChart className="h-4 w-4 text-emerald-700" /> Overzicht per wijk en stadsdeel
            <button
              type="button"
              className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkTabelOpen((o) => !o)}
              aria-expanded={wijkTabelOpen}
              aria-controls="wijk-tabel"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkTabelOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkTabelOpen ? "Inklappen" : "Uitklappen"}
            </button>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkRestOpen((o) => !o)}
              aria-expanded={wijkRestOpen}
              aria-controls="wijk-rest"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkRestOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkRestOpen ? "Stadsdelen verbergen" : "Stadsdelen en totaal"}
            </button>
          </CardTitle>
        </CardHeader>
        {wijkTabelOpen && (
        <CardContent className="space-y-3" id="wijk-tabel">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2 font-semibold">Wijk / stadsdeel</th>
                  <th className="px-3 py-2 text-right font-semibold">ha boomkroon</th>
                  <th className="px-3 py-2 text-right font-semibold">% bedekking</th>
                  <th className="px-3 py-2 font-semibold">Trend bomenbestand 2025</th>
                  <th className="px-3 py-2 font-semibold">T.o.v. 30%-norm</th>
                </tr>
              </thead>
              <tbody>
                {(wijkRestOpen
                  ? WIJK_TABEL
                  : WIJK_TABEL.filter((r) => r.soort === "wijk").sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
                ).map((r) => {
                  const status = kroonStatusKort(r.pct);
                  if (r.soort === "deel") {
                    return (
                      <tr key={`deel-${r.naam}`} className="border-b border-slate-200 bg-emerald-50/60">
                        <td className="px-3 py-2 font-bold text-slate-900">
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: STADSDEEL_KLEUR[r.naam] }} />
                          {r.naam}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{r.ha} ha</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2 text-xs text-slate-500">som van wijken</td>
                        <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  if (r.soort === "totaal") {
                    return (
                      <tr key="totaal" className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                        <td className="px-3 py-2.5 text-slate-900">{r.naam}</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{r.ha} ha</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-500">alle wijken samen</td>
                        <td className="px-3 py-2.5"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  const geselecteerd = selWijk === r.key;
                  return (
                    <tr
                      key={r.key}
                      tabIndex={0}
                      role="button"
                      aria-label={`${r.naam}: ${r.ha} hectare boomkroon, ${String(r.pct).replace(".", ",")}% bedekking. Enter om deze wijk op de kaart te selecteren.`}
                      onClick={() => setSelWijk(geselecteerd ? null : (r.key ?? null))}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(geselecteerd ? null : (r.key ?? null)); } }}
                      className={`cursor-pointer border-b border-slate-100 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${geselecteerd ? "bg-emerald-50" : ""}`}
                    >
                      <td className="px-3 py-2 pl-6 text-slate-700">{r.naam}</td>
                      <td className="px-3 py-2 text-right text-slate-700">{r.ha} ha</td>
                      <td className="px-3 py-2 text-right text-slate-700">{String(r.pct).replace(".", ",")}%</td>
                      <td className="px-3 py-2">
                        {r.mutatie ? (
                          r.mutatie.startsWith("+") ? (
                            <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> {r.mutatie} bomen</Badge>
                          ) : (
                            <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> {r.mutatie.replace("-", "−")} bomen</Badge>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">geen aparte mutatie bekend</span>
                        )}
                      </td>
                      <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Klik op een wijk (of Tab + Enter) om deze ook op de kaart hierboven te selecteren.
          </p>
          {wijkRestOpen && (
            <p className="text-xs text-slate-500" id="wijk-rest">
              Stadsdelen volgens de CBS/OIS-indeling van Rotterdam (Centrum, West, Noord, Oost, Zuid); het haven- en bedrijventerrein staat apart en telt zwaar mee in het totaal ({WIJK_INFO["HAV"].ha} ha op 153,3 km²). Boomkroon: meting april 2025 (Klimaateffectatlas). Trend = mutatie bomenbestand uit de bomenbalans 2025.
            </p>
          )}
        </CardContent>
        )}
      </Card>

      {/* Trendgrafiek */}
      <Card>
        <CardHeader>
          <CardTitle>Bomenbestand: geplant, gekapt en bomen in beheer (2021–2025)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={BOMEN_TREND}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="jaar" />
              <YAxis yAxisId="links" tickFormatter={(v: number) => `${v / 1000}k`} />
              <YAxis yAxisId="rechts" orientation="right" domain={[160000, 172000]} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value: number, name: string) => [nf.format(value), name === "stand" ? "Bomen in beheer" : name === "geplant" ? "Geplant" : "Gekapt"]}
              />
              <Legend formatter={(v: string) => (v === "stand" ? "Bomen in beheer (rechts)" : v === "geplant" ? "Geplant" : "Gekapt")} />
              <Bar yAxisId="links" dataKey="geplant" fill={THEME.voor} radius={[4, 4, 0, 0]} />
              <Bar yAxisId="links" dataKey="gekapt" fill={THEME.tegen} radius={[4, 4, 0, 0]} />
              <Line yAxisId="rechts" type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={3} dot={{ r: 4 }} />
            </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">Balken (links): nieuw aangeplante bomen en gerooide bomen volgens het inboetprogramma (vervanging van dode en zieke bomen); 2025: kap = bomen in verleende kapvergunningen (nog niet per se allemaal uitgevoerd, inclusief particuliere bomen). Lijn (rechts): bomen in beheer volgens de jaarlijkse bomenbalans (Stadsbeheer), per 1 januari van het opvolgende jaar. Let op: geplant - gekapt is niet gelijk aan de jaarmutatie van de lijn (+536 in 2024, +1.155 in 2025), omdat bomen ook verdwijnen door ruimtelijke projecten, uitgifte en overdracht van gebied. Aanplant en kap over 2023, en aanplant over 2025, zijn niet afzonderlijk gepubliceerd. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (Stadsbeheer) en verleende kapvergunningen, geteld in officiële gemeentebladpublicaties (verzameld door Stichting Rotterdam Natuurlijk!).</p>
        </CardContent>
      </Card>

      {/* Eén interactieve kaart: live gemeentedata plus Bomenspotter-meldingen; gemeentekaart 760px hoog */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <IconMapPin className="h-4 w-4 text-emerald-700" /> Bomen en kapvergunningen op de kaart
            <span className={liveOk ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800" : "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500"}>
              {liveOk ? "Live opgehaald" : `Momentopname ${LIVE_SNAPSHOT.dag}`}
            </span>
            <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="ml-auto text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bomenspotter.nl ↗</a>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {typeTelling.geplant} meldingen: bomen erbij</Badge>
            <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {typeTelling.gekapt} meldingen: bomen weg</Badge>
            <Badge className="bg-amber-100 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> {typeTelling.ziek} melding: zieke of dode bomen</Badge>
            <Badge className="border border-emerald-300 bg-white text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {nf.format(liveBomen)} bomen in het gemeentelijk register</Badge>
            <Badge className="border border-red-500 bg-white text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {liveKapAantal} bomen met kapvergunning: {liveKapVerleend} verleend · {liveKapAangevraagd} aangevraagd</Badge>
            <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-slate-300" role="tablist" aria-label="Weergave">
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "kaart" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("kaart")}
                role="tab"
                aria-selected={view === "kaart"}
              >
                Kaart
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "lijst" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("lijst")}
                role="tab"
                aria-selected={view === "lijst"}
              >
                Lijst
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "gemeente" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("gemeente")}
                role="tab"
                aria-selected={view === "gemeente"}
              >
                Gemeentekaart
              </button>
            </div>
          </div>
          {view === "kaart" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter meldingen op type">
                {(["geplant", "gekapt", "ziek"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = MELDINGEN.filter((m) => m.type === t).length;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "geplant" ? "border-emerald-600 bg-emerald-100 text-emerald-800"
                        : aan && t === "gekapt" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                {liveOk && (["kapVerleend", "kapAangevraagd"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = t === "kapVerleend" ? liveKapVerleend : liveKapAangevraagd;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "kapVerleend" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                <span className="ml-auto text-xs text-slate-500">{kaartMeldingen.length} van {alleKaartMeldingen.length} op de kaart</span>
              </div>
              <MeldingenKaart meldingen={kaartMeldingen} geselecteerd={selMelding} onSelect={(id) => setSelMelding(selMelding === id ? null : id)} />
              {selMelding && (() => {
                const m = alleKaartMeldingen.find((x) => x.id === selMelding);
                if (!m) return null;
                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge className={
                        m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                        : m.type === "gekapt" ? "bg-red-100 text-red-800"
                        : m.type === "ziek" ? "bg-amber-100 text-amber-800"
                        : m.type === "kapVerleend" ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                      }>{MELDING_LABEL[m.type]}</Badge>
                      <span className="font-semibold text-slate-800">{m.locatie}</span>
                      <span className="ml-auto text-xs text-slate-500">{m.datum} · {m.status} · {m.id}</span>
                    </div>
                    {m.detail && <p className="text-sm text-slate-700">{m.detail}</p>}
                    <p className="text-xs text-slate-500">
                      Bron: {m.bron}
                      {m.link && (
                        <span>
                          {" · "}
                          <a href={m.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Document of kaart bekijken</a>
                        </span>
                      )}
                      {" "}· klik op een andere stip of nogmaals op dezelfde stip om te sluiten.
                    </p>
                  </div>
                );
              })()}
              <p className="text-xs text-slate-500">
                Donkerrode en oranje stippen zijn live kapvergunningen uit het officiële register van de gemeente, op hun exacte locatie; elke stip is precies één boom ({liveKapVerwijderen}× boom verwijderen, {liveKapSnoei}× zware snoei). De overige meldingen (verleende kapvergunningen uit officiële publicaties en bomenbalans-cijfers) staan indicatief op de wijk geschat: die 12 kapmeldingen omvatten samen ±656 bomen en de 3 meldingen "bomen erbij" samen 785 bomen. Zelf een boom melden (bomen erbij, bomen weg, ziek of dood) of boomgegevens opvragen kan op{" "}
                <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Bomenspotter</a>{" "}
                (login nodig) en{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">de officiële kapvergunningenkaart van de gemeente</a>{" "}
                staat onder het tabblad "Gemeentekaart". De{" "}
                <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">NHV-kaartviewer</a>{" "}
                is de officiële laag voor herstelzones.
              </p>
            </div>
          ) : view === "lijst" ? (
            <div className="space-y-3">
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {MELDINGEN.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                    <span className="w-20 text-xs font-semibold text-slate-500">{m.datum}</span>
                    <Badge className={
                      m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                      : m.type === "gekapt" ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800"
                    }>{MELDING_LABEL[m.type]}</Badge>
                    <span className="flex items-center gap-1.5 text-slate-800"><IconMapPin className="h-3.5 w-3.5 text-slate-400" /> {m.locatie}</span>
                    {m.detail && <span className="hidden text-xs text-slate-500 sm:inline">{m.detail}</span>}
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bron</a>
                    )}
                    <span className="ml-auto text-xs text-slate-500">{m.status} · {m.id}</span>
                  </li>
                ))}
              </ul>
              {live ? (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Kapvergunningen per aanvraag (live, {live.kap.length} bomen)</p>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {kapGroepen.map((g) => (
                      <li key={g.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                        <span className="w-20 text-xs font-semibold text-slate-500">{g.datum}</span>
                        <Badge className={g.status === "verleend" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{g.aantal} {g.aantal === 1 ? "boom" : "bomen"}</Badge>
                        <span className="min-w-0 flex-1 truncate text-slate-700">{g.soorten.join(" · ")}</span>
                        <span className="ml-auto text-xs text-slate-500">{g.status === "verleend" ? "vergunning verleend" : "aangevraagd"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-slate-500">De live verbinding met de gemeenteservers wordt automatisch gemaakt bij elke opening van dit dashboard. Lukt dat even niet, dan tonen de cijfers de momentopname van {LIVE_SNAPSHOT.dag}.</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <iframe
                src={LIVE_KAP_MINI}
                title="Officiële kaart van kapvergunningen van de gemeente Rotterdam"
                loading="lazy"
                className="w-full rounded-xl border border-slate-200 bg-slate-50"
                style={{ height: 760 }}
              />
              <p className="text-xs text-slate-500">
                Dit is de officiële kaart van de gemeente met alle openbare bomen met een kapvergunning, en de kaart vult nu de volledige breedte van dit dashboard (brongegevens: GISSB Rotterdam). De uitgebreide gemeenteversie met legenda en toelichting:{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">volledige gemeentekaart openen ↗</a>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DETAILS: NETTO BOOMKROONOPPERVLAKTE */}
      <Dialog open={kroonOpen} onOpenChange={setKroonOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-left text-xl">Netto boomkroonoppervlakte: details</DialogTitle>
            <p className="text-left text-sm text-slate-600">Meting april 2025 (Klimaateffectatlas — Bomen per buurt, alle 92 Rotterdamse buurten) · maatstaf: artikel 8 Natuurherstelverordening.</p>
          </DialogHeader>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} ha</div>
                <div className="text-xs text-slate-600">totale boomkroonoppervlakte</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_GEMEENTE}%</div>
                <div className="text-xs text-slate-600">van het gemeentegebied</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_M2_PER_INWONER} m²</div>
                <div className="text-xs text-slate-600">boomkroon per Rotterdammer</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_STED}%</div>
                <div className="text-xs text-slate-600">in het hele stedelijke gebied</div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroon naar terreintype</h4>
              <div className="space-y-2">
                {KROON_PER_TYPE.map((t) => (
                  <div key={t.label} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs text-slate-500 sm:w-56">{t.label}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${t.label}: ${t.deel}%`}>
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: `${t.deel}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{nf.format(t.ha)} ha · {t.deel}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroonbedekking per wijk (CBS-wijkindeling)</h4>
              <div className="space-y-1.5">
                {KROON_PER_WIJK.map((w) => (
                  <div key={w.wijk} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs font-medium text-slate-700 sm:w-44">{w.wijk}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${w.wijk}: ${w.pct}% boomkroonbedekking`}>
                      <div className={`h-full rounded-full ${w.pct < 10 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${(w.pct / 30.9) * 100}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{w.pct.toFixed(1).replace(".", ",")}% · {nf.format(w.ha)} ha</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Onder 10% boomkroonbedekking wijst de 3-30-300 Vuistregel (minimaal 30% in woonbuurten) op een vergroeningsopgave. Haven- en bedrijventerreinen: Botlek, Europoort/Maasvlakte, Waalhaven, Eemhaven, Vondelingenplaat e.a.</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconGavel className="h-3.5 w-3.5" /> NHV-artikel 8</div>
              <p className="text-sm text-emerald-900">Tot 2030: geen nettoverlies van boomkroonbedekking en stedelijke groene ruimte. Vanaf 1 januari 2031: elke zes jaar een toenemende trend. De eis geldt binnen de officiële stedelijke ecosysteemgebieden; de Rotterdamse havengebieden vallen daar grotendeels buiten.</p>
            </div>

            <p className="text-xs text-slate-500">
              Methode: sommatie van de boomkroonoppervlaktes van alle 92 Rotterdamse buurten uit de{" "}
              <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Klimaateffectatlas — Bomen per buurt (april 2025)</a>.{" "}
              Voor de officiële NHV-beoordeling gebruikt de EU de Copernicus-afbakening van stedelijke ecosysteemgebieden; die kan iets afwijken van deze gemeentebrede meting.{" "}
              <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Natuurherstelverordening — Cobra Groeninzicht</a>.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ==========================================================================
   TAB: JURIDISCHE UITSPRAKEN
   ========================================================================== */
const CATEGORIE_LABELS: { key: keyof Uitspraak; label: string }[] = [
  { key: "gebouwenToename", label: "Toename gebouwen" },
  { key: "behoudGroen", label: "Behoud van groen" },
  { key: "toevoegingGroen", label: "Toevoeging van groen" },
];
const UITKOMST_KORT: Record<Uitkomst, string> = {
  wel: "in het gelijk",
  deels: "deels in het gelijk",
  niet: "niet in het gelijk",
  nvt: "geen partij",
};

function UitkomstBadge({ uitkomst }: { uitkomst: Uitkomst }) {
  if (uitkomst === "wel") return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> in het gelijk</Badge>;
  if (uitkomst === "deels") return <Badge className="bg-amber-100 text-amber-800"><IconMinus className="mr-1 h-3 w-3" /> gedeeltelijk in het gelijk</Badge>;
  if (uitkomst === "niet") return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> niet in het gelijk</Badge>;
  return <Badge className="bg-slate-100 text-slate-600"><IconMinus className="mr-1 h-3 w-3" /> geen partij in de zaak</Badge>;
}

/* PARKHAVEN-TAB: apart scenario voor de kapvergunning Parkhaven 19, met
   per-boomwaarden geverifieerd via Bomenspotter (i-Tree ECO NL + EuroTrees). */
function ParkhavenTab() {
  const [uitlegOpen, setUitlegOpen] = useState(false);
  /* Groeicurve: empirisch kroonoppervlak per leeftijd uit het Rotterdamse
     bomenregister (BOOM_GROEI). Na het laatste ijkpunt (35 jaar, 57,3 m2)
     wordt de laatste groeisnelheid (1,64 m2 per jaar) onbegrensd doorgetrokken. */
  const groeiM2 = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const kapJaar = 2027;
  const wegHa = PARKHAVEN.bsKroonM2 / 10000;
  const basisHa = PARKHAVEN.registerHa - wegHa; // kroon van de 20 bomen die blijven staan
  /* Wettelijke herplantplicht (Opa 5.1.1): minimaal 236 bomen in drie
     grootteklassen met te bereiken kroondiameters. Per klas is het kroon-
     oppervlak bij de midden-kroondiameter aangehouden (rond: pi*d2/4):
     40 x 78,5 m2 + 99 x 28,3 m2 + 97 x 7,1 m2 = 6.626 m2 (0,66 ha). */
  const kroonM2 = (d: number) => (Math.PI * d * d) / 4;
  const klassen = PARKHAVEN.verplichtKlassen.map((k) => ({ ...k, capM2: kroonM2((k.dMin + k.dMax) / 2) }));
  /* Halfvolwassen aanplant (stamomtrek 30/35 cm): in de curve gelijk aan een
     boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m2
     kroon in plaats van als zaailing (1,3 m2). */
  const aanplantJaren = PARKHAVEN.verplichtAanplantJaren;
  const herplantM2 = klassen.reduce((a, k) => a + k.n * k.capM2, 0);
  const eindHa = basisHa + herplantM2 / 10000; // verwacht kroonoppervlak als alle klassen volgroeid zijn
  const compensatiePct = Math.round((herplantM2 / PARKHAVEN.bsKroonM2) * 100);
  const maxHa = basisHa + klassen.reduce((a, k) => a + k.n * kroonM2(k.dMax), 0) / 10000; // bij maximale kroondiameters
  const toekomst: { jaar: number; ha: number; oud: number }[] = [];
  const haRauw: number[] = [];
  for (let t = 2026; t <= 2075; t++) {
    const l = t - kapJaar;
    const nieuwM2 = l < 0 ? 0 : klassen.reduce((a, k) => a + k.n * Math.min(k.capM2, groeiM2(aanplantJaren + l)), 0);
    const ha = l < 0 ? PARKHAVEN.registerHa : basisHa + nieuwM2 / 10000;
    haRauw.push(ha);
    toekomst.push({ jaar: t, ha: Math.round(ha * 100) / 100, oud: Math.round(wegHa * 100) / 100 });
  }
  // per klas het jaar waarin die volgroeid is (groei haalt de klaskroon),
  // meegenomen dat de bomen halfvolwassen (30/35 cm) worden aangeplant
  const klasJaar = klassen.map((k) => {
    for (let t = kapJaar; t <= 2075; t++) if (groeiM2(aanplantJaren + t - kapJaar) >= k.capM2) return t;
    return null;
  });
  const feats: { icon: React.ReactNode; kop: string; waarde: string; noot: string; kleur: string }[] = [
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Bomen en kroon", waarde: `${PARKHAVEN.bsN} · 0,93 ha`, noot: "159 bomen met samen 9.301 m² gemeten kroonoppervlak (gemiddeld 58,5 m² per boom)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconArrowTrendDown className="h-4 w-4" />, kop: "CO2-vastlegging", waarde: "10,6 ton p/j", noot: "jaarlijkse CO2-vastlegging die wegvalt; per boom gemiddeld 66,8 kg per jaar", kleur: "border-red-200 bg-red-50" },
    { icon: <IconClock className="h-4 w-4" />, kop: "CO2 al vastgelegd", waarde: "112,8 ton", noot: "koolstof die in de bomen zit; komt bij verbranding of verwerking vrij", kleur: "border-red-200 bg-red-50" },
    { icon: <IconChart className="h-4 w-4" />, kop: "Waterafvang", waarde: "157.454 l p/j", noot: "regenwater dat de kronen en bladeren nu onderscheppen", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Verdampingskoeling (indicatief)", waarde: nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL)) + " kWh p/j", noot: "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter; i-Tree-interceptiemodel)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Schaduw (gemeten kroon)", waarde: "9.301 m²", noot: "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen; volgroeide herplant circa 6.626 m² (71%). Oppervlak tot 11-25°C koeler in de schaduw (US EPA)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Luchtzuivering", waarde: "64,9 kg p/j", noot: "afvang van luchtverontreinigende stoffen (fijnstof, ozon)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconGavel className="h-4 w-4" />, kop: "Boombaten p/j", waarde: "€ 155.013", noot: "jaarlijkse maatschappelijke baten (EuroTrees); geschatte actuele boomwaarde samen: € 980.519", kleur: "border-emerald-300 bg-white" },
  ];
  return (
    <div className="space-y-4">
      {/* WAT ER VERDWIJNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-800">
            <IconXmark className="h-5 w-5 text-red-600" /> Parkhaven 19: wat de 159 kapbomen waard zijn
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> geverifieerd met Bomenspotter (i-Tree ECO NL + EuroTrees)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
            De kapvergunning voor Parkhaven 19 (verleend 30 oktober 2025) staat het verwijderen van 159 bomen en 550 m² bosplantsoen toe. Voor 159 van de 179 Parkhavenbomen in het officiële register zijn de echte per-boomwaarden opgehaald uit Bomenspotter, de landelijke bomenmonitor die rekent met i-Tree ECO NL en EuroTrees. Dit zijn de totalen van die 159 bomen.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feats.map((f) => (
              <div key={f.kop} className={`rounded-xl border p-3 ${f.kleur}`}>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{f.icon} {f.kop}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-800">{f.waarde}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.noot}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* TOEKOMSTBEELD */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: de totale balans van kap en herplant
            <span className="font-medium text-slate-500">scenario: wettelijke herplantplicht, minimaal {PARKHAVEN.verplichtN} nieuwe bomen in 2027</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld kroonoppervlak Parkhaven: nu 1,0 hectare; bij de kap in 2027 daalt dit naar 0,07 hectare. Door de halfvolwassen aanplant (236 bomen, stamomtrek 30/35 cm) staat het kroonoppervlak in 2027 al op circa 0,27 hectare en volgroeid, samen met de 20 bomen die blijven staan, naar verwachting op circa 0,73 hectare: minder dan de 0,93 hectare die de kapbomen nu bedekken.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomst} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 1.2]} width={34} tickFormatter={(v: number) => v.toString().replace(".", ",")} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [value.toFixed(2).replace(".", ",") + " ha", name === "ha" ? "Kroonoppervlak Parkhaven (scenario)" : "Kroon van de 159 kapbomen nu"]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <Area type="monotone" dataKey="ha" stroke={THEME.primair} fill={THEME.voor} fillOpacity={0.35} strokeWidth={2.5} name="Kroonoppervlak Parkhaven (scenario)" />
                <Line type="monotone" dataKey="oud" stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Kroon van de 159 kapbomen nu" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-200 bg-red-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconXmark className="h-3.5 w-3.5" /> Direct bij de kap ({kapJaar})</p>
              <p className="mt-1 text-sm leading-relaxed text-red-700">-159 bomen en 0,93 hectare kroon (van 1,0 naar 0,07 hectare). Per jaar verdwijnt meteen: 10,6 ton CO2-vastlegging, 157.454 liter waterafvang, 64,9 kg luchtzuivering, € 155.013 aan boombaten en circa 107.069 kWh aan verdampingskoeling (indicatief). Daar komt bij: 112,8 ton CO2 die al in de bomen is vastgelegd, en € 980.519 aan boomwaarde.</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconClock className="h-3.5 w-3.5" /> Volgroeide herplant: minder kroon dan nu</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-900/80">De {PARKHAVEN.verplichtN} verplichte herplantbomen bedekken volgroeid, samen met de 20 bomen die blijven staan, naar verwachting circa {eindHa.toFixed(2).replace(".", ",")} hectare. De 159 kapbomen meten nu 0,93 hectare: de nieuwe aanplant compenseert daarvan naar verwachting {compensatiePct}%, de resterende {100 - compensatiePct}% komt niet terug. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon per boom): de kleine klas staat daardoor bij aanplant al op eindmaat, de middelgrote is rond {klasJaar[1]} volgroeid en de 40 grote bomen pas rond {klasJaar[0]}. Tot die tijd levert de Parkhaven elk jaar minder CO2-vastlegging, waterafvang en koeling dan nu.</p>
            </div>
            <div className="rounded-xl border border-emerald-300 bg-white p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> {PARKHAVEN.verplichtN} nieuwe bomen in drie klassen</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">De herplantplicht schrijft voor: {klassen.map((k) => `${k.n} ${k.naam} (kroon ${k.label})`).join(", ")}, geplant met stamomtrek 30/35 cm, plus minimaal 550 m² overige houtopstand (evenveel als het bosplantsoen dat mag verdwijnen). Bij de maximale kroondiameters (12, 8 en 4 m) kan de volgroeide herplant uitkomen op circa {maxHa.toFixed(2).replace(".", ",")} hectare; welke soorten het worden, bepaalt de uitkomst.</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de herplantplicht (minimaal 236 bomen en 550 m² overige houtopstand, in het eerstvolgende plantseizoen na realisatie, met inboetplicht als de aanplant niet aanslaat) staat in de voorschriften van de omgevingsplanactiviteit (Opa, onderdeel 5.1.1). Dit scenario rekent met herplant op de Parkhaven zelf en met de midden-kroondiameter per grootteklasse; welke soorten het uiteindelijk worden en waar precies, is nog niet openbaar. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm): in de groeicurve is dat gelijkgesteld aan een boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m² kroon in plaats van als zaailing. In het bomenregister staat nu één zuileik (2022). De groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister: 5 jaar: 3,4 m²; 10 jaar: 6,3 m²; 20 jaar: 22 m²; 30 jaar: 49 m²; 35 jaar: 57 m²; daarna doorgetrokken met 1,64 m² per jaar.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de cijfers tot stand kwamen:</span> de 159 kapbomen uit de vergunning hebben geen openbare bomenlijst, maar 159 van de 179 Parkhavenbomen in het officiële bomenregister zijn 1-op-1 (binnen 3 meter) gekoppeld aan bomen in Bomenspotter, de landelijke bomenmonitor van Cobra Groeninzicht. Voor elke boom staat daar het gemeten kroonoppervlak, kroonvolume, CO2-vastlegging, waterafvang, luchtzuivering en de EuroTrees-waardes. Het schaduwoppervlak bij middagzon is gelijk aan dat gemeten kroonoppervlak (samen 9.301 m²); de temperatuurbanden komen uit onderzoek (US EPA: oppervlakken tot 11-25°C koeler in de schaduw en 1-5°C lagere zomerse piektemperatuur; TU Delft i-Tree 2.0-NL: tot 2,6°C luchtverkoeling). De totalen hierboven zijn de som van die 159 per-boomwaarden (geraadpleegd 15 november 2026). De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. De verdampingskoeling is indicatief afgeleid van de waterafvang: elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte (i-Tree-interceptiemodel).</p>
          <p><span className="font-semibold">Hoe de herplantberekening tot stand kwam:</span> de voorschriften (Opa 5.1.1) schrijven minimaal 236 bomen voor met te bereiken kroondiameters van 8-12 m (40 bomen), 4-8 m (99 bomen) en tot 4 m (97 bomen), plus 550 m² overige houtopstand. Per grootteklasse is het kroonoppervlak van één volgroeide boom berekend als cirkel bij de midden-diameter (pi x d² / 4): 78,5 m², 28,3 m² en 7,1 m²; samen 6.626 m² (0,66 hectare). De jaarlijkse baten op de herplantzijde volgen uit dezelfde per-boomwaarden als de kapkant: per kroonklasse uit het 853-bomen gebiedsmonster bij Bomenspotter (kroon 60-90 m²: 1,25 kg CO2, 24,1 liter water, 9,97 g luchtzuivering en € 21,71 per m² kroon per jaar; kroon 20-40 m²: 1,49 kg, 20,9 liter, 8,60 g en € 16,08; kroon 0-20 m²: 1,46 kg, 8,9 liter, 3,74 g en € 8,19). De som is 9,1 ton CO2, 140.317 liter water, 58 kg luchtzuivering en € 118.830 per jaar; indicatief komt daar circa 95.416 kWh verdampingskoeling bij (0,68 kWh per liter waterafvang).</p>
          <p><span className="font-semibold">Hoe het toekomstbeeld is berekend:</span> de groei van de nieuwe bomen volgt de empirische curve uit het Rotterdamse bomenregister (gemiddeld kroonoppervlak per aanlegjaar-cohort: 1,3 m² bij aanplant tot 57,3 m² op 35-jarige leeftijd, daarna 1,64 m² per jaar). Omdat de verplichte bomen halfvolwassen worden aangeplant (stamomtrek 30/35 cm, kroon circa 3,5 m breed, circa 9 m²) beginnen ze niet als zaailing maar ter hoogte van een boom van circa 12 jaar in die curve: een voorsprong van 12 groeijaren. Elke klas groeit langs de curve tot de klaskroon is bereikt en houdt die daarna aan. De kleine klas (tot 4 m) staat daardoor al bij aanplant op eindmaat, de middelgrote rond 2038 en de 40 grote bomen rond 2063. Volgroeid bedekken de 236 bomen samen 0,66 hectare; met de 20 bomen die blijven staan komt de Parkhaven uit op 0,73 hectare, 71% van de 0,93 hectare die de kapbomen nu meten. Bij de maximale kroondiameters uit de voorschriften (12, 8 en 4 m) zou dat 1,14 hectare kunnen zijn; welke soorten het worden, bepaalt de uitkomst.</p>
          <p><span className="font-semibold">Kwalificatie:</span> de koppeling van 159 bomen is gebaseerd op locatie (binnen 3 meter), niet op een officiële kaplijst; de vergunning bevat geen openbare bomenlijst. Omdat het aantal precies overeenkomt met de vergunning en de Parkhaven slechts 179 registerbomen telt, zijn dit de best beschikbare cijfers. De verplichte herplant (klassen hierboven) moet plaatsvinden in het eerstvolgende plantseizoen na realisatie en bij niet aanslaan geldt een inboetplicht. De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken.</p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven 19 (gemeenteblad)</a>
            {" "}·{" "}
            <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
            {" "}·{" "}
            <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
            {" "}·{" "}
            <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
            {" "}·{" "}
            <span className="font-medium">voorschriften omgevingsplanactiviteit Parkhaven (Opa 5.1.1: herplantplicht, document verstrekt door de opdrachtgever)</span>
            . Geraadpleegd 15 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}


/* Monumentale bomen Parkkade (memo Stichting Rotterdam Natuurlijk!, 9-11-2026):
   op 2-11-2026 zijn aan de Parkkade (zijde Euromast) minstens 18 bomen gekapt.
   Boom A en Boom B hadden stamdiameters rond of boven de gemeentelijke grens
   voor monumentale bomen van 115 cm. De baten hieronder zijn door de stichting
   herberekend met Bomenspotter (i-Tree ECO NL + EuroTrees) op basis van de
   nagemeten actuele stamdiameters: 141 cm (op 115 cm boven maaiveld) en
   circa 125 cm (op circa 130 cm boven maaiveld) voor Boom A, circa 115 cm
   voor Boom B. */


function BoomPictogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2 19 11h-3.2l4.7 7H14v4h-4v-4H3.5l4.7-7H5z" />
    </svg>
  );
}

function CompensatieTab() {
  const [boomId, setBoomId] = useState("A");
  const [uitlegOpen, setUitlegOpen] = useState(false);
  const boom = MONUMENTAAL.bomen.find((b) => b.id === boomId) ?? MONUMENTAAL.bomen[0];
  /* Rekeneenheid: de gemiddelde volgroeide herplantboom uit de verplichte
     herplant bij de kapvergunning Parkhaven (Opa 5.1.1): 236 bomen in drie
     grootteklassen, baten berekend met de gemeten kengetallen per kroonklasse
     (Bomenspotter, i-Tree ECO NL + EuroTrees). */
  const hb = {
    co2: PARKHAVEN.verplichtCo2JrKg / PARKHAVEN.verplichtN,
    water: PARKHAVEN.verplichtWaterJrL / PARKHAVEN.verplichtN,
    lucht: (PARKHAVEN.verplichtLuchtJrKg * 1000) / PARKHAVEN.verplichtN,
    eur: PARKHAVEN.verplichtEurJr / PARKHAVEN.verplichtN,
  };
  const nCo2 = Math.ceil(boom.co2JrKg / hb.co2);
  const nWater = Math.ceil(boom.waterJrL / hb.water);
  const nLucht = Math.ceil(boom.luchtJrG / hb.lucht);
  const nEur = Math.ceil(boom.eurJr / hb.eur);
  /* Verdampingskoeling (indicatief): de waterafvang uit het i-Tree-
     interceptiemodel is grotendeels verdampte neerslag; elke verdampte
     liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte aan de omgeving. */
  const KOEL_KWH_PER_L = 0.68;
  const koeling = boom.waterJrL * KOEL_KWH_PER_L;
  /* Schaduw (indicatief): kroonoppervlak bij middagzon, afgeleid uit de
     waterafvang (24,1 liter per m2 voor volwassen kronen, Bomenspotter-
     kengetal; de luchtzuivering van 9,97 g per m2 komt op hetzelfde
     oppervlak uit, dus de afleiding is zelfconsistent). */
  const schaduwM2 = boom.waterJrL / 24.1;
  const eur2 = (v: number) => {
    const d = v.toFixed(2).split(".");
    return "€ " + nf.format(Number(d[0])) + "," + d[1];
  };
  const indicatoren = [
    { titel: "CO2-vastlegging", somTekst: `${nf.format(boom.co2JrKg)} kg CO2 per jaar`, perBoomTekst: "38,6 kg per nieuwe boom", n: nCo2 },
    { titel: "Waterafvang", somTekst: `${nf.format(boom.waterJrL)} liter per jaar`, perBoomTekst: "595 liter per nieuwe boom", n: nWater },
    { titel: "Afvang luchtverontreiniging", somTekst: `${nf.format(boom.luchtJrG)} gram per jaar`, perBoomTekst: "246 gram per nieuwe boom", n: nLucht },
    { titel: "Jaarlijkse boombaten", somTekst: `${eur2(boom.eurJr)} per jaar`, perBoomTekst: "€ 503,52 per nieuwe boom", n: nEur },
    { titel: "Verdampingskoeling (indicatief)", somTekst: `circa ${nf.format(Math.round(koeling))} kWh per jaar`, perBoomTekst: "circa 405 kWh per nieuwe boom", n: nWater },
  ];
  /* Toekomstbeeld-grafiek: dezelfde groeicurve als het tabblad Parkhaven
     (gemiddeld kroonoppervlak per leeftijdscohort uit het Rotterdamse
     bomenregister), aangeplant in 2027 met een voorsprong van 12 groeijaren.
     De compenserende bomen zijn naar rato verdeeld over de drie
     grootteklassen van de verplichte herplant (40 groot, 99 middelgroot,
     97 klein). Per kroonklasse gelden de gemeten kengetallen uit het
     853-bomen gebiedsmonster van Bomenspotter (i-Tree ECO NL + EuroTrees);
     bij doorgroei geldt de klasse waarin de kroon op dat moment valt
     (incl. de volwassen klasse 40-60 m²). */
  const groeiM2C = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const COMP_KENGETALLEN = [
    { maxM2: 20, co2: 1.46, water: 8.9, lucht: 3.74, eur: 8.19 },
    { maxM2: 40, co2: 1.49, water: 20.9, lucht: 8.6, eur: 16.08 },
    { maxM2: 60, co2: 1.32, water: 21.2, lucht: 8.7, eur: 15.97 },
    { maxM2: Infinity, co2: 1.25, water: 24.1, lucht: 9.97, eur: 21.71 },
  ];
  const aanplantJaar = 2027;
  const mixBaten = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur") => {
    if (t < aanplantJaar) return 0;
    const l = t - aanplantJaar;
    return PARKHAVEN.verplichtKlassen.reduce((som, k) => {
      const cap = (Math.PI * ((k.dMin + k.dMax) / 2) ** 2) / 4;
      const kroon = Math.min(cap, groeiM2C(12 + l));
      const kg = COMP_KENGETALLEN.find((x) => kroon <= x.maxM2) ?? COMP_KENGETALLEN[COMP_KENGETALLEN.length - 1];
      return som + ((nB * k.n) / PARKHAVEN.verplichtN) * kroon * kg[key];
    }, 0);
  };
  const pctVoor = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => (100 * mixBaten(nB, t, key)) / doel;
  const toekomstPct: { jaar: number; co2: number; water: number; lucht: number; eur: number }[] = [];
  for (let t = 2026; t <= 2075; t++) {
    toekomstPct.push({
      jaar: t,
      co2: Math.round(pctVoor(nCo2, t, "co2", boom.co2JrKg) * 10) / 10,
      water: Math.round(pctVoor(nWater, t, "water", boom.waterJrL) * 10) / 10,
      lucht: Math.round(pctVoor(nLucht, t, "lucht", boom.luchtJrG) * 10) / 10,
      eur: Math.round(pctVoor(nEur, t, "eur", boom.eurJr) * 10) / 10,
    });
  }
  const compleetJaar = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    for (let t = 2026; t <= 2075; t++) if (pctVoor(nB, t, key, doel) >= 100) return t;
    return null;
  };
  const compleet = {
    co2: compleetJaar(nCo2, "co2", boom.co2JrKg),
    water: compleetJaar(nWater, "water", boom.waterJrL),
    lucht: compleetJaar(nLucht, "lucht", boom.luchtJrG),
    eur: compleetJaar(nEur, "eur", boom.eurJr),
  };
  const compleetJaren = [compleet.co2, compleet.water, compleet.lucht, compleet.eur].filter((x): x is number => x !== null);
  /* Gevoeligheid van de compleet-jaren: mixBaten is lineair in de
     kengetallen, dus kengetallen x1,02 komt overeen met een 2% lager
     doel (eerder compleet) en x0,98 met een 2% hoger doel (later). */
  const band = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    const van = compleetJaar(nB, key, doel / 1.02);
    const tot = compleetJaar(nB, key, doel / 0.98);
    return `${van ?? "na 2075"} tot ${tot ?? "na 2075"}`;
  };
  /* Terugbouw van de vastgelegde CO2-voorraad, parallel aan de groei
     van de bomen die de jaarlijkse CO2-vastlegging compenseren. */
  const voorraadJaar = (() => {
    let cum = 0;
    for (let t = aanplantJaar; t <= 2075; t++) {
      cum += mixBaten(nCo2, t, "co2");
      if (cum >= boom.vastgelegdeCo2Kg) return t;
    }
    return null;
  })();
  const voorraadTekst = voorraadJaar
    ? `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op: volgens het groeiscenario is die voorraad rond ${voorraadJaar} volledig teruggebouwd, in dezelfde periode waarin ook de jaarlijkse baten terugkomen.`
    : `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op; binnen dit scenario is die voorraad nog niet volledig teruggebouwd.`;
  const compleetCards = [
    { kop: "CO2-vastlegging", n: nCo2, jaar: compleet.co2, gevoeligheid: band(nCo2, "co2", boom.co2JrKg), kleur: "border-emerald-300 bg-white", txt: "text-emerald-800" },
    { kop: "Waterafvang", n: nWater, jaar: compleet.water, gevoeligheid: band(nWater, "water", boom.waterJrL), kleur: "border-sky-200 bg-sky-50", txt: "text-sky-800" },
    { kop: "Luchtzuivering", n: nLucht, jaar: compleet.lucht, gevoeligheid: band(nLucht, "lucht", boom.luchtJrG), kleur: "border-amber-200 bg-amber-50", txt: "text-amber-800" },
    { kop: "Jaarlijkse boombaten", n: nEur, jaar: compleet.eur, gevoeligheid: band(nEur, "eur", boom.eurJr), kleur: "border-slate-300 bg-slate-50", txt: "text-slate-800" },
  ];
  const stappen = [
    { jaar: "2 nov 2026", titel: "Kap", tekst: `${boom.naam} is gekapt en verliest meteen al zijn jaarlijkse baten: ${nf.format(boom.co2JrKg)} kg CO2-vastlegging, ${nf.format(boom.waterJrL)} liter waterafvang, ${nf.format(boom.luchtJrG)} gram luchtzuivering en ${eur2(boom.eurJr)} aan boombaten.` },
    { jaar: "Aanplant", titel: "Halfvolwassen start", tekst: "Nieuwe bomen (stamomtrek 30/35 cm) starten met circa 9 m² kroon: een voorsprong van 12 groeijaren, maar nog lang niet op eindmaat." },
    { jaar: "rond 2038", titel: "Middelgrote klas volgroeid", tekst: "Herplantbomen met een kroondiameter van 4 tot 8 m staan op eindmaat en leveren hun volgroeide baten." },
    { jaar: `rond ${voorraadJaar ?? 2075}`, titel: "CO2-voorraad teruggebouwd", tekst: voorraadTekst },
    { jaar: "rond 2063", titel: "Grote klas volgroeid", tekst: "Pas als ook de bomen van 8 tot 12 m kroon volgroeid zijn, tellen de compenserende bomen volledig mee." },
  ];
  return (
    <div className="space-y-4">
      {/* INTRO */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Memo Stichting Rotterdam Natuurlijk! · {MONUMENTAAL.memoDatum}</div>
            <h2 className="mt-1 text-xl font-extrabold text-emerald-900">1 monumentale boom = {nEur} nieuwe bomen</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">Op {MONUMENTAAL.kapDatum} zijn aan de {MONUMENTAAL.locatie} minstens {MONUMENTAAL.gekaptN} bomen gekapt. Twee daarvan, Boom A en Boom B, hadden stamdiameters rond of boven de gemeentelijke grens voor monumentale bomen van {MONUMENTAAL.criteriumCm} cm. Dit tabblad laat met Boom A als voorbeeldboom zien hoeveel nieuwe, volgroeide bomen er nodig zijn om één van deze bomen te compenseren, per indicator en inclusief de tijd die dat kost.</p>
          </div>
          <div className="flex shrink-0 gap-2" role="group" aria-label="Kies een boom">
            {MONUMENTAAL.bomen.map((b) => (
              <button
                key={b.id}
                onClick={() => setBoomId(b.id)}
                aria-pressed={boomId === b.id}
                className={"rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 " + (boomId === b.id ? "bg-emerald-700 text-white shadow-md" : "border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100")}
              >
                {b.naam}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* BOOMPROFIEL */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{boom.naam}</h3>
            <p className="mt-0.5 text-sm text-slate-600">{boom.metingen}.</p>
          </div>
          <span className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold " + (boom.monumentaal === "wel" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
            {boom.monumentaal === "wel" ? <IconCheck className="h-3.5 w-3.5" /> : <IconMinus className="h-3.5 w-3.5" />}
            {boom.monumentaal === "wel" ? "Voldoet aan criterium > 115 cm" : "Grensgeval: circa 115 cm"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Vastgelegde CO2 (voorraad)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.vastgelegdeCo2Kg)} kg</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">CO2-vastlegging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.co2JrKg)} kg/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Waterafvang</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.waterJrL)} l/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Verdampingskoeling (indicatief)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(koeling))} kWh/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Afvang luchtverontreiniging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.luchtJrG)} g/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Jaarlijkse boombaten</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{eur2(boom.eurJr)}/jr</div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Baten herberekend met{" "}
          <a href={boom.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter ({boom.naam})</a>
          {" "}op basis van de nagemeten actuele stamdiameters (i-Tree ECO NL + EuroTrees; overgenomen uit het memo van {MONUMENTAAL.memoDatum}).
        </p>
      </Card>

      {/* SCHADUW & TEMPERATUUR (INDICATIEF) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw en temperatuur (indicatief)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(schaduwM2))} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">schaduw bij middagzon: het kroonoppervlak van {boom.naam}, afgeleid uit de waterafvang (24,1 liter per m² voor volwassen kronen; de luchtzuivering komt op hetzelfde oppervlak uit)</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">zomerse piektemperatuur 1-5°C lager (US EPA)</span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">tot 2,6°C luchtverkoeling (TU Delft, i-Tree 2.0-NL)</span>
          </div>
        </div>
      </Card>

      {/* SCHADUW (GEMETEN KROON) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw (gemeten kroon)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(PARKHAVEN.bsKroonM2)} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">gemeten kroonoppervlak van alle {PARKHAVEN.bsN} kapbomen bij de Parkhaven/Parkkade (gemiddeld 58,5 m² per boom; Bomenspotter, i-Tree ECO NL): hun schaduw bij middagzon</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">volgroeide herplant circa {nf.format(PARKHAVEN.verplichtKroonM2)} m² (71%)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
          </div>
        </div>
      </Card>

      {/* COMPENSATIE-REKENING */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-800">Hoeveel nieuwe bomen compenseren {boom.naam}?</h3>
          <span className="text-xs text-slate-500">volgroeide herplantbomen, per indicator naar boven afgerond</span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {indicatoren.map((ind) => (
            <div key={ind.titel} className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">{ind.titel}</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tabular-nums text-emerald-700">{ind.n}</span>
                <span className="text-sm font-semibold text-slate-600">nieuwe bomen</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{ind.somTekst} ÷ {ind.perBoomTekst}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(ind.n, 25) }).map((_, i) => (
                  <BoomPictogram key={i} className="h-5 w-5 text-emerald-600" />
                ))}
                {ind.n > 25 ? <span className="text-xs font-bold text-emerald-700">+{ind.n - 25}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold">Samengeteld:</span>{" "}Boom A vraagt 10 (CO2-vastlegging) tot 21 (jaarlijkse boombaten) nieuwe bomen, Boom B 7 tot 9. Voor beide bomen samen is dat per indicator 17 tot 30 volgroeide herplantbomen. Pas als die bomen volgroeid zijn, leveren ze samen wat Boom A en Boom B nu elk jaar al leverden. De verdampingskoeling (indicatief) beweegt evenredig mee met de waterafvang en vraagt daarom dezelfde bomen en dezelfde tijd.
        </p>
      </Card>

      {/* TOEKOMSTBEELD-GRAFIEK */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: wanneer is de compensatie compleet?
            <span className="font-medium text-slate-500">scenario: nieuwe bomen halfvolwassen aangeplant in {aanplantJaar}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld compensatie ${boom.naam}: direct na de kap leveren de nieuwe bomen nog bijna niets. Rond 2038 is de middelgrote klas volgroeid en staat de compensatie ruwweg tussen de 60 en 80 procent. Pas rond ${compleetJaren.length ? Math.max(...compleetJaren) : 2075} halen de compenserende bomen samen het niveau van ${boom.naam}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomstPct} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 120]} width={38} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [`${Math.round(value)}% van het oude niveau`, name]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <ReferenceLine y={100} stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" label={{ value: `niveau van ${boom.naam}`, position: "insideTopRight", fontSize: 10, fill: THEME.tegen }} />
                <Line type="monotone" dataKey="co2" stroke="#15803d" strokeWidth={2.5} dot={false} name={`CO2-vastlegging (${nCo2} bomen)`} />
                <Line type="monotone" dataKey="water" stroke="#0369a1" strokeWidth={2.5} dot={false} name={`Waterafvang (${nWater} bomen)`} />
                <Line type="monotone" dataKey="lucht" stroke="#b45309" strokeWidth={2.5} dot={false} name={`Luchtzuivering (${nLucht} bomen)`} />
                <Line type="monotone" dataKey="eur" stroke="#334155" strokeWidth={2.5} dot={false} name={`Jaarlijkse boombaten (${nEur} bomen)`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {compleetCards.map((c) => (
              <div key={c.kop} className={`rounded-xl border p-3 ${c.kleur}`}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{c.kop} ({c.n} bomen)</p>
                <p className={`mt-1 text-lg font-extrabold tabular-nums ${c.txt}`}>{c.jaar ? `compleet rond ${c.jaar}` : "niet binnen het scenario"}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">gevoeligheid (±2% kengetallen): {c.gevoeligheid}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">middelgrote klas volgroeid rond 2038, grote klas rond 2063</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de lijnen tonen per indicator de bomen die nodig zijn voor die indicator, als percentage van wat {boom.naam} per jaar leverde. De compenserende bomen groeien langs de groeicurve uit het Rotterdamse bomenregister (aangeplant in {aanplantJaar}, voorsprong 12 groeijaren) en zijn naar rato verdeeld over de drie grootteklassen van de verplichte herplant (40 groot, 99 middelgroot, 97 klein), met de gemeten kengetallen per kroonklasse. Die groeicurve volgt het bomenregister tot een leeftijd van 35 jaar en is daarna rechtlijnig geëxtrapoleerd; omdat echte bomen op latere leeftijd vaak langzamer doorgroeien, liggen de compleet-jaren eerder aan de late kant. {compleetJaren.length > 1 ? `Het oude niveau wordt gehaald tussen ${Math.min(...compleetJaren)} en ${Math.max(...compleetJaren)}.` : ""} De CO2-voorraad die al in {boom.naam} vastlag, is in deze grafiek niet meegenomen; het tijdpad hieronder laat zien dat die voorraad parallel aan de groei terugkomt.
          </p>
        </CardContent>
      </Card>

      {/* TIJDPAD */}
      <Card className="p-5">
        <h3 className="text-lg font-bold text-slate-800">Wanneer is de compensatie compleet?</h3>
        <ol className="mt-4 space-y-3">
          {stappen.map((st, i) => (
            <li key={st.jaar} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">{i + 1}</span>
              <div>
                <span className="text-sm font-bold text-emerald-800">{st.jaar} · {st.titel}</span>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{st.tekst}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Scenario, geen zekerheid: de rekeneenheid is de herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (Opa 5.1.1). De daadwerkelijke herplant en soortenkeuze voor de Parkkade zijn nog niet openbaar; de groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister, tot 35 jaar; daarna is de curve rechtlijnig geëxtrapoleerd. De terugbouw van de CO2-voorraad loopt parallel aan de groei en is in het tijdpad meegerekend.</p>
      </Card>

      {/* UITLEG EN BRONNEN */}
      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de vergelijking is opgebouwd:</span> de rekeneenheid is de gemiddelde volgroeide herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (voorschriften omgevingsplanactiviteit, onderdeel 5.1.1): minimaal 236 bomen in drie grootteklassen. Volgroeid levert zo'n boom gemiddeld 38,6 kg CO2-vastlegging, 595 liter waterafvang, 246 gram luchtzuivering en € 503,52 aan jaarlijkse boombaten (kengetallen per kroonklasse uit het 853-bomen gebiedsmonster van Bomenspotter, i-Tree ECO NL + EuroTrees; dezelfde basis als het tabblad Parkhaven). Het benodigde aantal bomen is per indicator berekend als de baten van de gekapte boom gedeeld door die van de herplantboom, naar boven afgerond.</p>
          <p><span className="font-semibold">Baten van Boom A en Boom B:</span> overgenomen uit het memo van Stichting Rotterdam Natuurlijk! (9 november 2026), herberekend met Bomenspotter op basis van de nagemeten actuele stamdiameters. Het zijn modelmatige, indicatieve schattingen van jaarlijkse baten en geen vastgesteld schadebedrag.</p>
          <p><span className="font-semibold">Koeling (indicatief):</span> een aparte koelingspost bestaat niet in de Bomenspotter-gegevens. De waterafvang is echter grotendeels verdampte neerslag (i-Tree-interceptiemodel); elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) warmte. Daarmee leverde Boom A indicatief circa 6.256 kWh per jaar aan verdampingskoeling en Boom B circa 2.516 kWh; een volgroeide herplantboom circa 405 kWh. Omdat dit evenredig meebeweegt met de waterafvang, vraagt de koeling dezelfde bomen en dezelfde tijd (16 voor Boom A, compleet rond 2061; 7 voor Boom B, rond 2054). Schaduw en de daadwerkelijke temperatuurdaling op de locatie zitten hier niet in: boomkroonschaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, en verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C; i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling door bomen. Dat zijn generieke onderzoeksbanden, geen per boom gemeten waarden.</p>
          <p><span className="font-semibold">Schaduw (indicatief):</span> het schaduwoppervlak bij middagzon is gelijk aan het kroonoppervlak. Dat is voor Boom A en Boom B niet rechtstreeks gemeten, maar wel afgeleid: de waterafvang en de luchtzuivering uit Bomenspotter zijn per m² kroon gerekend met de kengetallen voor volwassen kronen (24,1 liter resp. 9,97 gram per m²), en beide komen voor Boom A uit op 382 resp. 381 m² en voor Boom B op 154 m². De daadwerkelijke temperatuurdaling op de locatie is niet gemeten; de banden zijn uit onderzoek: schaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C, en i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling.</p>
          <p><span className="font-semibold">Monumentale status:</span> de gemeente hanteert onder meer als criterium voor uniciteit een stamdoorsnede van meer dan 115 cm (gemeentelijke webpagina monumentale bomen); de APV Rotterdam (art. 4:11b) geeft monumentale bomen in het openbaar groen bijzondere bescherming. Boom A meet 141 cm (op 115 cm boven maaiveld) en circa 125 cm (op circa 130 cm boven maaiveld) en voldoet daarmee op basis van de beschikbare metingen; voor Boom B is circa 115 cm gemeten en kan op die waarde alleen niet worden geconcludeerd dat het criterium is gehaald.</p>
          <p><span className="font-semibold">Tijd:</span> de nieuwe bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon): een voorsprong van 12 groeijaren op de groeicurve. De middelgrote klas (kroon 4-8 m) staat daardoor rond 2038 op eindmaat, de grote klas (8-12 m) rond 2063. De terugbouw van de vastgelegde CO2-voorraad (9.708 kg voor Boom A, 3.909 kg voor Boom B) loopt parallel aan de groei: volgens het groeiscenario is die voorraad rond 2060 (Boom A), resp. 2048 (Boom B) teruggebouwd, in dezelfde periode waarin de jaarlijkse baten terugkomen.</p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <span className="font-medium">memo Stichting Rotterdam Natuurlijk! (9 november 2026, aangeleverd door de opdrachtgever)</span>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[0].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom A op Bomenspotter</a>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[1].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom B op Bomenspotter</a>
            {" "}·{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven incl. herplantplicht (Opa 5.1.1)</a>
            {" "}·{" "}
            <a href="https://www.itreetools.org/eco/resources/iTree_Eco_Precipitation_Interception_Model_Descriptions.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree-interceptiemodel</a>
            {" "}·{" "}
            <a href="https://www.tudelft.nl/2025/io/juli/tu-delft-toont-aan-dat-bomen-echt-als-natuurlijke-stadsairco-werken" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">TU Delft, bomen als stadsairco</a>
            {" "}·{" "}
            <a href="https://www.rotterdam.nl/monumentale-bomen" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">monumentale bomen, gemeente Rotterdam</a>
            . Geraadpleegd 16 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}


function JuridischTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
  const [fInstantie, setFInstantie] = useState("alle");
  const [fCategorie, setFCategorie] = useState<string[]>([]);
  const [openUitspraak, setOpenUitspraak] = useState<Uitspraak | null>(null);
  /* Hover/focus-tooltip op de balksegmenten van de tellerkaarten */
  const [barTip, setBarTip] = useState<{ key: "uitkomstBurgers" | "uitkomstOntwikkelaar"; id: string; x: number; y: number } | null>(null);

  /* Zoekresultaat uit de globale zoekbalk openen (detailvenster tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "uitspraak") {
      const u = UITSPRAKEN.find((x) => x.id === focus.id);
      if (u) setOpenUitspraak(u);
      onFocusHandled();
    }
  }, [focus]);

  const gefilterd = UITSPRAKEN
    .filter((u) => fInstantie === "alle" || u.instantie === fInstantie)
    .filter((u) =>
      fCategorie.every((c) =>
        c === "burgersGelijk"
          ? u.uitkomstBurgers === "wel" || u.uitkomstBurgers === "deels"
          : c === "ontwikkelaarGelijk"
          ? u.uitkomstOntwikkelaar === "wel" || u.uitkomstOntwikkelaar === "deels"
          : u[c as keyof Uitspraak] === true
      )
    )
    .sort((a, b) => (a.datum.split("-").reverse().join("") < b.datum.split("-").reverse().join("") ? 1 : -1));

  const toggleCategorie = (c: string) =>
    setFCategorie((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  const instanties: Uitspraak["instantie"][] = ["Raad van State", "Rechtbank", "Hoge Raad", "EHRM"];

  return (
    <div className="space-y-5">
      {/* Tellers: in het gelijk of niet, per partijgroep */}
      <div className="grid gap-4 lg:grid-cols-2">
        {([["uitkomstBurgers", "Burgers, stichtingen & verenigingen"], ["uitkomstOntwikkelaar", "Projectontwikkelaars"]] as const).map(([key, titel]) => {
          const partij = UITSPRAKEN.filter((u) => u[key] !== "nvt");
          const wel = partij.filter((u) => u[key] === "wel").length;
          const deels = partij.filter((u) => u[key] === "deels").length;
          const niet = partij.filter((u) => u[key] === "niet").length;
          const volgorde: Record<Uitkomst, number> = { wel: 0, deels: 1, niet: 2, nvt: 3 };
          const perZaak = [...partij].sort((a, b) =>
            volgorde[a[key]] - volgorde[b[key]] ||
            (a.datum.split("-").reverse().join("") < b.datum.split("-").reverse().join("") ? 1 : -1)
          );
          return (
            <Card key={key} className="p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <div className="text-sm font-bold text-slate-800">{titel}</div>
                <div className="text-xs font-medium text-slate-500">{partij.length} zaken als partij</div>
              </div>
              <div
                className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-200"
                role="group"
                aria-label={`${titel}: per segment één zaak; hover of focus toont de zaak en de uitkomst.`}
              >
                {perZaak.map((u) => (
                  <div
                    key={u.id}
                    role="img"
                    tabIndex={0}
                    aria-label={`${u.titel}: ${UITKOMST_KORT[u[key]]}.`}
                    onMouseEnter={(e) => setBarTip({ key, id: u.id, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setBarTip({ key, id: u.id, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setBarTip(null)}
                    onFocus={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setBarTip({ key, id: u.id, x: r.left, y: r.top });
                    }}
                    onBlur={() => setBarTip(null)}
                    onClick={() => setOpenUitspraak(u)}
                    className={`h-3 ${u[key] === "wel" ? "bg-emerald-600" : u[key] === "deels" ? "bg-amber-500" : "bg-red-500"}`}
                    style={{ width: `${100 / Math.max(perZaak.length, 1)}%`, cursor: "pointer", borderRight: "1px solid rgba(255,255,255,0.55)" }}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-3 w-3" /> {wel} in het gelijk</span>
                <span className="inline-flex items-center gap-1 text-amber-800"><IconMinus className="h-3 w-3" /> {deels} gedeeltelijk</span>
                <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-3 w-3" /> {niet} niet in het gelijk</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Lopende procedure van Stichting Rotterdam Natuurlijk! (nog geen gepubliceerde uitspraak) */}
      <Card className="border border-amber-300 bg-amber-50 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-800"><IconClock className="h-4 w-4" /> Lopende procedure: beroep tegen de kapvergunning Parkhaven 19</div>
        <p className="mt-2 text-sm leading-relaxed text-amber-900">
          Stichting Rotterdam Natuurlijk! voert bezwaar en beroep tegen de kapvergunning voor 159 bomen en 550 m² bosplantsoen bij Parkhaven 19. Op 7 oktober 2026 stopte de kap halverwege omdat het bezwaar nog liep; op 16 oktober 2026 verklaarde het college het bezwaar ongegrond en wees de voorzieningenrechter het verzoek om schorsing mondeling af. Begin november 2026 is de kap desondanks grotendeels uitgevoerd. De stichting heeft hoger beroep ingesteld bij de Raad van State en opnieuw een voorlopige voorziening aangevraagd; zodra daarvan uitspraken verschijnen, worden die hier als zaken opgenomen.
          <span className="mt-2 block text-xs font-medium text-amber-800">Status 19 november 2026, nog geen gepubliceerde uitspraak. Bron: OPEN Rotterdam en rotterdamnatuurlijk.nl.</span>
        </p>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-2">
          {["alle", ...instanties].map((i) => (
            <button
              key={i}
              onClick={() => setFInstantie(i)}
              aria-pressed={fInstantie === i}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                fInstantie === i ? "bg-emerald-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {i === "alle" ? "Alle instanties" : i}
            </button>
          ))}
        </div>
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <div className="flex flex-wrap gap-2">
          {[...UITKOMST_FILTERS, ...CATEGORIE_LABELS].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => toggleCategorie(key)}
              aria-pressed={fCategorie.includes(key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                fCategorie.includes(key) ? "bg-slate-800 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {fCategorie.includes(key) && <IconCheck className="h-3 w-3" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Lijst */}
      <div className="grid gap-4 lg:grid-cols-2">
        {gefilterd.map((u) => (
          <Card key={u.id} className="transition-shadow hover:shadow-md">
            <CardContent className="pt-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge className="bg-slate-800 text-white">{u.instantie}</Badge>
                <span className="text-xs text-slate-500">{u.datum}</span>
              </div>
              <h3 className="mb-1 text-base font-semibold leading-snug text-slate-900">{u.titel}</h3>
              <p className="mb-3 line-clamp-2 text-sm text-slate-600">{u.samenvatting}</p>
              <div className="flex flex-wrap gap-1.5">
                {u.uitkomstBurgers !== "nvt" && <Badge variant="outline" className="text-[11px]">Burgers: {UITKOMST_KORT[u.uitkomstBurgers]}</Badge>}
                {u.uitkomstOntwikkelaar !== "nvt" && <Badge variant="outline" className="text-[11px]">Ontwikkelaar: {UITKOMST_KORT[u.uitkomstOntwikkelaar]}</Badge>}
                {CATEGORIE_LABELS.filter(({ key }) => u[key] === true).map(({ key, label }) => (
                  <Badge key={key} variant="outline" className="text-[11px]">{label}</Badge>
                ))}
              </div>
              <button
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                onClick={() => setOpenUitspraak(u)}
              >
                <IconEye className="h-4 w-4" /> Volledige uitspraak
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
      {gefilterd.length === 0 && (
        <Card><CardContent className="py-10 text-center text-slate-500">Geen uitspraken gevonden met deze filters.</CardContent></Card>
      )}

      <Dialog open={openUitspraak !== null} onOpenChange={(o) => !o && setOpenUitspraak(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          {openUitspraak && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge className="bg-slate-800 text-white">{openUitspraak.instantie}</Badge>
                  <span className="text-xs text-slate-500">{openUitspraak.datum}</span>
                  <Badge variant="outline">{openUitspraak.zaaknummer}</Badge>
                </div>
                <DialogTitle className="text-left text-xl leading-snug">{openUitspraak.titel}</DialogTitle>
              </DialogHeader>
              <p className="text-sm leading-relaxed text-slate-700">{openUitspraak.samenvatting}</p>
              <div>
                <h4 className="mb-2 text-sm font-bold text-slate-700">Uitkomst per categorie</h4>
                <ul className="space-y-2">
                  <li className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className="text-slate-700">Burgers, stichtingen & verenigingen</span>
                    <UitkomstBadge uitkomst={openUitspraak.uitkomstBurgers} />
                  </li>
                  <li className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className="text-slate-700">Projectontwikkelaars</span>
                    <UitkomstBadge uitkomst={openUitspraak.uitkomstOntwikkelaar} />
                  </li>
                  {CATEGORIE_LABELS.map(({ key, label }) => {
                    const val = openUitspraak[key];
                    return (
                      <li key={key} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                        <span className="text-slate-700">{label}</span>
                        {val === true
                          ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><IconCheck className="h-4 w-4" /> Ja</span>
                          : <span className="inline-flex items-center gap-1 font-semibold text-slate-500"><IconXmark className="h-4 w-4" /> Nee</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <a
                href={openUitspraak.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-900"
              >
                <IconGavel className="h-4 w-4" /> Bekijk bron en volledige tekst
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Hover/focus-tooltip bij de balksegmenten van de tellerkaarten */}
      {barTip && (() => {
        const u = UITSPRAKEN.find((x) => x.id === barTip.id);
        if (!u) return null;
        const kort = UITKOMST_KORT[u[barTip.key]];
        const kleur = u[barTip.key] === "wel" ? "text-emerald-700" : u[barTip.key] === "deels" ? "text-amber-800" : "text-red-700";
        return (
          <KaartTip x={barTip.x} y={barTip.y}>
            <p className="font-bold text-slate-800">{u.titel}</p>
            <p className="mt-1">{u.instantie} · {u.datum}</p>
            <p className="mt-1">{u.zaaknummer}</p>
            <p className="mt-1">
              {barTip.key === "uitkomstBurgers" ? "Burgers, stichtingen & verenigingen" : "Projectontwikkelaars"}:{" "}
              <span className={`font-bold ${kleur}`}>{kort}</span>
            </p>
            <p className="mt-1 text-slate-500">Klik voor de volledige samenvatting.</p>
          </KaartTip>
        );
      })()}
    </div>
  );
}

/* ==========================================================================
   APP
   ========================================================================== */
/* ==========================================================================
   ZOEKFUNCTIE — doorzoekt raadsleden, voorstellen, uitspraken en meldingen
   ========================================================================== */
type ZoekFocusSoort = "lid" | "voorstel" | "uitspraak" | "melding";
type ZoekFocus = { soort: ZoekFocusSoort; id: string };
type ZoekResultaat = { soort: ZoekFocusSoort; id: string; titel: string; sub: string };



function zoekNorm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function zoekInDashboard(q: string): ZoekResultaat[] {
  const qn = zoekNorm(q.trim());
  if (qn.length < 2) return [];
  const heeft = (...velden: (string | undefined)[]) => velden.some((v) => v != null && zoekNorm(v).includes(qn));
  const uit: ZoekResultaat[] = [];
  LEDEN.forEach((l) => {
    if (heeft(l.naam, l.partij, l.rol, l.portefeuille))
      uit.push({ soort: "lid", id: l.id, titel: l.naam, sub: `${l.rol === "wethouder" ? "Wethouder" : "Raadslid"} · ${l.partij}${l.portefeuille ? " · " + l.portefeuille : ""}` });
  });
  VOORSTELLEN.forEach((v) => {
    if (heeft(v.titel, v.onderwerp, v.indieners, v.uitslag))
      uit.push({ soort: "voorstel", id: v.id, titel: v.titel, sub: `${v.datum} · ${v.onderwerp} · ${v.uitslag}` });
  });
  UITSPRAKEN.forEach((u) => {
    if (heeft(u.titel, u.zaaknummer, u.instantie, u.samenvatting))
      uit.push({ soort: "uitspraak", id: u.id, titel: u.titel, sub: `${u.instantie} · ${u.datum} · ${u.zaaknummer}` });
  });
  MELDINGEN.forEach((m) => {
    if (heeft(m.locatie, m.detail, m.bron, m.status, m.id))
      uit.push({ soort: "melding", id: m.id, titel: m.locatie, sub: `${m.type === "geplant" ? "geplant" : m.type === "gekapt" ? "gekapt" : "ziek/onderzoek"} · ${m.datum}${m.detail ? " · " + m.detail : ""}` });
  });
  return uit;
}

function ZoekBalk({ onResultaat }: { onResultaat: (r: ZoekResultaat) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const resultaten = useMemo(() => zoekInDashboard(q), [q]);
  const term = q.trim();

  return (
    <div className="relative w-full md:w-96">
      <div className="relative">
        <IconMagnifier className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <Input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && resultaten.length > 0) { onResultaat(resultaten[0]); setOpen(false); }
          }}
          placeholder="Zoek: raadslid, voorstel, uitspraak, locatie…"
          aria-label="Zoeken in het dashboard"
          className="bg-white pl-9"
        />
      </div>
      {open && term.length >= 2 && (
        <div>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
            {resultaten.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">Geen resultaten voor &ldquo;{term}&rdquo;. Probeer een andere naam, onderwerp of locatie.</p>
            ) : (
              <div>
                <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{resultaten.length} resultaten · klik om te openen</div>
                {(["lid", "voorstel", "uitspraak", "melding"] as ZoekFocusSoort[]).map((soort) => {
                  const groep = resultaten.filter((r) => r.soort === soort);
                  if (groep.length === 0) return null;
                  return (
                    <div key={soort} className="border-t border-slate-100">
                      <div className="px-3 pb-0.5 pt-2 text-[11px] font-bold uppercase tracking-wide text-emerald-800">{ZOEK_SOORT_INFO[soort].label}</div>
                      {groep.map((r) => (
                        <button
                          key={r.soort + "-" + r.id}
                          type="button"
                          onClick={() => { setOpen(false); onResultaat(r); }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        >
                          {r.soort === "lid" ? <IconUsers2 className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "voorstel" ? <IconChart className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "uitspraak" ? <IconGavel className="h-4 w-4 shrink-0 text-emerald-700" /> : <IconMapPin className="h-4 w-4 shrink-0 text-emerald-700" />}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{r.titel}</span>
                            <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{ZOEK_SOORT_INFO[r.soort].tab === "stemgedrag" ? "stemgedrag" : ZOEK_SOORT_INFO[r.soort].tab === "juridisch" ? "juridisch" : "bomen"}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   TAB: OVERZICHT — compacte startpagina met kerncijfers per onderwerp
   ========================================================================== */
function OverzichtTab({ onOpenVoorstel }: { onOpenVoorstel: (id: string) => void }) {
  const aangenomenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === true).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const verworpenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === false).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const aangenomen = aangenomenLijst.length;
  const verworpen = verworpenLijst.length;
  const conform = VOORSTELLEN.filter((v) => v.nhv.status === "conform").length;
  const strijdig = VOORSTELLEN.filter((v) => v.nhv.status === "strijdig").length;
  const neutraal = VOORSTELLEN.length - conform - strijdig;
  const aangenomenStrijdig = aangenomenLijst.filter((v) => v.nhv.status === "strijdig").length;
  const bekendLijst = VOORSTELLEN.filter((v) => v.stemverdelingBekend);
  const onbekendLijst = VOORSTELLEN.filter((v) => !v.stemverdelingBekend);
  const bekend = bekendLijst.length;
  /* NHV-balk: per segment één voorstel (conform, dan neutraal, dan strijdig),
     interactief zoals de tellerkaarten op het tabblad Juridische uitspraken */
  const nhvSort: Record<string, number> = { conform: 0, neutraal: 1, strijdig: 2 };
  const nhvVolgorde = [...VOORSTELLEN].sort((a, b) => nhvSort[a.nhv.status] - nhvSort[b.nhv.status]);
  /* Hover/focus-tooltip op de NHV-balksegmenten */
  const [nhvTip, setNhvTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const spotterGeplant = MELDINGEN.filter((m) => m.type === "geplant").length;
  const spotterGekapt = MELDINGEN.filter((m) => m.type === "gekapt").length;
  const spotterZiek = MELDINGEN.filter((m) => m.type === "ziek").length;
  const rvs = UITSPRAKEN.filter((u) => u.instantie === "Raad van State").length;
  const rb = UITSPRAKEN.filter((u) => u.instantie === "Rechtbank").length;
  const ehrm = UITSPRAKEN.filter((u) => u.instantie === "EHRM").length;
  const behoudGroen = UITSPRAKEN.filter((u) => u.behoudGroen).length;
  const toevoegingGroen = UITSPRAKEN.filter((u) => u.toevoegingGroen).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {/* Stemgedrag */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconUsers2 className="h-5 w-5 text-emerald-700" /> Stemgedrag in de raad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Aangenomen: {aangenomen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties aangenomen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {aangenomenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{aangenomen}</div>
                  <div className="text-xs font-medium text-emerald-800">aangenomen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Verworpen: {verworpen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties verworpen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {verworpenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-rose-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-rose-700">{verworpen}</div>
                  <div className="text-xs font-medium text-rose-800">verworpen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Individuele stemmen bekend: {bekend} van de {VOORSTELLEN.length} voorstellen</p>
                    <p>Van deze voorstellen staat in het officiële raadsverslag hoe de afzonderlijke raadsleden stemden (voor of tegen; onthoudingen publiceert Rotterdam niet afzonderlijk). Daarop zijn de partijanalyse en de conformiteitsscores gebaseerd.</p>
                    <p>Van de overige {onbekendLijst.length} voorstellen volgen de uitslag en de stemverdeling zodra het raadsverslag is gepubliceerd.</p>
                    <p className="pt-1 text-xs font-semibold text-slate-700">Stemverdeling bekend voor (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {[...bekendLijst].sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-slate-700">{bekend}/{VOORSTELLEN.length}</div>
                  <div className="text-xs font-medium text-slate-600">stemverdeling per partij bekend</div>
                </div>
              </ClickTooltip>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>NHV-conformiteit van de voorstellen</span>
                <span>{conform} conform · {neutraal} neutraal · {strijdig} strijdig</span>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="group"
                aria-label={`NHV-conformiteit van ${VOORSTELLEN.length} voorstellen: per segment één voorstel (${conform} conform, ${neutraal} neutraal, ${strijdig} strijdig). Beweeg over een segment voor het voorstel; klik om het voorstel te openen.`}
              >
                {nhvVolgorde.map((v) => (
                  <div
                    key={v.id}
                    role="img"
                    tabIndex={0}
                    aria-label={`${v.titel}: NHV ${v.nhv.status}.`}
                    onMouseEnter={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setNhvTip(null)}
                    onFocus={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setNhvTip({ id: v.id, x: r.left, y: r.top });
                    }}
                    onBlur={() => setNhvTip(null)}
                    onClick={() => onOpenVoorstel(v.id)}
                    className="h-3"
                    style={{ width: `${100 / Math.max(nhvVolgorde.length, 1)}%`, backgroundColor: v.nhv.status === "conform" ? THEME.voor : v.nhv.status === "strijdig" ? THEME.tegen : THEME.afwezig, cursor: "pointer", borderRight: "1px solid rgba(255,255,255,0.55)" }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Beweeg over een segment voor het voorstel; klik om het te openen in het tabblad Stemgedrag.</p>
              {aangenomenStrijdig > 0 && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-700">
                  <IconXmark className="h-3.5 w-3.5" /> {aangenomenStrijdig} aangenomen voorstel(len) strijdig met de Natuurherstelverordening
                </p>
              )}
            </div>
            <p className="text-xs text-slate-500">Filters, stemverdelingen per voorstel en klikbare profielen: tabblad{" "}<span className="font-semibold text-slate-700">Stemgedrag</span>.</p>
          </CardContent>
        </Card>

        {/* Bomen & groen */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconLeaf className="h-5 w-5 text-emerald-700" /> Bomen &amp; groen in Rotterdam</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)}</div>
                <div className="text-xs font-medium text-emerald-800">bomen in beheer (2025)</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NETTO_TOENAME_2025)}</div>
                <div className="text-xs font-medium text-emerald-800">netto toename 2025</div>
              </div>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend.</p>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} <span className="text-sm font-semibold text-emerald-600">ha</span></div>
                  <div className="text-xs font-medium text-emerald-800">boomkroonoppervlakte (2025)</div>
                </div>
              </ClickTooltip>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="jaar" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} domain={["dataMin - 2000", "dataMax + 500"]} tickFormatter={(w) => nf.format(Number(w))} width={52} />
                  <Tooltip
                    formatter={(w) => [nf.format(Number(w)), "Bomen in beheer"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <IconMapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>Bomenspotter-meldingen:</span>
              <Badge className="bg-emerald-100 text-emerald-800">{spotterGeplant} geplant</Badge>
              <Badge className="bg-rose-100 text-rose-800">{spotterGekapt} gekapt</Badge>
              <Badge className="bg-amber-100 text-amber-800">{spotterZiek} ziek</Badge>
            </div>
            <p className="text-xs text-slate-500">Wijkkaart boomkroonoppervlakte, trendgrafiek en meldingenlijst: tabblad{" "}<span className="font-semibold text-slate-700">Bomen &amp; Groen</span>.</p>
          </CardContent>
        </Card>

        {/* Juridische uitspraken */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconGavel className="h-5 w-5 text-emerald-700" /> Juridische uitspraken</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-slate-800 text-white">Raad van State: {rvs}</Badge>
              <Badge className="bg-slate-800 text-white">Rechtbank: {rb}</Badge>
              <Badge className="bg-slate-800 text-white">EHRM: {ehrm}</Badge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconApartmentBuilding className="h-4 w-4 text-slate-400" /> Projectontwikkelaars in het gelijk</span>
                <span className="font-bold tabular-nums text-slate-800">{UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").length}/{UITSPRAKEN.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconLeaf className="h-4 w-4 text-slate-400" /> Behoud of toevoeging van groen</span>
                <span className="font-bold tabular-nums text-slate-800">{behoudGroen + toevoegingGroen}/{UITSPRAKEN.length}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">Alle uitspraken met zaaknummer, samenvatting, filters en links naar de volledige tekst: tabblad{" "}<span className="font-semibold text-slate-700">Juridische uitspraken</span>.</p>
          </CardContent>
        </Card>

        {/* Zo werkt het */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconChart className="h-5 w-5 text-emerald-700" /> Zo werkt het dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5 text-sm text-slate-700">
              <li className="flex gap-2"><span className="font-bold text-emerald-700">1.</span><span><span className="font-semibold">Kerncijfers bovenaan:</span> beweeg over een KPI voor uitleg en de bron van het cijfer.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">2.</span><span><span className="font-semibold">Tabbladen:</span> per onderwerp alles over stemgedrag, bomen &amp; groen en juridische uitspraken.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">3.</span><span><span className="font-semibold">Drill-down:</span> via Details-knoppen en klikbare items open je volledige bronnen, zaaknummers en toelichtingen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">4.</span><span><span className="font-semibold">Filters:</span> in het tabblad Stemgedrag filter je op datum, onderwerp, partij, raadsperiode, raadslid/wethouder en voor/tegen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">5.</span><span><span className="font-semibold">Klikbare profielen:</span> per raadslid en wethouder zie je het stemoverzicht over tijd met conformiteitsscores.</span></li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">Doel, databeheer en embedden: tabblad{" "}<span className="font-semibold text-slate-700">Over het dashboard</span>.</p>
          </CardContent>
        </Card>
      </div>
      {nhvTip && (() => {
        const v = VOORSTELLEN.find((x) => x.id === nhvTip.id);
        if (!v) return null;
        return (
          <KaartTip x={nhvTip.x} y={nhvTip.y}>
            <p className="font-bold text-slate-800">{v.titel}</p>
            <p className="mt-1">{fmtDatum(v.datum)} · {v.onderwerp}</p>
            <p className="mt-1">
              NHV:{" "}
              <span className={v.nhv.status === "conform" ? "font-bold text-emerald-700" : v.nhv.status === "strijdig" ? "font-bold text-red-700" : "font-bold text-slate-600"}>
                {v.nhv.status === "conform" ? "conform" : v.nhv.status === "strijdig" ? "strijdig" : "neutraal"}
              </span>
            </p>
            <p className="mt-1 text-slate-500">Klik om dit voorstel te openen.</p>
          </KaartTip>
        );
      })()}
    </div>
  );
}

/* ==========================================================================
   TAB: OVER HET DASHBOARD — doel, data, bronnen, toegankelijkheid, embedden
   ========================================================================== */
function OverTab({ onEmbed }: { onEmbed: () => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconLeaf className="h-5 w-5 text-emerald-700" /> Doel van dit dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <p>Dit dashboard laat zien hoe de Rotterdamse gemeenteraad en het college van burgemeester en wethouders stemmen over voorstellen met invloed op groen, bomen en ruimtelijke ontwikkeling, en of dat stemgedrag overeenkomt met de partijstandpunten, de standpunten van Stichting Rotterdam Natuurlijk! en de doelen van de Natuurherstelverordening (NHV).</p>
          <p className="text-slate-600">Het dashboard is bedoeld voor burgers: het hoofdniveau is visueel en scanbaar; details zijn opvraagbaar via klik.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconClock className="h-5 w-5 text-emerald-700" /> Data &amp; actualisering</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
            <span className="font-semibold">Laatst bijgewerkt: {LAATST_BIJGEWERKT}.</span> De data ververst dagelijks om 08:00 uur (Nederlandse tijd).
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-slate-600">
            <li>Focus: de laatste twee raadsperioden (2022–2026 en 2026–2030). Alle raadsvoorstellen worden opgenomen, niet alleen groengerelateerde; filter op onderwerp en raadsperiode kan in het dashboard.</li>
            <li>Stemgedrag: alle moties en amendementen sinds 18 maart 2026 en groengerelateerde moties sinds 2022, automatisch geladen uit OpenBesluitvorming (openbare iBabs-gegevens van de gemeente Rotterdam; individuele stemmen gepubliceerd sinds 25 januari 2022).</li>
            <li>Elk voorstel vermeldt zijn bron en datum. Wethouders hebben in de raad geen stemrecht; hun eerdere stemmen als raadslid zijn wél opgenomen.</li>
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconCheck className="h-5 w-5 text-emerald-700" /> Toegankelijkheid</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Kleuren voor/tegen/onthouding zijn altijd gecombineerd met iconen en labels.</li>
            <li>Volledige toetsenbordnavigatie: wijken op de kaart, filters en dialogen bedien je met Tab, Enter en Escape.</li>
            <li>Zinvolle aria-labels op kaarten, grafieken en knoppen; kleurcontrast volgens WCAG-richtlijnen.</li>
            <li>Responsive: werkt op mobiel en desktop.</li>
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconEye className="h-5 w-5 text-emerald-700" /> Op je eigen website plaatsen</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <p>Het dashboard is een zelfstandig component: inbedbaar als iframe of React-component, met configureerbare kleuren en afmetingen.</p>
          <button
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
            onClick={onEmbed}
          >
            <IconEye className="h-3.5 w-3.5" /> Embed-instructies bekijken
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function App() {
  const strijdigeAangenomen = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === true && v.nhv.status === "strijdig");
  const aangenomenStrijdig = strijdigeAangenomen.length;
  const [embedOpen, setEmbedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overzicht");
  const [zoekFocus, setZoekFocus] = useState<ZoekFocus | null>(null);
  const [wijkSelectie, setWijkSelectie] = useState("01");

  /* Geselecteerde wijk voor de wijk-KPI (boomkroon en bomen per wijkbewoner) */
  const wijkInfo = WIJK_INFO[wijkSelectie] ?? WIJK_INFO["01"];
  const wijkInwoners = WIJK_INWONERS[wijkSelectie] ?? 0;
  const wijkKroonM2 = wijkInfo.ha * 10000;
  const wijkKroonNum = wijkInwoners > 0 ? wijkKroonM2 / wijkInwoners : 0;
  const wijkKroonPerInwoner = wijkKroonNum > 0 ? wijkKroonNum.toFixed(1).replace(".", ",") : null;
  const wijkBomenPerInwoner = wijkKroonNum > 0 ? (wijkKroonNum / GEM_KROON_PER_BOOM).toFixed(2).replace(".", ",") : null;
  const wijkTegenGem = wijkKroonNum >= KROON_OPP_M2 / INWONERS;

  /* Vanuit de zoekbalk naar het juiste tabblad + detail springen */
  const handleZoekResultaat = (r: ZoekResultaat) => {
    setActiveTab(ZOEK_SOORT_INFO[r.soort].tab);
    setZoekFocus({ soort: r.soort, id: r.id });
  };

  return (
    <div className="min-h-screen p-4 text-slate-900 sm:p-6" style={{ backgroundColor: THEME.bg }}>
      <style>{`@keyframes dashOpen { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }`}</style>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* HEADER */}
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> Groen, bomen &amp; ruimte</Badge>
              <Badge variant="outline" className="text-emerald-700">Laatste twee raadsperioden · 2022–2030 · echte brondata</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              <span style={{ color: THEME.primair }}>Stemgedrag</span> en Groen Dashboard Rotterdam
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <IconClock className="h-3.5 w-3.5" /> Laatst bijgewerkt: {LAATST_BIJGEWERKT} · dagelijkse update om 08:00
            </p>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <IconUsers2 className="h-5 w-5 text-emerald-700" />
              <span>{LEDEN.length} raadsleden &amp; wethouders (2022 tot nu) · {VOORSTELLEN.length} voorstellen · {UITSPRAKEN.length} uitspraken</span>
            </div>
            <ZoekBalk onResultaat={handleZoekResultaat} />
          </div>
        </header>

        {/* TABS */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-emerald-200 bg-emerald-50 p-1.5 shadow-sm">
            <TabsTrigger value="overzicht" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Overzicht</TabsTrigger>
            <TabsTrigger value="bomen" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Bomen &amp; Groen</TabsTrigger>
            <TabsTrigger value="parkhaven" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Parkhaven</TabsTrigger>
            <TabsTrigger value="compensatie" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Compensatie</TabsTrigger>
            <TabsTrigger value="stemgedrag" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Stemgedrag</TabsTrigger>
            <TabsTrigger value="juridisch" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Juridische uitspraken</TabsTrigger>
            <TabsTrigger value="over" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Over het dashboard</TabsTrigger>
          </TabsList>
          {/* KPI'S: alleen op Overzicht en Bomen & Groen; niet op Stemgedrag en Juridische uitspraken */}
          {(activeTab === "overzicht" || activeTab === "bomen") && (
          <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Netto boomkroonoppervlakte</p>
                  <p>De NHV meet stedelijk groen als boomkroonbedekking: tot 2030 geen nettoverlies in stedelijk gebied, vanaf 2031 elke zes jaar een toenemende trend. Dit is de totale boomkroonoppervlakte van Rotterdam.</p>
                  <p className="text-slate-500">Bron: Klimaateffectatlas — Bomen per buurt (actualiteit april 2025) · zie tabblad Bomen &amp; Groen.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Netto boomkroonoppervlakte</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} ha</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600"><IconArrowTrendUp className="h-3.5 w-3.5" /> {KROON_PCT_GEMEENTE}% van het gemeentegebied · NHV-art. 8</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte per Rotterdammer</p>
                  <p>De NHV meet stedelijk groen als boomkroonbedekking. Gemiddeld is dat {KROON_M2_PER_INWONER} m² boomkroon per Rotterdammer: {nf.format(KROON_OPP_M2)} m² boomkroon gedeeld door {nf.format(INWONERS)} inwoners.</p>
                  <p>Omgerekend staat dit voor gemiddeld {(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per Rotterdammer: ±{nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen (incl. bosplantsoen), met gemiddeld ±{GEM_KROON_PER_BOOM} m² kroon per boom.</p>
                  <p className="text-slate-500">Bron: Klimaateffectatlas — Bomen per buurt (april 2025), bomenbalans 2025, inwoneraantal 1 januari 2025 · zie tabblad Bomen &amp; Groen.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Boomkroon per Rotterdammer</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{KROON_M2_PER_INWONER} <span className="text-xl font-semibold text-slate-400">m²</span></div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600"><IconLeaf className="h-3.5 w-3.5" /> ±{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per inwoner</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Aangenomen en NHV-strijdige voorstellen</p>
                  {strijdigeAangenomen.length === 0 ? (
                    <p>Momenteel geen aangenomen voorstellen die strijdig zijn met de Natuurherstelverordening.</p>
                  ) : (
                    strijdigeAangenomen.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span>{" "}<span className="text-slate-500">({v.datum} · {v.uitslag})</span></p>
                    ))
                  )}
                  <p className="text-slate-500">Per voorstel: de specifieke NHV-bepaling met bron op het tabblad Stemgedrag.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">NHV-strijdige plannen aangenomen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{aangenomenStrijdig}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">van {VOORSTELLEN.length} voorstellen</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Uitspraken met ontwikkelaars in het gelijk</p>
                  {UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").map((u) => (
                    <p key={u.id} className="text-slate-700"><span className="font-semibold">{u.titel}</span>{" "}<span className="text-slate-500">({u.instantie} · {u.datum})</span></p>
                  ))}
                  <p className="text-slate-500">Volledig overzicht en filters: tabblad Juridische uitspraken · bronnen: Raad van State, rechtspraak.nl, EHRM.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Ontwikkelaars in het gelijk</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">
                  {UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").length}/{UITSPRAKEN.length}
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconGavel className="h-3.5 w-3.5" /> uitspraken</div>
              </Card>
            </ClickTooltip>
          </div>

          {/* WIJK-KPI: boomkroon en bomen per wijkbewoner */}
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Kroon en bomen in jouw wijk</div>
                <p className="mt-0.5 text-xs text-slate-500">Kies je wijk en zie de gemiddelde boomkroonoppervlakte en het geschatte bomenaantal per wijkbewoner.</p>
              </div>
              <div className="w-full sm:w-64">
                <label htmlFor="wijk-kpi-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Kies je wijk</label>
                <select
                  id="wijk-kpi-select"
                  value={wijkSelectie}
                  onChange={(e) => setWijkSelectie(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {Object.keys(WIJK_INFO).sort((a, b) => WIJK_INFO[a].naam.localeCompare(WIJK_INFO[b].naam, "nl")).map((key) => (
                    <option key={key} value={key}>{WIJK_INFO[key].naam}</option>
                  ))}
                </select>
              </div>
            </div>
            {wijkInwoners > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-3xl font-extrabold tabular-nums text-emerald-700">{wijkKroonPerInwoner} <span className="text-lg font-semibold text-slate-400">m²</span></div>
                  <div className="mt-1 text-xs font-medium text-slate-500">boomkroon per wijkbewoner · {nf.format(wijkInfo.ha)} ha kroon ÷ {nf.format(wijkInwoners)} inwoners</div>
                  <div className={"mt-0.5 text-xs font-medium " + (wijkTegenGem ? "text-emerald-600" : "text-red-600")}>
                    {wijkTegenGem ? "boven" : "onder"} het Rotterdamse gemiddelde van {KROON_M2_PER_INWONER} m²
                  </div>
                </div>
                <ClickTooltip
                  inhoud={
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">Bomen per wijkbewoner (schatting)</p>
                      <p>De bomenbalans publiceert geen bomenaantallen per wijk. Dit getal is daarom een schatting: de boomkroonoppervlakte van de wijk gedeeld door de gemiddelde kroonoppervlakte per boom in Rotterdam (±{GEM_KROON_PER_BOOM} m², bomenbalans 2025).</p>
                      <p className="text-slate-500">Kroonoppervlakte: Klimaateffectatlas (april 2025) · inwoners: OIS/wijkprofiel Rotterdam (1 januari 2025).</p>
                    </div>
                  }
                >
                  <div className="cursor-help">
                    <div className="text-3xl font-extrabold tabular-nums text-emerald-700">{wijkBomenPerInwoner} <span className="text-lg font-semibold text-slate-400">bomen</span></div>
                    <div className="mt-1 text-xs font-medium text-slate-500">geschatte bomen per wijkbewoner · ±{GEM_KROON_PER_BOOM} m² kroon per boom</div>
                  </div>
                </ClickTooltip>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">Haven- en bedrijventerreinen is vrijwel onbewoond: per bewoner is geen betekenisvol gemiddelde. De wijk telt wel {nf.format(WIJK_INFO.HAV.ha)} ha boomkroon ({String(WIJK_INFO.HAV.pct).replace(".", ",")}% bedekking).</p>
            )}
            <p className="mt-2 text-xs text-slate-400">Bronnen: kroonoppervlakte Klimaateffectatlas — Bomen per buurt (april 2025) · inwoners per wijk OIS/wijkprofiel Rotterdam (1 januari 2025) · bomenaantal per wijk is een schatting via de gemiddelde kroonoppervlakte per boom (bomenbalans 2025).</p>
          </Card>
          </>
          )}

          <TabsContent value="overzicht"><OverzichtTab onOpenVoorstel={(id) => { setActiveTab("stemgedrag"); setZoekFocus({ soort: "voorstel", id }); }} /></TabsContent>
          <TabsContent value="bomen"><BomenTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} onOpenParkhaven={() => setActiveTab("parkhaven")} /></TabsContent>
          <TabsContent value="parkhaven"><ParkhavenTab /></TabsContent>
          <TabsContent value="compensatie"><CompensatieTab /></TabsContent>
          <TabsContent value="stemgedrag"><StemgedragTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} /></TabsContent>
          <TabsContent value="juridisch"><JuridischTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} /></TabsContent>
          <TabsContent value="over"><OverTab onEmbed={() => setEmbedOpen(true)} /></TabsContent>
        </Tabs>

        {/* FOOTER */}
        <footer className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span className="font-semibold text-slate-600">Bronnen:</span>
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Natuurherstelverordening — Cobra Groeninzicht</a>
            <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Kaartviewer NHV (Cobra360)</a>
            <a href="https://gemeenteraad.rotterdam.nl/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Raadsinformatiesysteem gemeente Rotterdam</a>
            <a href="https://persberichtenrotterdam.nl/persbericht-categorie/gemeenteraad/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Persberichten gemeenteraad</a>
            <a href="https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Bomenbalans gemeente Rotterdam</a>
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Klimaateffectatlas — boomkroonbedekking</a>
            <a href="https://zoek.officielebekendmakingen.nl" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Officiële bekendmakingen (kapvergunningen, gemeenteblad)</a>
            <a href="https://www.rotterdam.nl/bomen" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Kaart kapvergunningen — gemeente Rotterdam</a>
            <a href="https://rotterdamnatuurlijk.nl/project/rotterdam-kapt/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Rotterdam Natuurlijk! — verzameling kapvergunningen</a>
            <a href="https://uitspraken.nl" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">uitspraken.nl</a>
            <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Bomenspotter (citizen science)</a>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
              onClick={() => setEmbedOpen(true)}
            >
              <IconEye className="h-3.5 w-3.5" /> Embedden &amp; integreren
            </button>
            <span>Data: echte raadsbesluiten, bomenbalans- en rechtspraakcijfers; stemverdelingen worden aangevuld na elke publicatie van het raadsverslag. Dagelijkse verversing om 08:00 vanuit JSON/CSV-bronbestanden.</span>
          </div>
        </footer>

        {/* EMBED DIALOG */}
        <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-left text-xl">Dashboard embedden op je website</DialogTitle>
                <p className="text-left text-sm text-slate-600">Zelfstandig React-component of iframe-integratie, met configureerbare kleuren en afmetingen.</p>
              </DialogHeader>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Optie 1: iframe</div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">{`<iframe
  src="https://jouw-domein.nl/dashboard?kleurPrimair=%2315803d&hoogte=720"
  style="width:100%;height:720px;border:0"
  title="Stemgedrag- en Groen Dashboard Rotterdam"
  loading="lazy"
></iframe>`}</pre>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Optie 2: React-component</div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">{`import RotterdamGroenDashboard from "./RotterdamGroenDashboard";

<RotterdamGroenDashboard hoogte={720} />`}</pre>
                <p className="mt-1.5 text-xs text-slate-500">Kleuren stel je in via de THEME-configuratie bovenin het component (primair, voor, tegen, onthouding) of via de query-parameters in de iframe-URL (hex-url-gecodeerd, bijv. %2315803d voor #15803d). Het volledige componentbestand (RotterdamGroenDashboard.tsx) is beschikbaar als download bij dit dashboard.</p>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Eisen die het component meeneemt</div>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                  <li><strong>Responsive:</strong> werkt op mobiel en desktop; breedte volgt de container, hoogte via parameter (minimaal 640px aanbevolen).</li>
                  <li><strong>Toegankelijk:</strong> kleuren altijd gecombineerd met iconen, toetsenbordnavigatie en aria-labels.</li>
                  <li><strong>Data:</strong> losse JSON/CSV-bestanden per onderwerp (stemmen, standpunten, bomen, uitspraken); dagelijkse verversing om 08:00, met tijdstempel "laatst bijgewerkt" in het dashboard.</li>
                  <li><strong>Bronvermelding:</strong> elk datapunt verwijst naar bron en datum.</li>
                </ul>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
