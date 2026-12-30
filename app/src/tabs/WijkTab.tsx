import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { IconChart, IconLeaf, IconMapPin, IconUsers2 } from "@/lib/icons";
import { BoomSmiley, boomNiveau } from "@/components/common/BoomSmiley";
import { ClickTooltip } from "@/components/common";
import { nf } from "@/model/raads";
import {
  BOMEN_TREND, GEM_KROON_PER_BOOM, INWONERS, ITREE, KROON_M2_PER_INWONER,
  KROON_OPP_M2, NHV_NULPUNT, WIJK_INFO, WIJK_INWONERS, kroonStatusKort, wijkOppHa,
} from "@/model/stedelijk";

/* ==========================================================================
   TAB: WIJK-KPI — alle kengetallen en KPI's van de geselecteerde wijk.
   Wordt in BomenTab gerenderd onder de wijkkaart zodra een wijk is geselecteerd.
   ========================================================================== */
/* Mini-trendlijn: vonklijn over 2021-2025 met vertikale stippellijn op het
   NHV-nulpunt (ingangdatum 18 augustus 2024 = jaar 2024). */
function MiniTrend({ punten, jaren, nulpuntIdx, kleur = "#059669" }: { punten: number[]; jaren: string[]; nulpuntIdx: number; kleur?: string }) {
  const w = 132, h = 48, padL = 6, padR = 26, padT = 8, padB = 12;
  const min = Math.min(...punten), max = Math.max(...punten);
  // Vaste referentie-schaal t.o.v. het NHV-nulpunt: ±2% = halve plothoogte.
  // Daardoor hangt de helling af van toe-/afname: RICHTING (omhoog/omlaag)
  // én MATE (stiler bij kleine verandering, steiler bij grote).
  const v0 = Math.abs(punten[0]) > 0 ? punten[0] : 1;
  const ref = 0.02;
  const midY = (padT + (h - padB)) / 2;
  const half = (h - padT - padB) / 2;
  const clamp = (x: number) => Math.max(-1, Math.min(1, x));
  const step = (w - padL - padR) / (punten.length - 1);
  const xy = punten.map((v, i) => [padL + i * step, midY - clamp((v - v0) / (Math.abs(v0) * ref)) * half] as [number, number]);
  const lijn = xy.map((p, i) => (i === 0 ? "M" : "L") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const nx = padL + nulpuntIdx * step;
  const fmt = (v: number) => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + "k" : String(Math.round(v)));
  return (
    <svg viewBox={"0 0 " + w + " " + h} preserveAspectRatio="none" className="h-14 w-full" role="img" aria-label="Mini-trend vanaf NHV-nulpunt met assen">
      {/* Y-as */}
      <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      <text x={w - padR + 4} y={padT + 4} textAnchor="start" fontSize="6.5" fill="#64748b">+2%</text>
      <text x={w - padR + 4} y={h - padB} textAnchor="start" fontSize="6.5" fill="#64748b">−2%</text>
      {/* nulpunt = 0% */}
      <line x1={padL} y1={midY} x2={w - padR} y2={midY} stroke="#e2e8f0" strokeWidth="1" />
      {/* X-as */}
      <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      {jaren.map((j, i) => (
        <text key={j} x={padL + i * step} y={h - 2} textAnchor="middle" fontSize="6.5" fill="#64748b">{j}</text>
      ))}
      {/* NHV-nulpunt = startpunt */}
      <line x1={nx} y1={padT} x2={nx} y2={h - padB} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
      {/* trendlijn */}
      <path d={lijn} fill="none" stroke={kleur} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={xy[0][0]} cy={xy[0][1]} r="2.2" fill="#94a3b8" />
      <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="2.4" fill={kleur} />
    </svg>
  );
}

