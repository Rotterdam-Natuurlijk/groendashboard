/* Configuratie uit config.json: kleuren (THEME), bron-URL's en labels.
   Configureerbaar voor embedding (iframe-query-parameters). */
import config from "@/data/config.json";
import type { ZoekFocusSoort } from "@/types";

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

export {
  THEME, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, BOMENSPOTTER,
  ONDERWERP_NL, RAADSPERIODES, UITKOMST_FILTERS, ZOEK_SOORT_INFO,
};
