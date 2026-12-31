import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { IconArrowTrendDown, IconChart, IconGavel, IconLeaf, IconMapPin, IconUsers2 } from "@/lib/icons";
import { BoomSmiley, boomNiveau } from "@/components/common/BoomSmiley";
import { ClickTooltip } from "@/components/common";
import { nf } from "@/model/raads";
import {
  BOMEN_REGISTER_PER_WIJK, BOMEN_TREND, GEM_KROON_PER_BOOM, INWONERS, ITREE, KROON_BRON, KROON_M2_PER_INWONER,
  KROON_OPP_M2, NHV_NULPUNT, WIJK_INFO, WIJK_INWONERS, kroonStatusKort, wijkOppHa,
} from "@/model/stedelijk";

/* ==========================================================================
   TAB: WIJK-KPI — alle kengetallen en KPI's van de geselecteerde wijk.
   Wordt in BomenTab gerenderd onder de wijkkaart zodra een wijk is geselecteerd.
   ========================================================================== */
/* Mini-trendlijn: vonklijn over 2021-2025 met vertikale stippellijn op het
   NHV-nulpunt (ingangdatum 18 augustus 2024 = jaar 2024). */
function MiniTrend({ punten, jaren, nulpuntIdx, kleur = "#059669" }: { punten: number[]; jaren: string[]; nulpuntIdx: number; kleur?: string }) {
  const w = 132, h = 64, padL = 6, padR = 26, padT = 10, padB = 16;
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
  const delta = (punten[punten.length - 1] - v0) / Math.abs(v0) * 100;
  const deltaStr = Math.abs(delta) < 0.05 ? "0%" : (delta > 0 ? "+" : "−") + Math.abs(delta).toFixed(1).replace(".", ",") + "%";
  const fmt = (v: number) => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + "k" : String(Math.round(v)));
  return (
    <svg viewBox={"0 0 " + w + " " + h} preserveAspectRatio="none" className="h-24 w-full" role="img" aria-label="Mini-trend vanaf NHV-nulpunt met assen">
      {/* Y-as */}
      <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      <text x={padL + 1} y={midY + 2.5} textAnchor="start" fontSize="5.6" fill="#475569">0%</text>
      {/* nulpunt = 0% */}
      <line x1={padL} y1={midY} x2={w - padR} y2={midY} stroke="#e2e8f0" strokeWidth="1" />
      {/* X-as */}
      <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      {jaren.map((j, i) => (
        <text key={j} x={padL + i * step} y={h - 2} textAnchor="middle" fontSize="5.6" fill="#475569">{j}</text>
      ))}
      {/* NHV-nulpunt = startpunt */}
      <line x1={nx} y1={padT} x2={nx} y2={h - padB} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
      {/* trendlijn */}
      <path d={lijn} fill="none" stroke={kleur} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={xy[0][0]} cy={xy[0][1]} r="2.2" fill="#475569" />
      <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="2.4" fill={kleur} />
      <text x={w - padR + 4} y={xy[xy.length - 1][1] + 2.5} textAnchor="start" fontSize="7" fontWeight="bold" fill={kleur}>{deltaStr}</text>
    </svg>
  );
}

/* Absolute trendlijn voor het bomenaantal — zelfde principe als de grafiek
   "Bomenbestand: geplant, kapvergunningen en bomen in beheer" in BomenTab:
   absolute tellingen per jaar, trend start bij het NHV-nulpunt (2024). */