export default function WijkTab({ wijkKey }: { wijkKey: string; onWijkChange?: (key: string) => void }) {
  const info = WIJK_INFO[wijkKey] ?? WIJK_INFO["01"];
  const inwoners = WIJK_INWONERS[wijkKey] ?? 0;
  const kroonM2 = info.ha * 10000;
  const perInwoner = inwoners > 0 ? kroonM2 / inwoners : null;
  const bomenPerInwoner = perInwoner && perInwoner > 0 ? perInwoner / GEM_KROON_PER_BOOM : null;
  const gem = KROON_OPP_M2 / INWONERS;
  const status = kroonStatusKort(info.pct);
  const oppHa = wijkOppHa(wijkKey);
  const pctStr = String(info.pct).replace(".", ",");
  const perInwStr = perInwoner ? perInwoner.toFixed(1).replace(".", ",") : null;
  const bomenStr = bomenPerInwoner ? bomenPerInwoner.toFixed(2).replace(".", ",") : null;
  /* aanvullende wijk-KPI's (schattingen op basis van kroonoppervlakte + i-Tree/EuroTrees) */
  const aantalBomen = Math.round(kroonM2 / GEM_KROON_PER_BOOM);
  const waterJrL = Math.round(kroonM2 * ITREE.waterLPerM2);
  const luchtJrKg = Math.round((kroonM2 * ITREE.luchtGPerM2) / 1000);
  const eurJr = Math.round(kroonM2 * ITREE.eurPerM2);
  const co2JrKg = Math.round(kroonM2 * ITREE.co2KgPerM2);
  const co2VoorraadKg = Math.round(co2JrKg * 50); /* voorraad bij 50-jarige boom (schatting) */
  /* trend start bij de ingangsdatum van de NHV (18-08-2024 = nulpunt) */
  const trendJaren = BOMEN_TREND.filter((b) => b.jaar >= "2024");
  const jarenTrend = trendJaren.map((b) => b.jaar);
  const balansTrend = trendJaren.map((b) => (b.geplant ?? 0) - (b.gekapt ?? 0));
  const standTrend = trendJaren.map((b) => b.stand);
  const nulpuntIdx = 0; /* NHV-nulpunt 18-08-2024 is het startpunt van de trend */
  /* per-wijk trend: bij wijkmutatie (bomenbalans) nulpunt 2024 = huidig minus mutatie;
     anders proportionele groei van het gemeentelijk bomenbestand sinds NHV-nulpunt */
  const mutM = info.mutatie ? (parseFloat((info.mutatie.match(/[+-]\d+/)?.[0] ?? "0").replace(",", ".")) * GEM_KROON_PER_BOOM) : 0;
  const stand25 = standTrend[standTrend.length - 1];
  const stand24 = standTrend[0];
  const kroonWijkTrend = mutM !== 0
    ? [kroonM2 - mutM, kroonM2]
    : standTrend.map((s) => kroonM2 * (s / stand25));
  const kroonTrend = kroonWijkTrend.map((m2) => (m2 / (oppHa * 10000)) * 100);
  const bomenWijkTrend = kroonWijkTrend.map((m2) => Math.round(m2 / GEM_KROON_PER_BOOM));
  const benefitsWijkTrend = (perM2: number) => kroonWijkTrend.map((m2) => Math.round(m2 * perM2));
    const scoreNiveau: 0 | 2 | 3 = info.pct >= 30 ? 3 : info.pct >= 20 ? 2 : 0;
  const scoreLabel = info.pct >= 30 ? "voldoende (≥30% NHV-norm)" : info.pct >= 20 ? "matig (20–30%)" : "onvoldoende (<20%)";

  return (
    <div className="space-y-4">
      <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold">
            <IconMapPin className="h-5 w-5 text-emerald-700" /> {info.naam}

            
      </h3>
      <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                        
            <div className="flex flex-col gap-4">
            <Card className="p-4 flex-1">
              <div className="flex items-center justify-between gap-2"><div className="text-xs font-medium uppercase tracking-wide text-slate-500">NHV-status boomkroon</div><BoomSmiley niveau={boomNiveau(info.pct)} className="h-9 w-9 shrink-0" /></div>
              <div className="mt-2"><Badge className={status.kleur}>{status.label}</Badge></div>
              <div className="mt-1 text-xs font-medium text-slate-500">3-30-300-vuistregel: 30% in woonbuurten</div>
            </Card>
            <Card className="p-4 flex-1">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Inwoners</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(inwoners)}</div>
              <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconUsers2 className="h-3.5 w-3.5" /> CBS-wijk {wijkKey}</div>
            </Card>
          </div>