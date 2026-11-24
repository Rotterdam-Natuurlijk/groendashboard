/* Voorstellen (moties en amendementen) uit raads.json.
   Fabriek createVoorstellen() reconstrueert uit de compacte RAADS_M-rijen:
   datum uit "yymmdd", partijstandpunten uit de v/t-tekenreeks per partij
   (RAADS_P), individuele stemmen uit de fractiemeerderheid plus de
   "Nv/Nt/Nx"-afwijkingen per raadslid. RAADS_T levert de toelichting-
   metadata (indieners, college, RN-standpunt, NHV-toetsing, bron);
   RAADS_C bevat gecureerde voorstellen die 1-op-1 worden toegevoegd. */
import type { Stem, Voorstel } from "@/types";
import { ONDERWERP_NL } from "@/model/config";
import { actiefOp, LEDEN, partijOp, RAADS_M, RAADS_P, RAADS_T, RAADS_C } from "@/model/leden";

/* Is dit voorstel relevant voor de doelstellingen en statuten van Stichting
   Rotterdam Natuurlijk! (rotterdamnatuurlijk.nl/doel-van-de-stichting)?
   Statutaire doelen: behouden en bevorderen van ruimte voor water en
   natuur, open water, openbaar groen en recreatie, en het tegenhouden van
   plans waarbij openbaar groen wordt vervangen door bebouwing; daarnaast
   aandacht voor luchtkwaliteit (WHO-omgevingswaarden). Een voorstel telt
   mee als er een expliciet RN-standpunt is, als het onderwerp Groen,
   Bomen of Natuur is, of als de titel op een statutair thema matcht. */
const RN_RE = /(boom|bomen|groen|natuur|park(?!er)|volkstuin|tuin|bos|biodivers|ecolog|vergroen|snoei|bloeien|kapvergun|luchtkwaliteit|lucht\b|water|recreatie|buitenruimte)/i;

export function rnRelevant(v: Voorstel): boolean {
  if (v.rn) return true;
  const t = v.titel.toLowerCase();
  if (t.includes("zonnepark")) return false;
  /* Parkeerbeleid valt buiten de statuten; Parkhaven- en groenmoties
     over parkeren (de eigen zaak van de stichting) blijven wel meetellen. */
  if (/parkeer|parkeren/.test(t) && !/(parkhaven|parkkade|groen|boom|bomen|natuur|volkstuin|tuin|bos)/.test(t)) return false;
  if (["Groen & bomen", "Natuur", "Groen", "Bomen"].includes(v.onderwerp)) return true;
  return RN_RE.test(t);
}

export function createVoorstellen(): Voorstel[] {
  return RAADS_M.map((m: any, i: number) => {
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
}

export const VOORSTELLEN: Voorstel[] = createVoorstellen();