function AantalTrend({ punten, jaren, nulpuntIdx, kleur = "#059669" }: { punten: number[]; jaren: string[]; nulpuntIdx: number; kleur?: string }) {
  const w = 132, h = 64, padL = 6, padR = 34, padT = 10, padB = 16;
  const min = Math.min(...punten), max = Math.max(...punten);
  const span = Math.max(max - min, 1);
  const yVan = (v: number) => Math.max(padT + 3, Math.min(h - padB - 3, padT + (h - padB) - ((v - min) / span) * (h - padT - padB)));
  const step = (w - padL - padR) / (punten.length - 1);
  const xy = punten.map((v, i) => [Math.max(padL, Math.min(w - padR, padL + i * step)), yVan(v)] as [number, number]);
  const lijn = xy.map((p, i) => (i === 0 ? "M" : "L") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const nx = padL + nulpuntIdx * step;
  return (
    <svg viewBox={"0 0 " + w + " " + h} preserveAspectRatio="none" className="h-24 w-full" role="img" aria-label="Trend bomenaantal vanaf NHV-nulpunt (absolute tellingen)">
      {/* Y-as met absolute aantallen */}
      <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      <text x={w - padR + 4} y={padT + 5} textAnchor="start" fontSize="5.6" fill="#475569">{nf.format(max)}</text>
      <text x={w - padR + 4} y={h - padB - 2} textAnchor="start" fontSize="5.6" fill="#475569">{nf.format(min)}</text>
      {/* X-as */}
      <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#cbd5e1" strokeWidth="1" />
      {jaren.map((j, i) => (
        <text key={j} x={padL + i * step} y={h - 4} textAnchor="middle" fontSize="5.6" fill="#475569">{j}</text>
      ))}
      {/* NHV-nulpunt = startpunt telling */}
      <line x1={nx} y1={padT} x2={nx} y2={h - padB} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
      {/* trendlijn met absolute bomenaantallen */}
      <path d={lijn} fill="none" stroke={kleur} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={xy[0][0]} cy={xy[0][1]} r="2.2" fill="#475569" />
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
  const kaartKleur = info.pct >= 30 ? "#15803d" : info.pct >= 20 ? "#D7DE00" : info.pct >= 10 ? "#F36A20" : "#dc2626";
  const kaartStijl = { backgroundColor: kaartKleur + "1a", borderColor: kaartKleur } as React.CSSProperties;
  const oppHa = wijkOppHa(wijkKey);
  const pctStr = String(info.pct).replace(".", ",");
  const perInwStr = perInwoner ? perInwoner.toFixed(1).replace(".", ",") : null;
  const bomenStr = bomenPerInwoner ? bomenPerInwoner.toFixed(2).replace(".", ",") : null;
  /* aanvullende wijk-KPI's (schattingen op basis van kroonoppervlakte + i-Tree/EuroTrees) */
  const aantalBomen = Math.round(kroonM2 / GEM_KROON_PER_BOOM);
  const registerN = BOMEN_REGISTER_PER_WIJK[wijkKey] ?? 0;
  const saldoN = info.mutatie ? parseInt((info.mutatie.match(/[+-]\d+/)?.[0] ?? "0"), 10) : null;
  const waterJrL = Math.round(kroonM2 * ITREE.waterLPerM2);
  const luchtJrKg = Math.round((kroonM2 * ITREE.luchtGPerM2) / 1000);
  const eurJr = Math.round(kroonM2 * ITREE.eurPerM2);
  const co2JrKg = Math.round(kroonM2 * ITREE.co2KgPerM2);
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
            <ClickTooltip className="flex-1 h-full" inhoud={
                <div className="max-w-xs space-y-1"><p className="text-sm font-bold text-slate-800">Hoe groen is jouw wijk?</p><p className="text-xs text-slate-600">We vergelijken de hoeveelheid boomkronen in jouw wijk met de norm uit de NHV. Deze norm gaat uit van minimaal 30% boomkroonbedekking in woonbuurten (artikel 8).</p><p className="text-xs text-slate-600">Boomkroonbedekking betekent: het deel van een gebied dat onder de kruinen van bomen ligt.</p><p className="text-xs text-slate-600">De boom laat zien hoe jouw wijk ervoor staat:</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Kale boom:</strong> minder dan 10% boomkroonbedekking.</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Boom met weinig blaadjes:</strong> 10 tot 20%.</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Halfvolle boom:</strong> 20 tot 30%.</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Volle boom:</strong> 30% of meer.</p></div>
              }
            >
              <Card className="p-4 h-full w-full" style={kaartStijl}>
              <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-1.5 whitespace-nowrap text-sm font-bold uppercase tracking-wide text-slate-900"><IconMapPin className="h-4 w-4" />Status wijkgebied</div><BoomSmiley niveau={boomNiveau(info.pct)} className="h-28 w-28 shrink-0" /></div>
              <div className="mt-2">{info.pct >= 30 ? <Badge className="bg-emerald-100 text-emerald-800 text-sm px-3 py-0.5">voldoet aan 30%-norm</Badge> : info.pct >= 20 ? <Badge className="bg-[#D7DE00]/25 text-[#6b7200] text-sm px-3 py-0.5">vergroeningsopgave</Badge> : info.pct >= 10 ? <Badge className="bg-[#F36A20]/10 text-[#c2410c] text-sm px-3 py-0.5">vergroeningsopgave</Badge> : <Badge className="bg-[#dc2626]/10 text-[#dc2626] text-sm px-3 py-0.5">vergroeningsopgave</Badge>}</div>
                          </Card>
            </ClickTooltip>
            <Card className="p-4 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-900"><IconUsers2 className="h-4 w-4" />Inwoners</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(inwoners)}</div>
              <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconUsers2 className="h-3.5 w-3.5" /> CBS-wijk {wijkKey}</div>
            </Card>
          </div>
          <ClickTooltip className="h-full" inhoud={
              <div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte in de wijk</p><p className="text-xs text-slate-600">Hier zie je hoeveel ruimte de boomkruinen in jouw wijk innemen. De totale oppervlakte staat in hectare (ha).</p><p className="text-xs text-slate-600">De NHV-norm voor woonbuurten is minimaal 30% boomkroonbedekking.</p><p className="text-xs text-slate-600">Zo lees je de score:</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Voldoende:</strong> 30% of meer.</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Matig:</strong> 20 tot 30%.</p><p className="text-xs text-slate-600">• <strong className="font-semibold text-slate-800">Onvoldoende:</strong> minder dan 20%.</p><p className="text-xs text-slate-500">Startpunt: {NHV_NULPUNT.datum}. Vanaf deze datum meten we de veranderingen.</p>{!info.mutatie && (<p className="text-xs font-medium text-amber-600">Let op: de trendlijn is hier een schatting — geen wijkmutatie bekend, geschaald op de gemeentelijke trend sinds het NHV-nulpunt.</p>)}</div>
            }
            >
            <Card className="p-4 h-full w-full bg-white border-slate-200" style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}>
              <div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="pr-1 flex items-center gap-1.5 text-xs font-bold uppercase leading-snug tracking-wide text-slate-900"><IconLeaf className="h-4 w-4" />Boomkroonoppervlakte in de wijk</div>
                    
                  </div>
                  <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{nf.format(info.ha)} <span className="text-xl font-semibold text-slate-400">ha</span> <span className="text-xl font-bold text-emerald-700">· {pctStr}%</span></div>
                  <div className="mt-1 text-xs font-medium text-slate-500">{pctStr}% bedekking · wijkoppervlak {nf.format(oppHa)} ha</div>
                  {perInwStr && (
                    <div className={"mt-0.5 text-xs font-medium leading-snug " + (perInwoner! >= gem ? "text-emerald-600" : "text-red-600")}>{perInwStr} m² boomkroon per wijkbewoner · {perInwoner! >= gem ? "boven" : "onder"} het Rotterdamse gemiddelde van {KROON_M2_PER_INWONER} m²</div>
                  )}
                  <div className="mt-0.5 text-xs font-medium leading-snug text-slate-500">Score: <span className="font-semibold">{scoreLabel}</span></div>
                  <div className="text-xs font-medium leading-snug text-slate-500">Doel/richting: doel 30% (NHV art. 8)</div>
                </div>
                <div className="mt-auto w-full pt-2">
                  <MiniTrend punten={kroonTrend} jaren={jarenTrend} nulpuntIdx={nulpuntIdx} />
                </div>
              </div>
            </Card>
            </ClickTooltip>
                        <ClickTooltip className="h-full" inhoud={
              <div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">Aantal bomen in de wijk</p><p className="text-xs text-slate-600"><strong className="font-semibold text-slate-800">Totaal aantal bomen.</strong> Dit is het totaal van alle bomen in de wijk, ook op particulier terrein. We berekenen dit aan de hand van de totale oppervlakte van de boomkruinen. Daarbij gaan we uit van een gemiddelde boomkroon van ongeveer {GEM_KROON_PER_BOOM} m² per boom.</p><p className="text-xs text-slate-600"><strong className="font-semibold text-slate-800">Bomen in beheer van de gemeente.</strong> Dit is het aantal bomen dat bij de gemeente Rotterdam geregistreerd staat als aanwezig. Bomen op particulier terrein zijn hierin niet opgenomen.</p><p className="text-xs text-slate-600"><strong className="font-semibold text-slate-800">Saldo: bomen erbij of eraf.</strong> Dit is het verschil tussen het aantal geplante en gekapte bomen. Als de gemeente geen cijfers per wijk heeft, is het saldo voor die wijk niet bekend. De trendlijn laat de ontwikkeling zien tussen 2024 en de laatst gepubliceerde cijfers.</p><p className="text-xs text-slate-600"><strong className="font-semibold text-slate-800">Bomen per wijkbewoner.</strong> Dit is het aantal bomen per inwoner. We delen het berekende aantal bomen in de wijk door het aantal inwoners.</p>{!info.mutatie && (<p className="text-xs font-medium text-amber-600">Let op: voor deze wijk is geen wijksaldo gepubliceerd — saldo en trend tonen "onbekend".</p>)}</div>
            }
            >
            <Card className="p-4 h-full w-full bg-white border-slate-200" style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}>
              <div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="pr-1 flex items-center gap-1.5 text-xs font-bold uppercase leading-snug tracking-wide text-slate-900"><IconChart className="h-4 w-4" />Aantal Bomen in de wijk</div>
                    
                  </div>
                  <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{nf.format(aantalBomen)} <span className="text-xl font-semibold text-slate-400">bomen</span></div>
                  {bomenStr && (
                    <div className="mt-1 text-sm font-bold leading-snug text-slate-800">bomen per wijkbewoner: <span className="font-extrabold text-emerald-700">{bomenStr}</span></div>
                  )}
                  <div className="mt-1 text-sm font-bold leading-snug text-slate-800">In beheer bij gemeente: <span className="font-extrabold text-emerald-700">{nf.format(registerN)}</span></div>
                  <div className="mt-1 text-sm font-bold leading-snug text-slate-800">Saldo (aanplant − kap): <span className={"font-extrabold " + (!info.mutatie ? "text-slate-500 font-bold" : (info.mutatie.startsWith("-") ? "text-red-600" : "text-emerald-700"))}>{info.mutatie ?? "onbekend"}</span></div>
                  <div className="mt-0.5 text-xs font-medium leading-snug text-slate-500">Score: <span className={"font-semibold " + (saldoN === null || saldoN < 0 ? "text-red-600" : "text-emerald-700")}>{saldoN === null || saldoN < 0 ? "onvoldoende" : "voldoende"}</span></div>
                  <div className="text-xs font-medium leading-snug text-slate-500">Doel/richting: geen nettoverlies</div>
                </div>
                <div className="mt-auto w-full pt-2">
                  {saldoN !== null ? (<AantalTrend punten={[registerN - saldoN, registerN]} jaren={["2024", "2025"]} nulpuntIdx={0} />) : (<div className="text-xs font-medium text-slate-500">Trend: onbekend (geen wijksaldo)</div>)}
                </div>
              </div>
            </Card>
            </ClickTooltip>
            
          </div>
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Dit leveren de bomen in de wijk op</div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {(
              [
                
                
                
                { icon: <IconLeaf className="h-4 w-4" />, titel: "Schaduw", waarde: nf.format(Math.round(kroonM2 / 100) / 100) + " ha", doel: "meer kroon = meer schaduw/koeling", trend: benefitsWijkTrend(1), uitleg: <><p className="text-xs text-slate-600">De boomkruinen zorgen voor schaduw. Hier zie je hoeveel vierkante meter aan boomkruinen er in jouw wijk is. Dit is het gemeten oppervlak van de boomkruinen (<a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Klimaateffectatlas, april 2025</a>).</p></>},
                { icon: <IconLeaf className="h-4 w-4" />, titel: "Luchtzuivering", waarde: nf.format(Math.round(luchtJrKg / 100) / 10) + " ton/jr", doel: "hoger is beter", trend: benefitsWijkTrend(ITREE.luchtGPerM2 / 1000), uitleg: <><p className="text-xs text-slate-600">Bomen helpen de lucht schoner te maken. Hun bladeren vangen onder andere fijnstof op en nemen schadelijke stoffen uit de lucht op.</p><p className="text-xs text-slate-600">Hier zie je hoeveel luchtvervuiling de boomkruinen in jouw wijk per jaar uit de lucht halen. De berekening is gebaseerd op het aantal vierkante meters boomkroon en een gemiddelde luchtzuivering van {String(ITREE.luchtGPerM2).replace(".", ",")} gram per m² per jaar (<a href="https://www.platform-itree-nederland.nl/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree NL</a>).</p></>},
                { icon: <IconChart className="h-4 w-4" />, titel: "Waterafvang", waarde: nf.format(Math.round(waterJrL / 100) / 100) + " m³/jr", doel: "hoger is beter", trend: benefitsWijkTrend(ITREE.waterLPerM2), uitleg: <><p className="text-xs text-slate-600">Bomen vangen regenwater op met hun bladeren en takken. Een deel van het regenwater verdampt daardoor voordat het de grond bereikt.</p><p className="text-xs text-slate-600">Hier zie je hoeveel regenwater de boomkruinen in jouw wijk per jaar opvangen. De berekening is gebaseerd op het aantal vierkante meters boomkroon en gemiddeld {String(ITREE.waterLPerM2).replace(".", ",")} liter water per m² per jaar (<a href="https://www.platform-itree-nederland.nl/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree NL</a>).</p></>},
                { icon: <IconGavel className="h-4 w-4" />, titel: "Boombaten", waarde: "€ " + nf.format(eurJr) + "/jr", doel: "hoger is meer ecosysteemdienst", trend: benefitsWijkTrend(ITREE.eurPerM2), uitleg: <><p className="text-xs text-slate-600">Bomen leveren allerlei voordelen op voor mens en natuur. Deze voordelen noemen we ecosysteemdiensten. Denk aan schaduw en verkoeling, het opvangen van regenwater en het schoner maken van de lucht.</p><p className="text-xs text-slate-600">Hier zie je hoeveel deze ecosysteemdiensten naar schatting per jaar waard zijn voor jouw wijk. De berekening is gebaseerd op de totale oppervlakte van de boomkruinen en een gemiddelde waarde van € {String(ITREE.eurPerM2).replace(".", ",")} per m² per jaar (<a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees</a>).</p></>},
                { icon: <IconArrowTrendDown className="h-4 w-4" />, titel: "CO₂-vastlegging", waarde: nf.format(Math.round(co2JrKg / 100) / 10) + " ton/jr", doel: "elk jaar positief", trend: benefitsWijkTrend(ITREE.co2KgPerM2), uitleg: <><p className="text-xs text-slate-600">Bomen nemen CO₂ op uit de lucht en slaan deze op in hun hout, takken en wortels. Zo helpen ze de hoeveelheid CO₂ in de lucht te verminderen.</p><p className="text-xs text-slate-600">Hier zie je hoeveel CO₂ de bomen in jouw wijk naar schatting per jaar vastleggen. De berekening is gebaseerd op de totale oppervlakte van de boomkruinen en gemiddeld {String(ITREE.co2KgPerM2).replace(".", ",")} kg CO₂ per m² per jaar (<a href="https://www.platform-itree-nederland.nl/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree NL</a>).</p></>},
              ] as { icon: ReactNode; titel: string; waarde: string; doel: string; trend: number[]; uitleg: ReactNode }[]
            ).map((k) => (
                            <ClickTooltip key={k.titel} inhoud={
                <div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">{k.titel}</p>{k.uitleg}</div>
              }
              >
                <Card className="p-4 h-full w-full bg-emerald-50 border-emerald-200" style={{ backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" }}>
                  <div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="pr-1 flex items-center gap-1.5 text-xs font-bold uppercase leading-snug tracking-wide text-slate-900">{k.icon}{k.titel}</div>
                        
                      </div>
                      <div className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">{k.waarde}</div>
                    </div>
                  </div>
                </Card>
              </ClickTooltip>
            ))}
            <div className="grid h-full grid-cols-2 content-center gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-white p-4">
            <span className="col-span-2 text-xs font-bold uppercase tracking-wide text-slate-500">Legenda</span>
            {([0, 1, 2, 3] as const).map((n) => (
              <span key={n} className="flex items-center gap-1.5 text-xs text-slate-600">
                <BoomSmiley niveau={n} className="h-7 w-7" />
                {n === 0 ? "kaal (<10%)" : n === 1 ? "paar blaadjes (10-20%)" : n === 2 ? "half vol (20-30%)" : "volle boom (≥30%)"}
              </span>
            ))}
            </div>
          </div>
          {inwoners === 0 && (
            <p className="text-sm text-slate-600">Haven- en bedrijventerreinen is virtually onbewoond: per bewoner is geen betekenisvol gemiddelde. De wijk telt wel {nf.format(info.ha)} ha boomkroon ({pctStr}% bedekking).</p>
          )}
      </div>
    </div>
  );
}
