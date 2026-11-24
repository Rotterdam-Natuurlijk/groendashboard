/* Leden van de gemeenteraad en het college van B&W.
   Bron: OpenBesluitvorming / Woozi (publieke iBabs-data, hergebruik CC0).
   Fabriek createLeden() normaliseert de compacte RAADS_L-rijen uit
   raads.json naar Lid-objecten; partijHistorie wordt geparseerd uit
   "datum:partij|datum:partij"-strings. */
import raads from "@/data/raads.json";
import type { Lid } from "@/types";

const { RAADS_GELADEN, RAADS_P, RAADS_L, RAADS_M, RAADS_T, RAADS_C } = raads as Record<string, any>;

export { RAADS_GELADEN, RAADS_P, RAADS_M, RAADS_T, RAADS_C };

/* Zetelt dit lid op datum d? Wethouders tot hun termijn eindigt; raadsleden
   uit de vorige periode vallen weg na hun laatst geregistreerde stem
   vóór 18 maart 2026 (overgang naar de nieuwe raadsperiode). */
export function actiefOp(l: Lid, d: string): boolean {
  if (!l.van || d < l.van) return false;
  if (l.rol === "wethouder") return !l.tot || d <= l.tot;
  return !(l.tot && d > l.tot && l.tot < "2026-03-18");
}

/* Partij van een lid op een bepaalde datum. Leden die midden in de
   raadsperiode van partij wisselden (zoals de PvdD-leden en 50PLUS
   in 2022-2026 die in februari 2026 eigen fracties vormden) hebben
   een partijHistorie; die is leidend voor stemmen uit die tijd. */
export function partijOp(l: Lid, d: string): string {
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
export function lidHadPartij(l: Lid, p: string): boolean {
  return l.partij === p || (l.partijHistorie || []).some((seg) => seg[1] === p);
}

export function createLeden(raw: any[]): Lid[] {
  return raw.map((l: any, i: number) => ({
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
}

export const LEDEN: Lid[] = createLeden(RAADS_L);
