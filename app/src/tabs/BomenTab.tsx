import { useEffect, useMemo, useState } from "react";
import { IconArrowTrendDown, IconArrowTrendUp, IconChart, IconCheck, IconClock, IconEye, IconGavel, IconLeaf, IconMapPin, IconUsers2, IconXmark } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClickTooltip, IcoonInfo } from "@/components/common";
import { KaartTip, MeldingenKaart, WijkTipInhoud } from "@/components/kaart/MeldingenKaart";
import { useCountUp } from "@/hooks/useCountUp";
import { useLiveData } from "@/hooks/useLiveData";
import { SkeletonBadge, SkeletonList, SkeletonMap } from "@/components/common/Skeleton";
import type { Melding, ZoekFocus } from "@/types";
import { THEME, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER } from "@/model/config";
import { nf } from "@/model/raads";
import {
  BOMEN_TREND, NETTO_TOENAME_2025, NHV_NULPUNT, BOMEN_KAP_2025,
  BOMEN_TOTAAL_INCL_BOS, INWONERS, KROON_OPP_M2, KROON_OPP_HA,
  KROON_PCT_GEMEENTE, KROON_BRON, KROON_M2_PER_INWONER,
  KROON_PER_TYPE, KROON_PER_WIJK, WIJK_INFO,
  GEM_KROON_PER_BOOM, BOMEN_REGISTER, LIVE_SNAPSHOT, KAP_2026_REG,
  AANPLANT_REG, AANPLANT_5JAAR, ITREE, PARKHAVEN,
  KROON_PCT_STED, KROON_KM2_STED, WIJK_TABEL, kroonStatusKort,
  WIJK_VIEWBOX, WIJK_LABELS, WIJK_PADEN, STADSDEEL_KLEUR,
} from "@/model/stedelijk";
import { LIVE_KAP_KAART, LIVE_KAP_MINI } from "@/model/live";
import { MELDING_KLEUR, MELDING_VORM, MELDINGEN, MELDING_LABEL } from "@/model/meldingen";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import WijkTab from "@/tabs/WijkTab";

/* Kleur van een wijk op de kroonkaart naar aanleiding van het percentage */
function kroonKleur(pct: number) {
  if (pct >= 30) return "#15803d";
  if (pct >= 20) return "#D7DE00"; /* 20-30% geel */
  if (pct >= 10) return "#F36A20"; /* 10-20% oranje-rood */
  return "#dc2626"; /* rood */
}

function kroonStatusTekst(pct: number, key: string) {
  if (key === "HAV") return "Haven- en bedrijventerrein: de 30%-norm voor woonbuurten geldt hier niet, en dit gebied valt grotendeels buiten de officiële stedelijke ecosysteemgebieden van de NHV.";
  if (pct >= 30) return "Voldoende: voldoet aan de NHV-norm van 30% boomkroonbedekking in woonbuurten (NHV, art. 8).";
  if (pct >= 20) return "Matig: ruim boven het Rotterdamse gemiddelde van 10%, maar nog onder de 30%-norm voor woonbuurten.";
  if (pct >= 10) return "Onvoldoende: duidelijk onder de 30%-norm voor woonbuurten, een vergroeningsopgave.";
  return "Grote vergroeningsopgave: ver ver onder de 30%-norm voor woonbuurten.";
}

/* ==========================================================================
   TAB: BOMEN & GROEN — kroonoppervlakte, balansen, kaarten, live data
   ========================================================================== */
