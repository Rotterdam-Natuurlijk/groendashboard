/* Raadsdomein: stemgedrag-analyse als losse functies + een Raads-namespace
   als handige verzamelplaats. Geen klassen — de Python-pipeline schrijft
   JSON direct, dus we werken met plain objects + functies.
   BELANGRIJK: de functies zijn standalone (geen `this`) zodat ze ook
   gedestructureerd gebruikt kunnen worden: const { voteOf } = Raads. */
import type { Lid, Stem, Voorstel } from "@/types";
import { LEDEN, actiefOp, partijOp } from "@/model/leden";
import { VOORSTELLEN } from "@/model/voorstellen";

export const nf = new Intl.NumberFormat("nl-NL");

/* Stem van één lid bij één voorstel */
export function voteOf(lid: Lid, v: Voorstel): Stem {
  if (v.stemmen) return v.stemmen[lid.id] ?? "afwezig";
  if (lid.rol === "wethouder") return v.college?.standpunt ?? "afwezig";
  return v.partijStandpunt[partijOp(lid, v.datum)] ?? "afwezig";
}

/* Leden die bij dit voorstel konden stemmen: bij echte stemdata iedereen
   die op de vergaderdatum zetelde; bij gecureerde voorstellen de partijen
   met een standpunt plus het college. */
export function relevanteLeden(v: Voorstel): Lid[] {
  if (v.stemmen) return LEDEN.filter((l) => actiefOp(l, v.datum));
  const metPartij = Object.keys(v.partijStandpunt);
  return LEDEN.filter((l) => metPartij.includes(partijOp(l, v.datum)) || (l.rol === "wethouder" && v.college));
}

/* Telling van een voorstel: voor/tegen/onthouding/afwezig + aangenomen */
export function stemmenTelling(v: Voorstel) {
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

/* Verwachte stem volgens de Natuurherstelverordening-toetsing */
export function nhvVerwacht(v: Voorstel): Stem | null {
  if (v.nhv.status === "conform") return "voor";
  if (v.nhv.status === "strijdig") return "tegen";
  return null;
}

/* Score van één lid: loyaliteit aan partijlijn, aan RN-standpunt en
   aan de NHV-verwachting, over alle voorstellen heen. */
export function lidScores(lid: Lid) {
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

/* ISO-datum naar Nederlandse lange datumnotatie */
export function fmtDatum(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
}

/* Raadsperiode op vergaderdatum (Rotterdamse verkiezingen: 16 maart 2022
   en 18 maart 2026). Het dashboard focust op de laatste twee raadsperioden;
   oudere voorstellen blijven als historisch ijkpunt zichtbaar en filterbaar. */
export function raadsperiodeVan(datum: string) {
  if (datum >= "2026-03-18") return "2026-2030";
  if (datum >= "2022-03-16") return "2022-2026";
  return "2018-2022";
}

/* Namespaced verzameling — zelfde functies, handig voor imports als
   `Raads.stemmenTelling(v)`. Destructuren kan ook: de functies zijn
   standalone en gebruiken geen `this`. */
export const Raads = {
  voteOf,
  relevanteLeden,
  stemmenTelling,
  nhvVerwacht,
  lidScores,
  fmtDatum,
  raadsperiodeVan,
};
