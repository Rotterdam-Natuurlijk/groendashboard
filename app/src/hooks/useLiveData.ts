import { useEffect, useState } from "react";
import type { LiveData, LiveKapPunt, LiveNieuwPunt } from "@/types";
import { LIVE_BOMEN_URL, LIVE_KAP_URL, LIVE_NIEUW_URL, KAP_SVG } from "@/model/live";

/* ==========================================================================
   HOOK: LIVE DATA — bomenregister en kapvergunningenregister direct bij de
   gemeente ophalen (ArcGIS). Bij falen blijft de momentopname staan.
   ========================================================================== */
export function useLiveData() {
  const [live, setLive] = useState<LiveData | null>(null);
  const [liveOk, setLiveOk] = useState(false);
  const [laden, setLaden] = useState(true);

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
        let nieuw2026: LiveNieuwPunt[] = [];
        try {
          const nieuwJson = await (await fetch(LIVE_NIEUW_URL)).json();
          const nFeatures: { attributes?: Record<string, unknown>; geometry?: { x: number; y: number } }[] = nieuwJson.features || [];
          nieuw2026 = nFeatures.map((f) => {
            const a = (f.attributes || {}) as Record<string, unknown>;
            const g = (f.geometry || { x: 0, y: 0 }) as { x: number; y: number };
            return {
              id: "NIEUW-" + String(a.ELEMENTNUMMER ?? g.x + "-" + g.y),
              soort: String(a.BOOMSORTIMENT_NEDERLANDS || "onbekende soort"),
              jaar: Number(a.AANLEGJAAR || 2026),
              kx: KAP_SVG.ax * g.x + KAP_SVG.bx * g.y + KAP_SVG.cx,
              ky: KAP_SVG.ay * g.x + KAP_SVG.by * g.y + KAP_SVG.cy,
            };
          });
        } catch { /* aanplant 2026 blijft leeg */ }
        if (!actief) return;
        setLive({
          bomen,
          kap,
          nieuw2026,
          verleend: kap.filter((i) => i.status === "verleend").length,
          aangevraagd: kap.filter((i) => i.status === "aangevraagd").length,
          verwijderen: kap.filter((i) => i.maatregel === "Boom verwijderen").length,
          snoei: kap.length - kap.filter((i) => i.maatregel === "Boom verwijderen").length,
        });
        setLiveOk(true);
      } catch {
        /* momentopname blijft staan */
      } finally {
        if (actief) setLaden(false);
      }
    })();
    return () => {
      actief = false;
    };
  }, []);

  return { live, liveOk, laden };
}