export default function BomenTab({ focus, onFocusHandled, onOpenParkhaven, onOpenNHV }: { focus: ZoekFocus | null; onFocusHandled: () => void; onOpenParkhaven: () => void; onOpenNHV: () => void }) {
  const [view, setView] = useState<"kaart" | "lijst" | "gemeente">("kaart");
  const [selMelding, setSelMelding] = useState<string | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);
  const [bomenbestandUitlegOpen, setBomenbestandUitlegOpen] = useState(false);
  const [selWijk, setSelWijk] = useState<string | null>(null);
  const bomenteller = useCountUp(NHV_NULPUNT.nettoSinds);
  const [batenUitlegOpen, setBatenUitlegOpen] = useState(false);
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [wijkTip, setWijkTip] = useState<{ x: number; y: number } | null>(null);
  const [kaartTypes, setKaartTypes] = useState<Record<string, boolean>>({ geplant: true, gekapt: true, ziek: true, kapVerleend: true, kapAangevraagd: true });
  const [kaartCat, setKaartCat] = useState<Record<string, boolean>>({ kapAangevraagd: true, kapVerleend: true, nieuw2026: true, kapUitgevoerd: true, bomendepot: true });
  const [kaartGeladen, setKaartGeladen] = useState(false);
  const countUp = useCountUp(KROON_OPP_M2);

  /* Zoekresultaat uit de globale zoekbalk openen (melding op de kaart tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "melding") {
      const melding = MELDINGEN.find((m) => m.id === focus.id);
      if (melding) {
        setKaartTypes((t) => ({ ...t, [melding.type]: true }));
        setSelMelding(focus.id);
        setView("kaart");
      }
      onFocusHandled();
    }
  }, [focus]);

  /* LIVE: bomenregister en kapvergunningenregister direct bij de gemeente ophalen.
     laden = fetch bezig (skeletons tonen); liveOk = gelukt; anders momentopname. */
  const { live, liveOk, laden } = useLiveData();

  /* Live kapvergunningen als punten op de kaart, met exacte positie */
  const livePunten: Melding[] = useMemo(
    () =>
      live
        ? live.kap.map((p) => ({
            id: p.id,
            datum: p.datum,
            type: p.status === "verleend" ? "kapVerleend" : "kapAangevraagd",
            locatie: p.soort,
            status: "kapvergunning " + p.status,
            detail: "Boom nr. " + p.boom + (p.maatregel ? " · " + p.maatregel : ""),
            bron: "Kapvergunningenregister gemeente Rotterdam (live)",
            link: LIVE_KAP_KAART,
            x: 0,
            y: 0,
            lat: 0,
            lon: 0,
            kx: p.kx,
            ky: p.ky,
          }))
        : [],
    [live]
  );

  /* Live aanplant 2026 (AANLEGJAAR=2026, AANWEZIGHEID=Aanwezig) als punten op de kaart */
  const nieuwPunten: Melding[] = useMemo(
    () =>
      live?.nieuw2026
        ? live.nieuw2026.map((p) => ({
            id: p.id,
            datum: String(p.jaar),
            type: "nieuw2026" as const,
            locatie: p.soort,
            status: "boom erbij: nieuw",
            detail: "AANLEGJAAR " + p.jaar,
            bron: "Bomenregister gemeente Rotterdam (live)",
            link: LIVE_KAP_KAART,
            x: 0, y: 0, lat: 0, lon: 0,
            kx: p.kx,
            ky: p.ky,
          }))
        : [],
    [live],
  );
  const arcgisPunten = useMemo(() => [...livePunten, ...nieuwPunten], [livePunten, nieuwPunten]);
  const zichtbarePunten = useMemo(() => arcgisPunten.filter((m) => kaartCat[m.type]), [arcgisPunten, kaartCat]);

  /* Kapvergunningen per aanvraag gegroepeerd: aantal bomen per aanvraag */
  const kapGroepen = useMemo(() => {
    if (!live) return [];
    const groepen = new Map<string, { key: string; datumMs: number; datum: string; status: string; aantal: number; soorten: string[] }>();
    for (const p of live.kap) {
      const key = p.datumMs + "-" + p.status;
      const g = groepen.get(key) || { key, datumMs: p.datumMs, datum: p.datum, status: p.status, aantal: 0, soorten: [] };
      g.aantal += 1;
      if (p.soort && p.soort !== "onbekende soort" && g.soorten.length < 3 && !g.soorten.includes(p.soort)) g.soorten.push(p.soort);
      groepen.set(key, g);
    }
    return Array.from(groepen.values()).sort((a, b) => b.datumMs - a.datumMs);
  }, [live]);

  const liveBomen = live && live.bomen != null ? live.bomen : LIVE_SNAPSHOT.bomen;
  const liveKapAantal = live ? live.kap.length : LIVE_SNAPSHOT.kapTotaal;
  const liveKapVerleend = live ? live.verleend : LIVE_SNAPSHOT.verleend;
  const liveKapAangevraagd = live ? live.aangevraagd : LIVE_SNAPSHOT.aangevraagd;
  const liveKapVerwijderen = live ? live.verwijderen : LIVE_SNAPSHOT.verwijderen;
  const liveKapSnoei = live ? live.snoei : LIVE_SNAPSHOT.snoei;
  const alleKaartMeldingen = useMemo(() => [...MELDINGEN, ...livePunten], [livePunten]);

  return (
    <div className="space-y-5">
      {/* INTRO */}
      <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
        <p className="text-lg font-bold text-slate-900">Hoe groen is Rotterdam?</p>
        <p className="text-sm text-slate-600">Ontdek de cijfers en zie wat groen voor onze stad betekent.</p>
        <p>Bomen zorgen voor schaduw, verkoeling en een gezonde, leefbare stad. Maar hoeveel bomen heeft Rotterdam eigenlijk? En hoe staat het met de bomen in jouw wijk?</p>
        <p>Ontdek het met de Bomenmonitor. Bekijk ook de <button type="button" onClick={onOpenNHV} className="font-medium text-emerald-700 underline hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">NHV-monitor</button> voor meer achtergrond en de <a href={import.meta.env.BASE_URL + "kap-calculator.html"} className="font-medium text-emerald-700 underline hover:text-emerald-800">Kap-calculator →</a> om zelf de gevolgen van geplande bomenkap in jouw wijk te berekenen.</p>
      </div>
      {/* TOTAAL-KPI's gemeente (statisch — verandert niet mee bij wijkselectie) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <IconMapPin className="h-5 w-5 text-emerald-700" /> De bomen van Rotterdam in cijfers
          </CardTitle>
        </CardHeader>
        <CardContent>
      <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">Bomenteller</p><p className="text-xs text-slate-600">Hoeveel bomen heeft Rotterdam er netto bij gekregen sinds 18 augustus 2024?</p><p className="text-xs text-slate-600">De teller laat zien hoeveel bomen de gemeente beheert en hoeveel er sinds die datum zijn bijgekomen, na aftrek van de verdwenen bomen.</p><p className="text-xs text-slate-600">De cijfers zijn gebaseerd op de jaarlijkse bomenbalansen van de gemeente Rotterdam.</p><p className="mt-2 text-xs text-slate-500">Bronnen: <a href="https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">bomenbalans 2024 (brief 30-04-2025)</a> · <a href="https://gemeenteraad.rotterdam.nl/Reports/Document/17e428db-4cd6-46ea-9483-0896c06fd18c?documentId=072599dd-7a96-4a85-999e-82ce017eb94a" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">bomenbalans 2025 (wethoudersbrief Lansink-Bastemeijer)</a></p></div>}>
        <div className="mb-4 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-4 text-center text-white">
          <div className="flex items-center justify-center gap-2 text-xl font-bold uppercase tracking-wide text-emerald-100"><IconLeaf className="h-6 w-6" />Bomenteller</div>
          <div className="mt-1 text-5xl font-extrabold tabular-nums">+{nf.format(bomenteller)} <span className="text-xl font-semibold text-emerald-100">bomen</span></div>
          <div className="mt-1 text-xs text-emerald-100">netto bomen sinds NHV ({NHV_NULPUNT.datum})</div>
        </div>
      </ClickTooltip>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">Totale boomkroonoppervlakte</p><p className="text-xs text-slate-600">Het totaal van alle boomkronen in Rotterdam (straatbomen, park- en bosbomen), gemeten met remote sensing via de <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline hover:text-emerald-800">Klimaateffectatlas</a> — Bomen per buurt (meting april 2025).</p></div>}>
        <div className="rounded-xl border border-orange-300 bg-[#F36A20]/10 p-4">
          <div className="mb-1 flex items-center gap-1.5 text-emerald-700"><IconLeaf className="h-5 w-5" /></div>
        <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} <span className="text-lg font-semibold text-slate-400">ha</span></div>
          <div className="mt-0.5 text-xs font-medium text-slate-500">totale boomkroonoppervlakte</div>
        </div>
        </ClickTooltip>
        <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-bold text-slate-800">18,0% van het stedelijk gebied is bedekt met boomkronen.</p><p className="text-xs text-slate-600">Dit betekent dat bijna één op de vijf vierkante meter in het stedelijk gebied van Rotterdam onder de kruinen van bomen ligt (circa 155 km²). Haven- en bedrijfsterreinen zijn hierbij niet meegerekend.</p></div>}>
        <div className="rounded-xl border border-orange-300 bg-[#F36A20]/10 p-4">
          <div className="mb-1 flex items-center gap-1.5 text-emerald-700"><IconMapPin className="h-5 w-5" /></div>
        <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_STED}%</div>
          <div className="mt-0.5 text-xs font-medium text-slate-500">in het hele stedelijk gebied</div>
        </div>
        </ClickTooltip>
        <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-bold text-slate-800">10,1% van het totale gemeentegebied is bedekt met boomkronen.</p><p className="text-xs text-slate-600">Dit betekent dat ongeveer één op de tien vierkante meter van Rotterdam onder de kruinen van bomen ligt. Het gaat om het hele gemeentegebied (circa 308 km²), inclusief haven- en bedrijfsterreinen.</p></div>}>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-1 flex items-center gap-1.5 text-emerald-700"><IconMapPin className="h-5 w-5" /></div>
        <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{String(KROON_PCT_GEMEENTE).replace(".", ",")}%</div>
          <div className="mt-0.5 text-xs font-medium text-slate-500">van het gemeentegebied</div>
        </div>
        </ClickTooltip>
        <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-bold text-slate-800">46,1 m² boomkroon per Rotterdammer.</p><p className="text-xs text-slate-600">Gemiddeld is er voor iedere inwoner van Rotterdam 46,1 vierkante meter aan boomkronen. Dit is berekend door de totale oppervlakte van alle boomkronen te delen door het aantal inwoners (672.565 op 1 januari 2025).</p><p className="text-xs text-slate-600">Ter vergelijking: de NHV streeft naar minimaal 30% boomkroonbedekking in woonbuurten.</p><p className="text-xs text-slate-600"><strong>Let op:</strong> dit is een gemiddelde voor heel Rotterdam. De hoeveelheid bomen verschilt sterk per wijk. Niet iedere Rotterdammer heeft dus evenveel bomen in de buurt.</p></div>}>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-1 flex items-center gap-1.5 text-emerald-700"><IconUsers2 className="h-5 w-5" /></div>
        <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{String(KROON_M2_PER_INWONER).replace(".", ",")} <span className="text-lg font-semibold text-slate-400">m²</span></div>
          <div className="mt-0.5 text-xs font-medium text-slate-500">boomkroon per Rotterdammer</div>
        </div>
        </ClickTooltip>
        <ClickTooltip inhoud={<div className="max-w-xs space-y-1"><p className="text-sm font-semibold text-slate-800">Bomen per Rotterdammer</p><p className="text-xs text-slate-600">In Rotterdam staan naar schatting 683.700 bomen. Dat zijn gemiddeld ongeveer 1 boom per inwoner. Hierbij zijn ook bomen op particulier terrein en in bosplantsoen meegeteld.</p><p className="text-xs text-slate-600">Van deze bomen beheert de gemeente er {nf.format(NHV_NULPUNT.stand)}. Dat zijn gemiddeld <strong className="font-semibold text-slate-800">{(NHV_NULPUNT.stand / INWONERS).toFixed(2).replace(".", ",")} gemeentelijke boom per inwoner</strong>: ongeveer 1 gemeentelijke boom op elke 4 inwoners.</p><p className="text-xs text-slate-600">De berekening is gebaseerd op {nf.format(INWONERS)} inwoners op 1 januari 2025.</p><p className="text-xs text-slate-500">Bronnen: bomenbalans 2025 incl. bosplantsoen (totaal 683.700) · <a href="https://wijkprofiel.rotterdam.nl/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">OIS/wijkprofiel Rotterdam (1 januari 2025)</a>.</p></div>}>
          <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-1">
            <div className="mb-1 flex items-center gap-1.5 text-emerald-700"><IconLeaf className="h-5 w-5" /></div>
        <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")}</div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">bomen per Rotterdammer</div>
          </div>
        </ClickTooltip>
      </div>
        </CardContent>
      </Card>
      {/* Wijkkaart boomkroonoppervlakte */}
      <Card className="border-emerald-300 bg-[#15803d]/10">
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <IconMapPin className="h-5 w-5 text-emerald-700" /> Hoe groot is de vergroeningsopgave in jouw wijk?
            <span className="block w-full text-xs font-medium text-slate-600">Bekijk hoeveel ruimte boomkronen innemen in jouw wijk en ontdek waar Rotterdam nog kan vergroenen</span>
            <span className="ml-auto block w-full sm:w-64">
              <label htmlFor="wijk-kaart-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Zoek je wijk</label>
              <select
                id="wijk-kaart-select"
                value={selWijk ?? ""}
                onChange={(e) => setSelWijk(e.target.value === "" ? null : e.target.value)}
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Zoek een wijk…</option>
                {Object.keys(WIJK_INFO).sort((a, b) => WIJK_INFO[a].naam.localeCompare(WIJK_INFO[b].naam, "nl")).map((key) => (
                  <option key={key} value={key}>{WIJK_INFO[key].naam}</option>
                ))}
              </select>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <svg viewBox={WIJK_VIEWBOX} className="h-auto w-full" role="img" aria-label="Boomkroonbedekking per Rotterdamse wijk">
              {WIJK_PADEN.map((p) => {
                const info = WIJK_INFO[p.key];
                const actief = selWijk === p.key;
                return (
                  <path
                    key={p.key}
                    d={p.d}
                    fill={kroonKleur(info.pct)}
                    fillRule="evenodd"
                    stroke={actief ? "#0f172a" : hoverWijk === p.key ? "#0f766e" : "#ffffff"}
                    strokeWidth={actief ? 1.4 : 0.7}
                    tabIndex={0}
                    role="button"
                    aria-label={`${info.naam}: ${String(info.pct).replace(".", ",")} procent boomkroonbedekking, ${info.ha} hectare${info.mutatie ? `, mutatie 2025: ${info.mutatie}` : ""}`}
                    className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                    onPointerEnter={(e) => { setHoverWijk(p.key); setWijkTip({ x: e.clientX, y: e.clientY }); }}
                    onPointerMove={(e) => setWijkTip({ x: e.clientX, y: e.clientY })}
                    onPointerLeave={() => setHoverWijk(null)}
                    onClick={() => { const next = selWijk === p.key ? null : p.key; setSelWijk(next); }}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const next = selWijk === p.key ? null : p.key; setSelWijk(next); } }}
                  />
                );
              })}
              {WIJK_LABELS.map((l) => {
                const info = WIJK_INFO[l.key];
                const licht = info.pct >= 30;
                return (
                  <g key={l.key} className="pointer-events-none select-none">
                    {(l.groot || l.fs >= 7) && (
                      <text x={l.x} y={l.y - 4} fontSize="4.4" fill={licht ? "#e2e8f0" : "#0f172a"} textAnchor="middle" opacity="0.85">{l.naam}</text>
                    )}
                    <text x={l.x} y={(l.groot || l.fs >= 7) ? l.y + 4 : l.y + 2} fontSize={l.fs} fontWeight="bold" fill={licht ? "#ffffff" : "#0f172a"} textAnchor="middle">{l.pct}%</text>
                  </g>
                );
              })}
            </svg>
            {hoverWijk && wijkTip && (
              <KaartTip x={wijkTip.x} y={wijkTip.y}>
                <WijkTipInhoud wijkKey={hoverWijk} />
              </KaartTip>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#15803d" }} /> ≥ 30% — veel groen (voldoet aan de 30%-norm)</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#D7DE00" }} /> 20–30% — redelijk groen</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#F36A20" }} /> 10–20% — weinig groen</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#dc2626" }} /> &lt; 10% — grote vergroeingsopgave</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Klik op een wijk om te zien hoeveel bomen er netto bijkomen of verdwijnen. Volgens de Europese Natuurherstelverordening (EU 2024/1991), artikel 8, mag er tot 2030 geen nettoverlies van stedelijk groen zijn. Vanaf 2031 moet elke zes jaar aantoonbaar sprake zijn van een stijgende trend in stedelijk groen.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Bronnen: boomkroonbedekking per wijk — <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Klimaateffectatlas — Bomen per buurt</a> (meting april 2025); wijkvormen op basis van CBS-wijken · inwoners per wijk OIS/wijkprofiel Rotterdam (1 januari 2025) · bomenaantal per wijk is een schatting via de gemiddelde kroonoppervlakte per boom (bomenbalans 2025).
          </p>
          {selWijk && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <WijkTab wijkKey={selWijk} onWijkChange={setSelWijk} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trendgrafiek */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <CardTitle className="min-w-0 break-words">Bomenbestand gemeente Rotterdam</CardTitle>
          <span className="flex items-center gap-2 whitespace-nowrap text-sm text-slate-500">
            <IconLeaf className="h-4 w-4 text-emerald-700" />
            {nf.format(NHV_NULPUNT.stand)} bomen in beheer
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
                    <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1 text-center text-xs font-bold uppercase tracking-wide text-slate-500">Geplant vs kapvergunningen</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={BOMEN_TREND}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="jaar" height={30} label={{ value: "Jaar", position: "insideBottom", offset: -6, fontSize: 11, fill: "#64748b", textAnchor: "middle" }} />
                    <YAxis width={64} tickFormatter={(v: number) => `${v / 1000}k`} label={{ value: "Aantal bomen", angle: -90, position: "insideLeft", textAnchor: "middle", fontSize: 11, fill: "#64748b" }} />
                    <Tooltip formatter={(value: number, name: string) => [nf.format(value), name === "geplant" ? "Geplant" : "Kapvergunningen (verleend)"]} />
                    <Legend formatter={(v: string) => (v === "geplant" ? "Geplant" : "Kapvergunningen (verleend)")} />
                    <Bar dataKey="geplant" fill={THEME.voor} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="gekapt" fill={THEME.tegen} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="mb-1 text-center text-xs font-bold uppercase tracking-wide text-slate-500">Totaal in beheer</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={BOMEN_TREND}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="jaar" height={30} label={{ value: "Jaar", position: "insideBottom", offset: -6, fontSize: 11, fill: "#64748b", textAnchor: "middle" }} />
                    {BOMEN_TREND.map((d) => <ReferenceLine key={d.jaar} x={d.jaar} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="3 3" />)}
                    <YAxis width={72} domain={[160000, 172000]} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} label={{ value: "Aantal bomen in beheer", angle: -90, position: "insideLeft", textAnchor: "middle", fontSize: 11, fill: "#64748b" }} />
                    <Tooltip formatter={(value: number) => [nf.format(value), "Bomen in beheer"]} />
                    <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <div className="mt-2">
            <button type="button" onClick={() => setBomenbestandUitlegOpen((v) => !v)} aria-expanded={bomenbestandUitlegOpen} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
              {bomenbestandUitlegOpen ? "Verberg uitleg ▲" : "Toon uitleg ▼"}
            </button>
            {bomenbestandUitlegOpen && (
            <div className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600">
          <p><strong className="font-semibold text-slate-800">Uitleg grafiek:</strong> de grafiek laat zien hoeveel bomen erbij zijn gekomen en hoeveel bomen zijn verdwenen. Ook zie je hoe het totale aantal bomen in beheer van de gemeente zich heeft ontwikkeld.</p>
          <p><strong className="font-semibold text-slate-800">Geplante bomen en kapvergunningen.</strong> De groene balken laten zien hoeveel bomen zijn geplant en de rode balken voor hoeveel bomen een kapvergunning is verleend.</p>
          <p>Voor 2025 gaat het om 2.351 bomen die volgens het gemeentelijke bomenregister in dat jaar zijn geplant en nog aanwezig zijn. Een verleende kapvergunning betekent niet dat al die bomen daadwerkelijk zijn gekapt; het kan ook om bomen op particulier terrein gaan.</p>
          <p><strong className="font-semibold text-slate-800">Ontwikkeling van het aantal gemeentelijke bomen.</strong> De lijn laat zien hoe het aantal bomen dat de gemeente beheert is veranderd. De cijfers komen uit de jaarlijkse bomenbalans van de gemeente. De stand wordt bepaald op 1 januari van het volgende jaar.</p>
          <p>Volgens deze bomenbalans kwamen er netto bij:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><strong className="font-semibold text-slate-800">2024:</strong> {nf.format(NHV_NULPUNT.mutatie2024)} bomen.</li>
            <li><strong className="font-semibold text-slate-800">2025:</strong> {nf.format(NHV_NULPUNT.mutatie2025)} bomen.</li>
          </ul>
          <p><strong className="font-semibold text-slate-800">Waarom komen de cijfers niet overeen?</strong> Het aantal geplante bomen min het aantal bomen met een kapvergunning is niet hetzelfde als de netto groei van het aantal gemeentelijke bomen. Dat komt doordat er ook bomen verdwijnen door bouwprojecten, veranderingen in het beheer en de overdracht van gebieden.</p>
          <p>Voor 2025 heeft de gemeente geen afzonderlijk totaal van alle geplante bomen gepubliceerd. Daarom gebruiken we voor de balken de gegevens uit het gemeentelijke bomenregister.</p>
          <p className="text-slate-500">Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (Stadsbeheer) — <a href="https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">bomenbalans 2024 (brief 30-04-2025)</a> en <a href="https://gemeenteraad.rotterdam.nl/Reports/Document/17e428db-4cd6-46ea-9483-0896c06fd18c?documentId=072599dd-7a96-4a85-999e-82ce017eb94a" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">bomenbalans 2025 (wethoudersbrief Lansink-Bastemeijer)</a> — en verleende kapvergunningen, gepubliceerd in de officiële gemeentebladpublicaties van gemeente Rotterdam.</p>
        </div>
            )}
          </div>
        </CardContent>
      </Card>


      {/* Bomenteller */}
      <div className="grid gap-4 md:grid-cols-3">
      </div>

      {/* Eén interactieve kaart: live gemeentedata (ArcGIS); gemeentekaart 760px hoog */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <IconMapPin className="h-4 w-4 text-emerald-700" /> Bomen en kapvergunningen op de kaart
            <span className={liveOk ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800" : "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500"}>
              {liveOk ? "Live opgehaald" : laden ? "Live ophalen…" : `Momentopname ${LIVE_SNAPSHOT.dag}`}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-orange-400 bg-orange-50 text-orange-800"><IconClock className="mr-1 h-3 w-3" /> Kap: aangevraagd{!laden && liveOk ? `: ${liveKapAangevraagd}` : ""}</Badge>
            <Badge className="border border-red-500 bg-white text-red-800"><IconXmark className="mr-1 h-3 w-3" /> Kap: verleend{!laden && liveOk ? `: ${liveKapVerleend}` : ""}</Badge>
            <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> Nieuw 2026{!laden && live ? `: ${live.nieuw2026.length}` : ""}</Badge>
            <Badge className="bg-slate-100 text-slate-500">Kap: uitgevoerd — nog niet gepubliceerd (WOO)</Badge>
            <Badge className="bg-slate-100 text-slate-500">Bomendepot — nog niet gepubliceerd (WOO)</Badge>
            {!laden && liveOk && <Badge className="border border-emerald-300 bg-white text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {nf.format(liveBomen)} bomen in het gemeentelijk register</Badge>}
            <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-slate-300" role="tablist" aria-label="Weergave">
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "kaart" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("kaart")}
                role="tab"
                aria-selected={view === "kaart"}
              >
                Kaart
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "lijst" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("lijst")}
                role="tab"
                aria-selected={view === "lijst"}
              >
                Lijst
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "gemeente" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("gemeente")}
                role="tab"
                aria-selected={view === "gemeente"}
              >
                Gemeentekaart
              </button>
            </div>
          </div>
          {view === "kaart" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5" role="group" aria-label="Legenda kaartcategorieën">
                {(["kapAangevraagd", "kapVerleend", "nieuw2026", "kapUitgevoerd", "bomendepot"] as const).map((t) => {
                  const aan = kaartCat[t];
                  return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setKaartCat((c) => ({ ...c, [t]: !c[t] }))}
                    aria-pressed={aan}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${aan ? "border-slate-400 bg-white text-slate-700" : "border-slate-200 bg-slate-50 text-slate-400 line-through"}`}
                  >
                    <svg width="12" height="12" viewBox="-8 -8 16 16" aria-hidden="true">
                      {MELDING_VORM[t] === "vierkant" ? <rect x={-6} y={-6} width={12} height={12} rx={2} fill={MELDING_KLEUR[t]} stroke="#ffffff" strokeWidth="1.6" />
                        : MELDING_VORM[t] === "driehoek" ? <path d="M0 -7.5 L6.5 5.5 L-6.5 5.5 Z" fill={MELDING_KLEUR[t]} stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
                        : <circle r={7} fill={MELDING_KLEUR[t]} stroke="#ffffff" strokeWidth="1.6" />}
                    </svg>
                    {MELDING_LABEL[t]}
                    {t === "kapAangevraagd" && !laden && liveOk ? ` (${liveKapAangevraagd})` : t === "kapVerleend" && !laden && liveOk ? ` (${liveKapVerleend})` : t === "nieuw2026" && !laden && live ? ` (${live.nieuw2026.length})` : (t === "kapUitgevoerd" || t === "bomendepot") ? " — nog niet gepubliceerd (WOO)" : ""}
                  </button>
                  );
                })}
                <span className="ml-auto text-xs text-slate-500">{zichtbarePunten.length} stippen zichtbaar</span>
              </div>
              <MeldingenKaart meldingen={zichtbarePunten} geselecteerd={selMelding} onSelect={(id) => setSelMelding(selMelding === id ? null : id)} />
              {selMelding && (() => {
                const m = alleKaartMeldingen.find((x) => x.id === selMelding);
                if (!m) return null;
                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge className={
                        m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                        : m.type === "gekapt" ? "bg-red-100 text-red-800"
                        : m.type === "ziek" ? "bg-amber-100 text-amber-800"
                        : m.type === "kapVerleend" ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                      }>{MELDING_LABEL[m.type]}</Badge>
                      <span className="font-semibold text-slate-800">{m.locatie}</span>
                      <span className="ml-auto text-xs text-slate-500">{m.datum} · {m.status} · {m.id}</span>
                    </div>
                    {m.detail && <p className="text-sm text-slate-700">{m.detail}</p>}
                    <p className="text-xs text-slate-500">
                      Bron: {m.bron}
                      {m.link && (
                        <span>
                          {" · "}
                          <a href={m.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Document of kaart bekijken</a>
                        </span>
                      )}
                      {" "}· klik op een andere stip of nogmaals op dezelfde stip om te sluiten.
                    </p>
                  </div>
                );
              })()}
              <p className="text-xs text-slate-500">
                Op de kaart zie je live data uit de officiële registers van de gemeente: kap aangevraagd (oranje vierkant), kap verleend (donkerrode cirkel) en nieuwe bomen uit 2026 (groene driehoek), elk op de exacte locatie; elke stip is precies één boom ({liveKapVerwijderen}× boom verwijderen, {liveKapSnoei}× zware snoei). Kap: uitgevoerd en bomen uit het bomendepot publiceert de gemeente nog niet (volgt na WOO).
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">De officiële kapvergunningenkaart van de gemeente</a>{" "}
                staat onder het tabblad "Gemeentekaart". De{" "}
                <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">NHV-kaartviewer</a>{" "}
                is de officiële laag voor herstelzones.
              </p>
            </div>
          ) : view === "lijst" ? (
            <div className="space-y-3">
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {MELDINGEN.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                    <span className="w-20 text-xs font-semibold text-slate-500">{m.datum}</span>
                    <Badge className={
                      m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                      : m.type === "gekapt" ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800"
                    }>{MELDING_LABEL[m.type]}</Badge>
                    <span className="flex items-center gap-1.5 text-slate-800"><IconMapPin className="h-3.5 w-3.5 text-slate-400" /> {m.locatie}</span>
                    {m.detail && <span className="hidden text-xs text-slate-500 sm:inline">{m.detail}</span>}
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bron</a>
                    )}
                    <span className="ml-auto text-xs text-slate-500">{m.status} · {m.id}</span>
                  </li>
                ))}
              </ul>
              {laden ? (
                <SkeletonList label="Kapvergunningen laden…" rijen={5} />
              ) : live ? (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Kapvergunningen per aanvraag (live, {live.kap.length} bomen)</p>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {kapGroepen.map((g) => (
                      <li key={g.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                        <span className="w-20 text-xs font-semibold text-slate-500">{g.datum}</span>
                        <Badge className={g.status === "verleend" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{g.aantal} {g.aantal === 1 ? "boom" : "bomen"}</Badge>
                        <span className="min-w-0 flex-1 truncate text-slate-700">{g.soorten.join(" · ")}</span>
                        <span className="ml-auto text-xs text-slate-500">{g.status === "verleend" ? "vergunning verleend" : "aangevraagd"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-slate-500">De live verbinding met de gemeenteservers wordt automatisch gemaakt bij elke opening van dit dashboard. Lukt dat even niet, dan tonen de cijfers de momentopname van {LIVE_SNAPSHOT.dag}.</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <iframe
                  src={LIVE_KAP_MINI}
                  title="Officiële kaart van kapvergunningen van de gemeente Rotterdam"
                  loading="lazy"
                  onLoad={() => setKaartGeladen(true)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50"
                  style={{ height: 760 }}
                />
                {!kaartGeladen && <SkeletonMap label="Gemeentekaart laden…" hoogte={760} className="absolute inset-0" />}
              </div>
              <p className="text-xs text-slate-500">
                Dit is de officiële kaart van de gemeente met alle openbare bomen met een kapvergunning, en de kaart vult nu de volledige breedte van dit dashboard (brongegevens: GISSB Rotterdam). De uitgebreide gemeenteversie met legenda en toelichting:{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">volledige gemeentekaart openen ↗</a>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DETAILS: NETTO BOOMKROONOPPERVLAKTE */}
    </div>
  );
}
