/* Meldingen (aanplant, kap, ziekte) en juridische uitspraken uit de
   JSON-databestanden, plus de afgeleide kleurcodering per meldingstype. */
import meldingen from "@/data/meldingen.json";
import uitspraken from "@/data/uitspraken.json";
import partijen from "@/data/partijen.json";
import type { Melding, Uitspraak } from "@/types";
import { THEME } from "@/model/config";

const { MELDING_LABEL, MELDING_WIJK, MELDINGEN } = meldingen as {
  MELDING_LABEL: Record<string, string>;
  MELDING_WIJK: Record<string, string>;
  MELDINGEN: Melding[];
};
const { UITSPRAKEN } = uitspraken as { UITSPRAKEN: Uitspraak[] };
const { PARTIJKLEUR, ZETELS, COALITIE } = partijen as {
  PARTIJKLEUR: Record<string, string>;
  ZETELS: Record<string, number>;
  COALITIE: string[];
};

export { MELDING_LABEL, MELDING_WIJK, MELDINGEN, UITSPRAKEN, PARTIJKLEUR, ZETELS, COALITIE };

/* Kleur per meldingstype op de kaart, afgeleid van het THEME-schema. */
export const MELDING_KLEUR: Record<string, string> = {
  geplant: THEME.voor,
  gekapt: THEME.tegen,
  ziek: "#d97706",
  kapVerleend: "#7f1d1d",
  kapAangevraagd: "#ea580c",
};
