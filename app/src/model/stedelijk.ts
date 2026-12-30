/* Bomen- en groencijfers uit bomen.json: bomenbalans, boomkroonoppervlakte
   (Klimaateffectatlas), wijkinfo, aanplantregistratie, Parkhaven-scenario,
   monumentale bomen en de afgeleide stedelijke totalen (STADSDELEN,
   WIJK_TABEL). */
import bomen from "@/data/bomen.json";
import kaart from "@/data/kaart.json";
import type { AanplantRegel, BoomGroeiPunt, KroonPerType, KroonPerWijk, MonumentaleBoom, VerplichtKlasse, WijkInfo } from "@/types";

const {
  BOMEN_TREND, NETTO_TOENAME_2025, NHV_NULPUNT, BOMEN_KAP_2025,
  BOMEN_TOTAAL_INCL_BOS, INWONERS, KROON_OPP_M2, KROON_OPP_HA,
  GEMEENTE_OPP_M2, KROON_PCT_GEMEENTE, KROON_BRON, KROON_M2_PER_INWONER,
  KROON_PER_TYPE, KROON_PER_WIJK, WIJK_INFO, WIJK_INWONERS,
  GEM_KROON_PER_BOOM, BOMEN_REGISTER, BOMEN_REGISTER_PER_WIJK, LIVE_SNAPSHOT, KAP_2026_REG,
  AANPLANT_REG, AANPLANT_5JAAR, ITREE, PARKHAVEN, BOOM_GROEI, MONUMENTAAL,
} = bomen as {
  BOMEN_TREND: { jaar: string; geplant: number | null; gekapt: number | null; stand: number }[];
  KROON_PER_TYPE: KroonPerType[];
  KROON_PER_WIJK: KroonPerWijk[];
  WIJK_INFO: WijkInfo;
  WIJK_INWONERS: Record<string, number>;
  AANPLANT_REG: AanplantRegel[];
  BOOM_GROEI: BoomGroeiPunt[];
  PARKHAVEN: {
    verplichtKlassen: VerplichtKlasse[];
    [key: string]: any;
  };
  MONUMENTAAL: {
    bomen: MonumentaleBoom[];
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

export {
  BOMEN_TREND, NETTO_TOENAME_2025, NHV_NULPUNT, BOMEN_KAP_2025,
  BOMEN_TOTAAL_INCL_BOS, INWONERS, KROON_OPP_M2, KROON_OPP_HA,
  GEMEENTE_OPP_M2, KROON_PCT_GEMEENTE, KROON_BRON, KROON_M2_PER_INWONER,
  KROON_PER_TYPE, KROON_PER_WIJK, WIJK_INFO, WIJK_INWONERS,
  GEM_KROON_PER_BOOM, BOMEN_REGISTER, BOMEN_REGISTER_PER_WIJK, LIVE_SNAPSHOT, KAP_2026_REG,
  AANPLANT_REG, AANPLANT_5JAAR, ITREE, PARKHAVEN, BOOM_GROEI, MONUMENTAAL,
  WIJK_VIEWBOX, WIJK_LABELS, WIJK_PADEN, WIJK_GEBIED,
  STADSDEEL_VOLGORDE, STADSDEEL_KLEUR, WIJKEN, WIJK_MIDDEN,
};

/* Oppervlakte van een wijk in hectare, geconverteerd uit de "opp"-string
   (km2 met komma, bijv. "8,6") uit WIJK_INFO. */
export const wijkOppHa = (key: string) => parseFloat(WIJK_INFO[key].opp.replace(",", ".")) * 100;

/* Totaal voor het héle stedelijke gebied: alle veertien CBS-wijken samen,
   exclusief het haven- en industriegebied (zelfde meting: Klimaateffectatlas,
   actualiteit april 2025). Voorheen toonde het dashboard de 20,8% van het
   zeer sterk stedelijke gebied (CBS-klasse 1, 69,5 km2); dit is het totaal
   over het complete stedelijke gebied. */
export const STED_WIJKEN = Object.keys(WIJK_INFO).filter((k) => k !== "HAV");
export const KROON_HA_STED = STED_WIJKEN.reduce((t, k) => t + WIJK_INFO[k].ha, 0); // 2.641 ha
export const KROON_KM2_STED = Math.round(STED_WIJKEN.reduce((t, k) => t + wijkOppHa(k), 0)) / 100; // 141 km2
export const KROON_PCT_STED = (KROON_HA_STED / KROON_KM2_STED).toFixed(1).replace(".", ","); // 18,7%

export const STADSDELEN = STADSDEEL_VOLGORDE.map((naam) => {
  const wijken = Object.keys(WIJK_GEBIED).filter((k) => WIJK_GEBIED[k] === naam);
  const ha = wijken.reduce((t, k) => t + WIJK_INFO[k].ha, 0);
  const opp = wijken.reduce((t, k) => t + wijkOppHa(k), 0);
  const pct = wijken.length === 1 ? WIJK_INFO[wijken[0]].pct : Math.round((1000 * ha) / opp) / 10;
  return { naam, wijken, ha, opp, pct, kleur: STADSDEEL_KLEUR[naam] };
});

export const WIJK_TABEL = (() => {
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

export function kroonStatusKort(pct: number) {
  if (pct >= 30) return { label: "voldoet", kleur: "bg-emerald-100 text-emerald-800" };
  if (pct >= 20) return { label: "richting 30%", kleur: "bg-emerald-50 text-emerald-800" };
  if (pct >= 10) return { label: "onderweg", kleur: "bg-amber-100 text-amber-800" };
  return { label: "vergroeningsopgave", kleur: "bg-rose-100 text-rose-800" };
}
