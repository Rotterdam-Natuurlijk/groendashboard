/* ==========================================================================
   GEDEELDE TYPES — het enige importpunt voor alle gedeelde vormen.
   Dit bestand importeert zelf niets (behalve React-types waar nodig),
   zodat het de "dependency firewall" is die circulaire imports voorkomt.
   ========================================================================== */

/* --- Stemgedrag ------------------------------------------------------- */
export type Stem = "voor" | "tegen" | "onthouding" | "afwezig";

export interface Lid {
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

export interface Voorstel {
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

/* --- Juridische uitspraken --------------------------------------------- */
export type Uitkomst = "wel" | "deels" | "niet" | "nvt";

export interface Uitspraak {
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

/* --- Meldingen (bomenkaart) -------------------------------------------- */
export interface Melding {
  id: string;
  datum: string;
  type: "geplant" | "gekapt" | "ziek" | "kapVerleend" | "kapAangevraagd" | "nieuw2026" | "kapUitgevoerd" | "bomendepot";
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

/* --- Live ArcGIS-data --------------------------------------------------- */
export type LiveKapPunt = {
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

export type LiveNieuwPunt = {
  id: string;
  soort: string;
  jaar: number;
  kx: number;
  ky: number;
};

export type LiveData = {
  bomen: number | null;
  kap: LiveKapPunt[];
  verleend: number;
  aangevraagd: number;
  verwijderen: number;
  snoei: number;
  nieuw2026: LiveNieuwPunt[];
};

/* --- Zoeken -------------------------------------------------------------- */
export type ZoekFocusSoort = "lid" | "voorstel" | "uitspraak" | "melding";
export type ZoekFocus = { soort: ZoekFocusSoort; id: string };
export type ZoekResultaat = { soort: ZoekFocusSoort; id: string; titel: string; sub: string };

/* --- Data-vormen uit JSON (voor de getypeerde casts in model/) ---------- */
export type BomenTrendPunt = { jaar: string; geplant: number | null; gekapt: number | null; stand: number };
export type KroonPerType = { label: string; ha: number; deel: number };
export type KroonPerWijk = { wijk: string; pct: number; ha: number };
export type WijkInfo = Record<string, { naam: string; pct: number; ha: number; opp: string; mutatie?: string }>;
export type AanplantRegel = { jaar: number; n: number; ha: number };
export type BoomGroeiPunt = { leeftijd: number; m2: number };
export type WijkLabel = { key: string; x: number; y: number; naam: string; pct: string; fs: number; groot: boolean };
export type WijkPad = { key: string; d: string };
export type MonumentaleBoom = {
  id: string; naam: string; metingen: string; monumentaal: string;
  vastgelegdeCo2Kg: number; waterJrL: number; co2JrKg: number;
  luchtJrG: number; eurJr: number; link: string;
};
export type VerplichtKlasse = { n: number; dMin: number; dMax: number; naam: string; label: string };
