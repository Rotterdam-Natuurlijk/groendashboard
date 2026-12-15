import { useEffect, useMemo, useState } from "react";
import { IconArrowTrendDown, IconArrowTrendUp, IconChart, IconCheck, IconClock, IconEye, IconGavel, IconLeaf, IconMapPin, IconXmark } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClickTooltip, IcoonInfo } from "@/components/common";
import { KaartTip, MeldingenKaart, WijkTipInhoud } from "@/components/kaart/MeldingenKaart";
import { useCountUp } from "@/hooks/useCountUp";
import { useLiveData } from "@/hooks/useLiveData";
import { SkeletonBadge, SkeletonList, SkeletonMap } from "@/components/common/Skeleton";
import type { Melding, ZoekFocus } from "@/types";
import { THEME, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, BOMENSPOTTER } from "@/model/config";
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
import { MELDINGEN, MELDING_LABEL } from "@/model/meldingen";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/* Kleur van een wijk op de kroonkaart naar aanleiding van het percentage */
function kroonKleur(pct: number) {
  if (pct >= 30) return "#14532d";
  if (pct >= 20) return "#22c55e";
  if (pct >= 10) return "#fbbf24";
  return "#f97316";
}

function kroonStatusTekst(pct: number, key: string) {
  if (key === "HAV") return "Haven- en bedrijventerrein: de 30%-norm voor woonbuurten geldt hier niet, en dit gebied valt grotendeels buiten de officiële stedelijke ecosysteemgebieden van de NHV.";
  if (pct >= 30) return "Voldoende: voldoet aan de 30% boomkroonbedekking uit de 3-30-300-vuistregel.";
  if (pct >= 20) return "Matig: ruim boven het Rotterdamse gemiddelde van 10%, maar nog onder de 30%-norm voor woonbuurten.";
  if (pct >= 10) return "Onvoldoende: duidelijk onder de 30%-norm voor woonbuurten, een vergroeningsopgave.";
  return "Grote vergroeningsopgave: ver ver onder de 30%-norm voor woonbuurten.";
}

/* ==========================================================================
   TAB: BOMEN & GROEN — kroonoppervlakte, balansen, kaarten, live data
   ========================================================================== */
export default function BomenTab({ focus, onFocusHandled, onOpenParkhaven }: { focus: ZoekFocus | null; onFocusHandled: () => void; onOpenParkhaven: () => void }) {
  const [view, setView] = useState<"kaart" | "lijst" | "gemeente">("kaart");
  const [selMelding, setSelMelding] = useState<string | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);
  const [selWijk, setSelWijk] = useState<string | null>(null);
  const [wijkTabelOpen, setWijkTabelOpen] = useState(true);
  const [wijkRestOpen, setWijkRestOpen] = useState(false);
  const [batenPeriode, setBatenPeriode] = useState<"aanplant2026" | "aanplant5jaar">("aanplant5jaar");
  const [batenUitlegOpen, setBatenUitlegOpen] = useState(false);
  const [batenLocatie, setBatenLocatie] = useState<"stad" | "parkhaven">("stad");
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [wijkTip, setWijkTip] = useState<{ x: number; y: number } | null>(null);
  const [kaartTypes, setKaartTypes] = useState<Record<string, boolean>>({ geplant: true, gekapt: true, ziek: true, kapVerleend: true, kapAangevraagd: true });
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
  const kaartMeldingen = alleKaartMeldingen.filter((m) => kaartTypes[m.type]);

  const typeTelling = {
    geplant: MELDINGEN.filter((m) => m.type === "geplant").length,
    gekapt: MELDINGEN.filter((m) => m.type === "gekapt").length,
    ziek: MELDINGEN.filter((m) => m.type === "ziek").length,
  };

  return (
    <div className="space-y-5">
      {/* Bomenteller */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-emerald-100">
              <IconLeaf className="h-4 w-4" /> Netto boomkroonoppervlakte in Rotterdam (NHV-artikel 8)
              <ClickTooltip
                className="ml-1"
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Wat is boomkroonoppervlakte?</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner. 72% groeit op openbare grond.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies t.o.v. de nulmeting, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend. Steden onder de referentiewaarde hebben een vergroeningsopgave.</p>
                  </div>
                }
              >
                <IcoonInfo className="h-4 w-4 text-emerald-100" />
              </ClickTooltip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-6">
              <div>
                <div className="text-5xl font-extrabold tabular-nums">{nf.format(countUp)} <span className="text-xl font-semibold text-emerald-100">m²</span></div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100">
                  <IconArrowTrendUp className="h-4 w-4" /> {nf.format(KROON_OPP_HA)} hectare · {KROON_PCT_GEMEENTE}% van het gemeentegebied
                </p>
              </div>
              <div className="flex gap-4 rounded-xl bg-emerald-900/30 p-4 text-sm">
                <div>
                  <div className="text-2xl font-bold tabular-nums">{KROON_PCT_STED}%</div>
                  <div className="text-emerald-100">bedekking in het hele stedelijke gebied ({KROON_KM2_STED} km², excl. haven- en industriegebied)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tabular-nums">+{nf.format(NETTO_TOENAME_2025)}</div>
                  <div className="text-emerald-100">bomen erbij in 2025 (netto) · {nf.format(BOMEN_KAP_2025)} bomen in verleende kapvergunningen</div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-50">
              <span className="font-semibold">Wat betekent dit getal?</span>{" "}
              De boomkroonoppervlakte is het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële NHV-maat voor stedelijk groen. Rotterdam telt {nf.format(KROON_OPP_HA)} hectare ({KROON_PCT_GEMEENTE}% van het gemeentegebied, {KROON_M2_PER_INWONER} m² per inwoner), gemeten in april 2025. Bij middagzon is dit oppervlak ook de schaduw die alle bomen samen werpen; op schaduwplekken liggen oppervlakken volgens de US EPA tot 11-25°C koeler dan in de volle zon. Beweeg over het info-pictogram voor de volledige uitleg.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-emerald-200">
                NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking in stedelijk gebied, vanaf 2031 elke zes jaar een toenemende trend · Meting:{" "}
                <a href={KROON_BRON} target="_blank" rel="noreferrer" className="underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Klimaateffectatlas — Bomen per buurt (april 2025)</a>
              </p>
              <button
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                onClick={() => setKroonOpen(true)}
              >
                <IconEye className="h-3.5 w-3.5" /> Details: per wijk en type
              </button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
              <IconChart className="h-4 w-4" /> Boomkroon per Rotterdammer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-extrabold text-emerald-700">{KROON_M2_PER_INWONER} <span className="text-xl font-semibold text-slate-400">m²</span></div>
            <p className="mt-1 text-sm text-slate-600">{nf.format(KROON_OPP_M2)} m² boomkroon ÷ {nf.format(INWONERS)} inwoners (1 jan 2025) · ±{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per inwoner ({nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen incl. bosplantsoen)</p>
            <p className="mt-2 text-xs text-slate-400">Trend bomenbestand openbaar gebied (beweeg over de lijn voor jaartallen):</p>
            <div
              className="mt-2 h-28"
              role="img"
              aria-label={`Trend bomenbestand openbaar gebied, ${BOMEN_TREND[0].jaar} tot ${BOMEN_TREND[BOMEN_TREND.length - 1].jaar}: van ${nf.format(BOMEN_TREND[0].stand)} naar ${nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)} bomen`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="jaar"
                    interval={0}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    domain={["dataMin - 1500", "dataMax + 1500"]}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => [nf.format(value), "Bomen in beheer"]}
                    labelFormatter={(jaar: string) => `Per 1 januari ${Number(jaar) + 1}`}
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* STAND T.O.V. NHV-NULPUNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconArrowTrendUp className="h-4 w-4 text-emerald-700" /> Stand t.o.v. het NHV-nulpunt (18 augustus 2024)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Bomenbestand (openbaar gebied)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</span>
                <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> toename</Badge>
              </div>
              <p className="mt-1 text-xs text-emerald-900/80">
                netto sinds 1 januari 2024, de meting vlak vóór het nulpunt: {nf.format(NHV_NULPUNT.start)} bomen {">"} {nf.format(NHV_NULPUNT.stand)} bomen (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Boomkroon (officiële NHV-maatstaf)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-slate-800">{KROON_PCT_GEMEENTE}%</span>
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> EU-hermeting vanaf 2030</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Eerste meting ná het nulpunt: april 2025 ({nf.format(KROON_OPP_HA)} ha boomkroon). De officiële vergelijking met de Copernicus-nulmeting 2024 volgt pas bij de EU-hermeting vanaf 2030.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Tijdlijn naar de 2030-norm</p>
              <div
                className="relative mt-6 h-2 rounded-full bg-slate-200"
                role="img"
                aria-label={`Tijdlijn van het nulpunt op ${NHV_NULPUNT.datum} naar de norm van 31 december 2030. Positie nu: ${NHV_NULPUNT.voortgangPct} procent van de periode verstreken. Meting april 2025: ${nf.format(KROON_OPP_HA)} hectare boomkroon.`}
              >
                <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 left-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-700 shadow" />
                <div className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-600 shadow" style={{ left: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 right-0 h-4 w-4 translate-x-1/2 rounded-full border-2 border-white bg-amber-500 shadow" />
                {/* Hover-zones: per fase uitleg bij de cursor */}
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: 0, width: `${NHV_NULPUNT.voortgangPct}%` }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, right: 0 }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: 0, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ right: 0, transform: "translateX(50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
              </div>
              {tijdlijnTip && (
                <KaartTip x={tijdlijnTip.x} y={tijdlijnTip.y}>
                  {tijdlijnTip.fase === "nulpunt" && (
                    <div>
                      <p className="font-bold text-slate-800">18 augustus 2024 · nulpunt</p>
                      <p className="mt-1">De Natuurherstelverordening treedt in werking. Uitgangspunt is de boomkroonbedekking in het stedelijke gebied op dit moment (Copernicus-nulmeting 2024).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nulpunt-nu" && (
                    <div>
                      <p className="font-bold text-slate-800">18 aug 2024 tot nu</p>
                      <p className="mt-1">Eerste meting na het nulpunt (april 2025): {nf.format(KROON_OPP_HA)} ha boomkroon. Bomenbestand openbaar gebied: +{nf.format(NHV_NULPUNT.nettoSinds)} bomen sinds 1 januari 2024 (bomenbalans).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu" && (
                    <div>
                      <p className="font-bold text-slate-800">Nu · {LAATST_BIJGEWERKT.split(",")[0]}</p>
                      <p className="mt-1">{nf.format(KROON_OPP_HA)} ha boomkroon (meting april 2025): {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_PCT_STED}% van het stedelijke gebied.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu-norm" && (
                    <div>
                      <p className="font-bold text-slate-800">Van nu tot 31 december 2030</p>
                      <p className="mt-1">Norm: geen nettoverlies van boomkroonbedekking t.o.v. de nulmeting (NHV-art. 8). De officiële vergelijking volgt bij de EU-hermeting vanaf 2030.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "norm" && (
                    <div>
                      <p className="font-bold text-slate-800">31 december 2030 · norm</p>
                      <p className="mt-1">Geen nettoverlies van boomkroonbedekking. Vanaf 1 januari 2031 geldt: elke zes jaar een aantoonbaar toenemende trend.</p>
                    </div>
                  )}
                </KaartTip>
              )}
              <div className="mt-3 flex flex-wrap justify-between gap-1 text-[11px] font-medium text-slate-500">
                <span>18 aug 2024 · nulpunt</span>
                <span className="font-bold text-emerald-700">nu: {nf.format(KROON_OPP_HA)} ha boomkroon</span>
                <span>31 dec 2030 · geen nettoverlies</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">Landelijke status: de nulmeting is vastgelegd (PBL, 18 februari 2026); de definitieve nulmeting met alle gegevens over het startjaar 2024 volgde op 25 augustus 2026. Of Nederland in 2030 boven de nulmeting uitkomt, wordt pas dan beoordeeld.</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Toelichting: de bomenbalans telt alleen bomen in openbaar gebied (bosplantsoen buiten beschouwing gelaten); kap op particuliere grond is daarin niet meegewogen (in 2025: 2.959 bomen in verleende kapvergunningen, geteld in officiële besluiten). De gemeente spreekt van toename van groen, terwijl Natuur &amp; Milieu in 2024 voor Rotterdam een afname van het totale groenoppervlak constateerde; de gemeente gaat dat verschil onderzoeken. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (2024: +536; 2025: +1.155), officiële gemeentebladpublicaties van verleende kapvergunningen, Klimaateffectatlas (meting april 2025), PBL-nulmeting groen (18 februari 2026; definitieve versie met alle gegevens over startjaar 2024: 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMKROONTREND: officiële trend nog niet meetbaar, wel richting-indicatoren */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Boomkroontrend: neemt het kroonvolume af of toe?
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> officiële trend volgt bij de tweede meting</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-slate-700">
            Er is pas <span className="font-semibold">één</span> kroonmeting na het nulpunt (april 2025: {nf.format(KROON_OPP_HA)} hectare). Of het kroonvolume officieel afneemt of toeneemt, valt daarmee nog niet te zeggen: de vergelijking met de PBL-nulmeting 2024 volgt bij de EU-hermeting vanaf 2030. De beschikbare cijfers laten wél zien waar de druk op de kroonbedekking vandaan komt:
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Omhoog: netto aanwas bomen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                bomen erbij netto sinds 1 januari 2024 (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025; bomenbalans openbaar gebied). Let op: jonge bomen dragen de eerste jaren nog weinig bij aan de kroonbedekking; een volwassen boom bedekt gemiddeld ±{GEM_KROON_PER_BOOM} m².
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-red-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconArrowTrendDown className="h-3.5 w-3.5" /> Omlaag: verleende kapvergunningen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-red-700">{nf.format(BOMEN_KAP_2025)}</p>
              <p className="mt-1 text-xs leading-relaxed text-red-900/80">
                bomen met kapvergunning in 2025 (inclusief particuliere grond, geteld in officiële besluiten). Samen goed voor tot ±{((BOMEN_KAP_2025 * GEM_KROON_PER_BOOM) / 10000).toFixed(1).replace(".", ",")} hectare kroon die kan verdwijnen. Kap van volwassen bomen slaat direct op de kroonbedekking; herplant compenseert dat pas na jaren.
              </p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconEye className="h-3.5 w-3.5" /> Signaal: totaal groen daalt</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-800">2024</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                Natuur &amp; Milieu constateerde voor Rotterdam een afname van het totale groenoppervlak. Groen is een bredere maat dan boomkroon (ook gras en struiken tellen mee), maar het is wel een signaal in dezelfde richting. De gemeente gaat het verschil met eigen cijfers onderzoeken.
              </p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm leading-relaxed text-slate-700">
            <span className="font-semibold">Indicatief beeld:</span> korte termijn lichte druk omlaag (kap van volwassen bomen werkt direct), langere termijn lichte druk omhoog door de netto aanwas. Of het netto-resultaat in 2030 plus of min is, bepaalt de officiële hermeting van de boomkroonbedekking vanaf 2030.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Bronnen: jaarlijkse bomenbalans gemeente Rotterdam, verleende kapvergunningen uit officiële gemeentebladpublicaties (geteld door Stichting Rotterdam Natuurlijk!), Klimaateffectatlas — Bomen per buurt (april 2025), Natuur &amp; Milieu Groenmonitor (2024), PBL-nulmeting stedelijk groen en boomkroonbedekking (2024, definitieve versie 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMBATEN-BALANS: wat verwijdering wegneemt en wat aanplant toevoegt */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconChart className="h-4 w-4" /> Boombaten-balans: wat er weggaat en wat aanplant toevoegt
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> baten geverifieerd (Bomenspotter, i-Tree ECO NL)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-2xl text-sm leading-relaxed text-slate-700">
              Van elke boom in het officiële bomenregister is de kroonbreedte gemeten. Daarmee is per boom het kroonoppervlak te berekenen en, met kengetallen uit echte per-boomwaarden van Bomenspotter (i-Tree ECO NL en EuroTrees), ook de CO2-vastlegging, waterafvang, luchtzuivering en de geschatte jaarlijkse boombaten. Hier staat de som van al die waarden aan twee kanten van de balans.
            </p>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies de locatie van de boombaten-balans">
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "stad" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("stad")}
                >
                  hele stad
                </button>
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "parkhaven" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("parkhaven")}
                >
                  Parkhaven
                </button>
              </div>
              {batenLocatie === "stad" ? (
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies met welke aanplant de verwijderingen worden vergeleken">
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant2026" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant2026")}
                  >
                    aanplant 2026
                  </button>
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant5jaar" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant5jaar")}
                  >
                    aanplant 2022 t/m 2026
                  </button>
                </div>
              ) : (
                <p className="text-right text-[11px] leading-snug text-slate-500">Locatiefilter: kapvergunning Parkhaven 19, {PARKHAVEN.kapN} bomen + {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen (verleend 30 oktober 2025)</p>
              )}
            </div>
          </div>
          {(() => {
            const isParkhaven = batenLocatie === "parkhaven";
            const weg = isParkhaven
              ? { kop: "Kap Parkhaven 19 (vergunning)", n: PARKHAVEN.bsN, ha: PARKHAVEN.bsKroonM2 / 10000 }
              : { kop: "Weg (2026)", n: KAP_2026_REG.n, ha: KAP_2026_REG.ha };
            const bij = isParkhaven
              ? { kop: "Herplant Parkhaven (verplicht, volgroeid)", n: PARKHAVEN.verplichtN, ha: PARKHAVEN.verplichtKroonM2 / 10000 }
              : batenPeriode === "aanplant2026"
                ? { kop: "Aanplant 2026 (t/m 15 november)", n: AANPLANT_REG[AANPLANT_REG.length - 1].n, ha: AANPLANT_REG[AANPLANT_REG.length - 1].ha }
                : { kop: "Aanplant 2022 t/m 2026 (huidige kroon)", n: AANPLANT_5JAAR.n, ha: AANPLANT_5JAAR.ha };
            const ha1 = (x: number) => x.toFixed(1).replace(".", ",");
            const ha2 = (x: number) => x.toFixed(2).replace(".", ",");
            // volwassen kengetallen voor de kap-kant, jonge voor de aanplant-kant
            const ton1 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.co2JongKgPerM2 : ITREE.co2KgPerM2)) / 1000).toFixed(1).replace(".", ",");
            const mlnl2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2)) / 1000000).toFixed(2).replace(".", ",");
            const mlnkwh2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2) * ITREE.kwhPerL) / 1000000).toFixed(2).replace(".", ",");
            const kg0 = (ha: number, jong = false) => nf.format(Math.round((ha * 10000 * (jong ? ITREE.luchtJongGPerM2 : ITREE.luchtGPerM2)) / 1000));
            const eur0 = (ha: number, jong = false) => "€ " + nf.format(Math.round(ha * 10000 * (jong ? ITREE.eurJongPerM2 : ITREE.eurPerM2)));
            // Parkhaven: geen schatting maar de exacte per-boomsommen uit Bomenspotter
            const ton1Ph = ((PARKHAVEN.bsCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtPh = nf.format(Math.round(PARKHAVEN.bsLuchtJrKg));
            const eurPh = "€ " + nf.format(PARKHAVEN.bsEurJr);
            const kwhPh = nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL));
            // Parkhaven herplantzijde: uitkomst van de verplichte nieuwe aanplant (Opa 5.1.1), volgroeid,
            // per grootteklasse gerekend met de gemeten kengetallen per kroonklasse (Bomenspotter/i-Tree ECO NL)
            const ton1H = ((PARKHAVEN.verplichtCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtH = nf.format(Math.round(PARKHAVEN.verplichtLuchtJrKg));
            const eurH = "€ " + nf.format(PARKHAVEN.verplichtEurJr);
            const rijen = [
              { label: "Aantal bomen", weg: nf.format(weg.n), bij: nf.format(bij.n), extra: isParkhaven ? "in de kapvergunning van 30 oktober 2025 · verplichte herplant (Opa 5.1.1); waarden volgroeid" : "verwijderd uit het register in 2026 · aangeplant" },
              { label: isParkhaven ? "Kroonoppervlak" : "Kroonoppervlak (nu)", weg: ha2(weg.ha) + " ha", bij: isParkhaven ? ha2(bij.ha) + " ha" : ha1(bij.ha) + " ha", extra: isParkhaven ? "gemeten per boom via Bomenspotter (0,93 ha) · herplant volgroeid, midden-kroondiameter per grootteklasse (0,66 ha)" : "weggehaald · nu aanwezig" },
              { label: isParkhaven ? "Schaduw (gemeten kroon)" : "Schaduw (kroonoppervlak)", weg: nf.format(Math.round(weg.ha * 10000)) + " m²", bij: isParkhaven ? "circa " + nf.format(Math.round(bij.ha * 10000)) + " m² (71%)" : nf.format(Math.round(bij.ha * 10000)) + " m²", extra: isParkhaven ? "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen · volgroeide herplant dekt 71%" : "kroonoppervlak als schaduwoppervlak bij middagzon · nu aanwezig" },
              { label: "CO2-vastlegging (per jaar)", weg: isParkhaven ? ton1Ph + " ton" : ton1(weg.ha) + " ton", bij: isParkhaven ? ton1H + " ton" : ton1(bij.ha, true) + " ton", extra: isParkhaven ? "jaarlijkse vastlegging die verdwijnt · erbij als de herplant volgroeid is" : "jaarlijkse vastlegging die verdwijnt · erbij" },
              { label: "Waterafvang (per jaar)", weg: isParkhaven ? nf.format(PARKHAVEN.bsWaterJrL) + " liter" : mlnl2(weg.ha) + " mln liter", bij: isParkhaven ? nf.format(PARKHAVEN.verplichtWaterJrL) + " liter" : mlnl2(bij.ha, true) + " mln liter", extra: isParkhaven ? "regenwater dat niet meer wordt onderschept · erbij als de herplant volgroeid is" : "regenwater dat niet meer wordt onderschept · erbij" },
              { label: "Verdampingskoeling (indicatief)", weg: isParkhaven ? "circa " + kwhPh + " kWh" : mlnkwh2(weg.ha) + " mln kWh", bij: isParkhaven ? "circa " + nf.format(Math.round(PARKHAVEN.verplichtWaterJrL * ITREE.kwhPerL)) + " kWh" : mlnkwh2(bij.ha, true) + " mln kWh", extra: isParkhaven ? "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij als de herplant volgroeid is" : "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij" },
              { label: "Luchtzuivering (per jaar)", weg: isParkhaven ? luchtPh + " kg" : kg0(weg.ha) + " kg", bij: isParkhaven ? luchtH + " kg" : kg0(bij.ha, true) + " kg", extra: isParkhaven ? "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij als de herplant volgroeid is" : "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij" },
              { label: "Geschatte jaarlijkse boombaten", weg: isParkhaven ? eurPh : eur0(weg.ha), bij: isParkhaven ? eurH : eur0(bij.ha, true), extra: isParkhaven ? "jaarlijkse baten (EuroTrees) die verdwijnen · erbij als de herplant volgroeid is" : "jaarlijkse baten (EuroTrees) die verdwijnen · erbij" },
            ];
            const compensatie = Math.round((100 * bij.ha) / weg.ha);
            return (
              <div>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <span>Wat de balans opmaakt</span>
                    <span className="w-32 text-right text-red-700">{weg.kop}</span>
                    <span className="w-32 text-right text-emerald-700">{bij.kop}</span>
                  </div>
                  {rijen.map((r) => (
                    <div key={r.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{r.label}</p>
                        <p className="text-xs text-slate-500">{r.extra}</p>
                      </div>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-red-700">{r.weg}</span>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-emerald-700">{r.bij}</span>
                    </div>
                  ))}
                </div>
                {isParkhaven && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-300 bg-white p-4">
                    <p className="max-w-xl text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold">Toekomstbeeld: de totale balans van kap en herplant.</span>{" "}
                      De 236 verplichte herplantbomen (Opa 5.1.1) bedekken volgroeid naar verwachting 0,66 hectare: {compensatie}% van de {ha2(weg.ha)} hectare die weggaat. Hoe het kroonoppervlak zich jaar voor jaar herstelt, tot 2075, staat op de aparte tab <span className="font-semibold">Parkhaven</span>.
                    </p>
                    <button
                      className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
                      onClick={onOpenParkhaven}
                    >
                      <IconClock className="h-3.5 w-3.5" /> Open het Parkhaven-scenario
                    </button>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                  {isParkhaven ? (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Impact van de Parkhavenkap bij uitvoering van de vergunning:</span>{" "}-{nf.format(PARKHAVEN.bsN)} bomen en {ha2(weg.ha)} hectare gemeten kroon (plus {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen): {ton1Ph} ton CO2, {nf.format(PARKHAVEN.bsWaterJrL)} liter water, {luchtPh} kg luchtzuivering, {eurPh} aan jaarlijkse baten en circa {kwhPh} kWh aan verdampingskoeling (indicatief) (gemeten per boom via Bomenspotter, i-Tree ECO NL + EuroTrees). Dat is {((100 * weg.ha) / KAP_2026_REG.ha).toFixed(1).replace(".", ",")}% van wat er in heel Rotterdam in 2026 (tot 15 november) uit het register verdween. Stand nu: de {PARKHAVEN.registerN} Parkhavenbomen staan er nog (21 bomen hoger dan 24 m); in 2026 zijn er al {PARKHAVEN.verwijderd2026N} verwijderd.
                    </p>
                  ) : (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Netto beeld 2026 (tot 15 november):</span> {" -"}{nf.format(KAP_2026_REG.n - AANPLANT_REG[AANPLANT_REG.length - 1].n)} bomen en {" -"}{ha1(KAP_2026_REG.ha - AANPLANT_REG[AANPLANT_REG.length - 1].ha)} hectare kroon. {batenPeriode === "aanplant2026" ? "De aanplant van dit jaar bedekt nu" : "De volledige aanplant van vijf jaar samen bedekt nu"} {compensatie}% van het kroonoppervlak dat in 2026 uit het register is weggehaald.
                    </p>
                  )}
                  <button
                    className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
                    onClick={() => setBatenUitlegOpen(!batenUitlegOpen)}
                    aria-expanded={batenUitlegOpen}
                  >
                    <IconEye className="h-3.5 w-3.5" /> {batenUitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
                  </button>
                </div>
                {batenUitlegOpen && (
                  <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                    <p><span className="font-semibold">Harde kant van de balans:</span> alle aantallen en kroonoppervlaktes komen uit het officiële bomenregister van de gemeente Rotterdam ({nf.format(BOMEN_REGISTER.aanwezigN)} aanwezige bomen, samen {ha1(BOMEN_REGISTER.aanwezigHa)} hectare kroon; geraadpleegd 15 november 2026, dagelijks bijgewerkt). Per boom is het kroonoppervlak berekend als 3,14 x (kroonbreedte / 2)². {"Weg"} in de standaardweergave zijn alle bomen die in 2026 uit het register zijn verwijderd: kap, maar ook dode en gevaarlijke bomen. Het register noteert de verwijderdatum pas sinds 2026, daarom begint de balans bij dit jaar.</p>
                    {isParkhaven && (
                      <p><span className="font-semibold">Over de Parkhaven-cijfers:</span> de{" "}<a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning voor Parkhaven 19</a>{" "}(verleend 30 oktober 2025) staat het verwijderen van {PARKHAVEN.kapN} bomen en {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen toe. De cijfers hierboven aan de Parkhaven-zijde zijn geen schatting maar exacte per-boomsommen uit Bomenspotter (de Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees, geraadpleegd 15 november 2026): 159 van de {PARKHAVEN.registerN} registerbomen zijn 1-op-1 gekoppeld aan echte per-boomwaarden ({PARKHAVEN.registerN} aanwezige bomen, samen {ha1(PARKHAVEN.registerHa)} hectare, meest geplant tussen 1955 en 1990, {PARKHAVEN.hoogBomen} bomen hoger dan 24 m). De kap is op 15 november 2026 nog grotendeels niet uitgevoerd; dit jaar zijn er al {PARKHAVEN.verwijderd2026N} Parkhavenbomen uit het register verdwenen. Als herplant staat er nu één zuileik (2022) in het register; de wettelijke herplantplicht schrijft minimaal 236 bomen voor (Opa 5.1.1). De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken. Stichting Rotterdam Natuurlijk! stelt dat de geborgde herplant niet gelijkwaardig is aan wat er verdwijnt: volgroeid bedekken de verplichte 236 bomen naar verwachting circa 0,73 hectare, tegenover 1,0 hectare nu. Het volledige scenario, inclusief het toekomstbeeld en de correctie van eerdere schattingen, staat op de aparte tab Parkhaven.</p>
                    )}
                    <p><span className="font-semibold">Baten-kant (geverifieerd met Bomenspotter):</span> de CO2-vastlegging, waterafvang, luchtzuivering en eurobaten zijn omgerekend per m² kroonoppervlak met kengetallen die zijn afgeleid uit echte per-boomwaarden in Bomenspotter (Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees; gebiedsmonster van 853 bomen rond de Parkhaven, geraadpleegd 15 november 2026). Volwassen bomen (kroon 40-60 m²): 1,32 kg CO2, 21,2 liter water, 8,7 gram luchtverontreiniging en € 15,97 aan jaarlijkse baten per m²; jonge aanplant (tot 20 m²): 1,46 kg CO2, 8,9 liter, 3,7 gram en € 8,19. De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. Eerdere kengetallen (0,12 kg CO2 en € 0,86 per m²) bleken bij deze controle circa 10x, resp. 20x te laag en zijn gecorrigeerd; de Parkhaven-zijde toont sindsdien exacte per-boomsommen. De verdampingskoeling is een indicatieve afleiding van de waterafvang: die neerslag verdampt grotendeels via het bladerdak (i-Tree-interceptiemodel) en elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte. Het kroonoppervlak in deze balans is bovendien het schaduwoppervlak bij middagzon: op de Parkhaven-zijde is dat gemeten (9.301 m² weg, circa 6.626 m² erbij volgroeid).</p>
                    <p><span className="font-semibold">Jonge bomen tellen nog nauwelijks mee:</span> de aanplant staat op de balans met de kroon die de bomen nú hebben. Een boom van vijf jaar oud bedekt gemiddeld nog maar een paar m²; de baten van aanplant groeien pas in de decennia daarna naar het niveau van een volwassen boom (gemiddeld {BOMEN_REGISTER.gemKroonM2.toString().replace(".", ",")} m² in het register).</p>
                    <p className="text-xs text-slate-500">
                      Bronnen:{" "}
                      <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
                      {" "}·{" "}
                      <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
                      {" "}·{" "}
                      <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
                      {" "}·{" "}
                      <a href="https://www.itreetools.org/documents/511/The_Benefits_of_Trees_Results_of_i-Tree_Eco_in_the_Netherlands.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">De baten van bomen: i-Tree Eco in Nederland</a>
                      . Kengetallen geraadpleegd 15 november 2026.
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* NHV-DOELEN */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconGavel className="h-4 w-4 text-emerald-700" /> NHV-doelstellingen voor de stad (artikel 8, Verordening (EU) 2024/1991)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Nulmeting</div>
              <p className="text-sm font-semibold text-slate-800">18 augustus 2024</p>
              <p className="text-xs text-slate-600">Inwerkingtreding van de Natuurherstelverordening: de boomkroonbedekking in stedelijk gebied is vanaf deze datum het uitgangspunt.</p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconChart className="h-3.5 w-3.5" /> Nu (april 2025)</div>
              <p className="text-sm font-semibold text-slate-800">{nf.format(KROON_OPP_HA)} ha boomkroon</p>
              <p className="text-xs text-slate-600">{KROON_PCT_GEMEENTE}% van het gemeentegebied · {KROON_PCT_STED}% in het hele stedelijke gebied (excl. haven- en industriegebied).</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconCheck className="h-3.5 w-3.5" /> Tot 2030</div>
              <p className="text-sm font-semibold text-emerald-900">Geen nettoverlies van boomkroonbedekking</p>
              <p className="text-xs text-emerald-800">De boomkroonbedekking en stedelijke groene ruimte mogen niet dalen onder het niveau van de nulmeting.</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Vanaf 1 januari 2031</div>
              <p className="text-sm font-semibold text-emerald-900">Toenemende trend</p>
              <p className="text-xs text-emerald-800">Elke zes jaar aantoonbaar meer boomkroonbedekking, tot het bevredigende niveau is bereikt.</p>
            </li>
          </ol>
          <p className="mt-3 text-xs text-slate-500">
            Deze doelen gelden binnen de officiële stedelijke ecosysteemgebieden van de NHV ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Natuurherstelverordening — Cobra Groeninzicht</a>
            {" "}·{" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Meting boomkroonbedekking — Klimaateffectatlas</a>
          </p>
        </CardContent>
      </Card>

      {/* Wijkkaart boomkroonoppervlakte */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconMapPin className="h-5 w-5 text-emerald-700" /> Netto boomkroonoppervlakte per wijk</CardTitle>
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
                    onClick={() => setSelWijk(selWijk === p.key ? null : p.key)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(selWijk === p.key ? null : p.key); } }}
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
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#14532d" }} /> ≥ 30% — voldoet aan 30%-norm</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#22c55e" }} /> 20–30%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#fbbf24" }} /> 10–20%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#f97316" }} /> &lt; 10% — vergroeningsopgave</span>
          </div>
          {selWijk && (() => {
            const info = WIJK_INFO[selWijk];
            const positief = info.mutatie?.startsWith("+");
            const negatief = info.mutatie?.startsWith("-");
            return (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: kroonKleur(info.pct) }} />
                  <span className="font-bold text-slate-900">{info.naam}</span>
                  {positief ? (
                    <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> Toegenomen (bomenbestand 2025)</Badge>
                  ) : negatief ? (
                    <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> Afgenomen (bomenbestand 2025)</Badge>
                  ) : (
                    <Badge variant="outline" className="text-slate-600">Mutatie 2025: onbekend</Badge>
                  )}
                  <span className="ml-auto text-sm font-semibold text-slate-700">{info.opp} · {info.ha} ha boomkroon · {String(info.pct).replace(".", ",")}% bedekking</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-800">{kroonStatusTekst(info.pct, selWijk)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {info.mutatie
                    ? `Bomenbestand-mutatie 2025: ${info.mutatie}. Bron: bomenbalans gemeente Rotterdam. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting.`
                    : "Voor dit gebied is uit de bomenbalans 2025 geen aparte mutatie bekend; het bomenbestand bleef hier nagenoeg gelijk. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting."}
                  {" "}De NHV verplicht vanaf 2031 een toenemende trend in de boomkroonbedekking.
                </p>
              </div>
            );
          })()}
          <p className="mt-3 text-xs text-slate-500">
            Boomkroonbedekking per wijk: meting april 2025 ({" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Klimaateffectatlas — Bomen per buurt</a>
            ), wijkvormen op basis van CBS-wijken. Klik op een wijk (of Tab + Enter) voor de netto-uitkomst. NHV (EU) 2024/1991, art. 8: geen nettoverlies tot 2030, elke 6 jaar aantoonbaar toenemende trend vanaf 2031.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconChart className="h-4 w-4 text-emerald-700" /> Overzicht per wijk en stadsdeel
            <button
              type="button"
              className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkTabelOpen((o) => !o)}
              aria-expanded={wijkTabelOpen}
              aria-controls="wijk-tabel"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkTabelOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkTabelOpen ? "Inklappen" : "Uitklappen"}
            </button>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkRestOpen((o) => !o)}
              aria-expanded={wijkRestOpen}
              aria-controls="wijk-rest"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkRestOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkRestOpen ? "Stadsdelen verbergen" : "Stadsdelen en totaal"}
            </button>
          </CardTitle>
        </CardHeader>
        {wijkTabelOpen && (
        <CardContent className="space-y-3" id="wijk-tabel">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2 font-semibold">Wijk / stadsdeel</th>
                  <th className="px-3 py-2 text-right font-semibold">ha boomkroon</th>
                  <th className="px-3 py-2 text-right font-semibold">% bedekking</th>
                  <th className="px-3 py-2 font-semibold">Trend bomenbestand 2025</th>
                  <th className="px-3 py-2 font-semibold">T.o.v. 30%-norm</th>
                </tr>
              </thead>
              <tbody>
                {(wijkRestOpen
                  ? WIJK_TABEL
                  : WIJK_TABEL.filter((r) => r.soort === "wijk").sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
                ).map((r) => {
                  const status = kroonStatusKort(r.pct);
                  if (r.soort === "deel") {
                    return (
                      <tr key={`deel-${r.naam}`} className="border-b border-slate-200 bg-emerald-50/60">
                        <td className="px-3 py-2 font-bold text-slate-900">
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: STADSDEEL_KLEUR[r.naam] }} />
                          {r.naam}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{r.ha} ha</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2 text-xs text-slate-500">som van wijken</td>
                        <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  if (r.soort === "totaal") {
                    return (
                      <tr key="totaal" className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                        <td className="px-3 py-2.5 text-slate-900">{r.naam}</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{r.ha} ha</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-500">alle wijken samen</td>
                        <td className="px-3 py-2.5"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  const geselecteerd = selWijk === r.key;
                  return (
                    <tr
                      key={r.key}
                      tabIndex={0}
                      role="button"
                      aria-label={`${r.naam}: ${r.ha} hectare boomkroon, ${String(r.pct).replace(".", ",")}% bedekking. Enter om deze wijk op de kaart te selecteren.`}
                      onClick={() => setSelWijk(geselecteerd ? null : (r.key ?? null))}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(geselecteerd ? null : (r.key ?? null)); } }}
                      className={`cursor-pointer border-b border-slate-100 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${geselecteerd ? "bg-emerald-50" : ""}`}
                    >
                      <td className="px-3 py-2 pl-6 text-slate-700">{r.naam}</td>
                      <td className="px-3 py-2 text-right text-slate-700">{r.ha} ha</td>
                      <td className="px-3 py-2 text-right text-slate-700">{String(r.pct).replace(".", ",")}%</td>
                      <td className="px-3 py-2">
                        {r.mutatie ? (
                          r.mutatie.startsWith("+") ? (
                            <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> {r.mutatie} bomen</Badge>
                          ) : (
                            <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> {r.mutatie.replace("-", "−")} bomen</Badge>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">geen aparte mutatie bekend</span>
                        )}
                      </td>
                      <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Klik op een wijk (of Tab + Enter) om deze ook op de kaart hierboven te selecteren.
          </p>
          {wijkRestOpen && (
            <p className="text-xs text-slate-500" id="wijk-rest">
              Stadsdelen volgens de CBS/OIS-indeling van Rotterdam (Centrum, West, Noord, Oost, Zuid); het haven- en bedrijventerrein staat apart en telt zwaar mee in het totaal ({WIJK_INFO["HAV"].ha} ha op 153,3 km²). Boomkroon: meting april 2025 (Klimaateffectatlas). Trend = mutatie bomenbestand uit de bomenbalans 2025.
            </p>
          )}
        </CardContent>
        )}
      </Card>

      {/* Trendgrafiek */}
      <Card>
        <CardHeader>
          <CardTitle>Bomenbestand: geplant, gekapt en bomen in beheer (2021–2025)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={BOMEN_TREND}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="jaar" />
              <YAxis yAxisId="links" tickFormatter={(v: number) => `${v / 1000}k`} />
              <YAxis yAxisId="rechts" orientation="right" domain={[160000, 172000]} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value: number, name: string) => [nf.format(value), name === "stand" ? "Bomen in beheer" : name === "geplant" ? "Geplant" : "Gekapt"]}
              />
              <Legend formatter={(v: string) => (v === "stand" ? "Bomen in beheer (rechts)" : v === "geplant" ? "Geplant" : "Gekapt")} />
              <Bar yAxisId="links" dataKey="geplant" fill={THEME.voor} radius={[4, 4, 0, 0]} />
              <Bar yAxisId="links" dataKey="gekapt" fill={THEME.tegen} radius={[4, 4, 0, 0]} />
              <Line yAxisId="rechts" type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={3} dot={{ r: 4 }} />
            </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">Balken (links): nieuw aangeplante bomen en gerooide bomen volgens het inboetprogramma (vervanging van dode en zieke bomen); 2025: kap = bomen in verleende kapvergunningen (nog niet per se allemaal uitgevoerd, inclusief particuliere bomen). Lijn (rechts): bomen in beheer volgens de jaarlijkse bomenbalans (Stadsbeheer), per 1 januari van het opvolgende jaar. Let op: geplant - gekapt is niet gelijk aan de jaarmutatie van de lijn (+536 in 2024, +1.155 in 2025), omdat bomen ook verdwijnen door ruimtelijke projecten, uitgifte en overdracht van gebied. Aanplant en kap over 2023, en aanplant over 2025, zijn niet afzonderlijk gepubliceerd. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (Stadsbeheer) en verleende kapvergunningen, geteld in officiële gemeentebladpublicaties (verzameld door Stichting Rotterdam Natuurlijk!).</p>
        </CardContent>
      </Card>

      {/* Eén interactieve kaart: live gemeentedata plus Bomenspotter-meldingen; gemeentekaart 760px hoog */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <IconMapPin className="h-4 w-4 text-emerald-700" /> Bomen en kapvergunningen op de kaart
            <span className={liveOk ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800" : "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500"}>
              {liveOk ? "Live opgehaald" : laden ? "Live ophalen…" : `Momentopname ${LIVE_SNAPSHOT.dag}`}
            </span>
            <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="ml-auto text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bomenspotter.nl ↗</a>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {typeTelling.geplant} meldingen: bomen erbij</Badge>
            <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {typeTelling.gekapt} meldingen: bomen weg</Badge>
            <Badge className="bg-amber-100 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> {typeTelling.ziek} melding: zieke of dode bomen</Badge>
            {laden ? (
              <>
                <SkeletonBadge />
                <SkeletonBadge />
              </>
            ) : (
              <>
                <Badge className="border border-emerald-300 bg-white text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {nf.format(liveBomen)} bomen in het gemeentelijk register</Badge>
                <Badge className="border border-red-500 bg-white text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {liveKapAantal} bomen met kapvergunning: {liveKapVerleend} verleend · {liveKapAangevraagd} aangevraagd</Badge>
              </>
            )}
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
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter meldingen op type">
                {(["geplant", "gekapt", "ziek"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = MELDINGEN.filter((m) => m.type === t).length;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "geplant" ? "border-emerald-600 bg-emerald-100 text-emerald-800"
                        : aan && t === "gekapt" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                {laden ? (
                  <>
                    <SkeletonBadge />
                    <SkeletonBadge />
                  </>
                ) : liveOk && (["kapVerleend", "kapAangevraagd"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = t === "kapVerleend" ? liveKapVerleend : liveKapAangevraagd;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "kapVerleend" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                <span className="ml-auto text-xs text-slate-500">{kaartMeldingen.length} van {alleKaartMeldingen.length} op de kaart</span>
              </div>
              <MeldingenKaart meldingen={kaartMeldingen} geselecteerd={selMelding} onSelect={(id) => setSelMelding(selMelding === id ? null : id)} />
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
                Donkerrode en oranje stippen zijn live kapvergunningen uit het officiële register van de gemeente, op hun exacte locatie; elke stip is precies één boom ({liveKapVerwijderen}× boom verwijderen, {liveKapSnoei}× zware snoei). De overige meldingen (verleende kapvergunningen uit officiële publicaties en bomenbalans-cijfers) staan indicatief op de wijk geschat: die 12 kapmeldingen omvatten samen ±656 bomen en de 3 meldingen "bomen erbij" samen 785 bomen. Zelf een boom melden (bomen erbij, bomen weg, ziek of dood) of boomgegevens opvragen kan op{" "}
                <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Bomenspotter</a>{" "}
                (login nodig) en{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">de officiële kapvergunningenkaart van de gemeente</a>{" "}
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
      <Dialog open={kroonOpen} onOpenChange={setKroonOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-left text-xl">Netto boomkroonoppervlakte: details</DialogTitle>
            <p className="text-left text-sm text-slate-600">Meting april 2025 (Klimaateffectatlas — Bomen per buurt, alle 92 Rotterdamse buurten) · maatstaf: artikel 8 Natuurherstelverordening.</p>
          </DialogHeader>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} ha</div>
                <div className="text-xs text-slate-600">totale boomkroonoppervlakte</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_GEMEENTE}%</div>
                <div className="text-xs text-slate-600">van het gemeentegebied</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_M2_PER_INWONER} m²</div>
                <div className="text-xs text-slate-600">boomkroon per Rotterdammer</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_STED}%</div>
                <div className="text-xs text-slate-600">in het hele stedelijke gebied</div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroon naar terreintype</h4>
              <div className="space-y-2">
                {KROON_PER_TYPE.map((t) => (
                  <div key={t.label} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs text-slate-500 sm:w-56">{t.label}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${t.label}: ${t.deel}%`}>
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: `${t.deel}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{nf.format(t.ha)} ha · {t.deel}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroonbedekking per wijk (CBS-wijkindeling)</h4>
              <div className="space-y-1.5">
                {KROON_PER_WIJK.map((w) => (
                  <div key={w.wijk} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs font-medium text-slate-700 sm:w-44">{w.wijk}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${w.wijk}: ${w.pct}% boomkroonbedekking`}>
                      <div className={`h-full rounded-full ${w.pct < 10 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${(w.pct / 30.9) * 100}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{w.pct.toFixed(1).replace(".", ",")}% · {nf.format(w.ha)} ha</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Onder 10% boomkroonbedekking wijst de 3-30-300 Vuistregel (minimaal 30% in woonbuurten) op een vergroeningsopgave. Haven- en bedrijventerreinen: Botlek, Europoort/Maasvlakte, Waalhaven, Eemhaven, Vondelingenplaat e.a.</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconGavel className="h-3.5 w-3.5" /> NHV-artikel 8</div>
              <p className="text-sm text-emerald-900">Tot 2030: geen nettoverlies van boomkroonbedekking en stedelijke groene ruimte. Vanaf 1 januari 2031: elke zes jaar een toenemende trend. De eis geldt binnen de officiële stedelijke ecosysteemgebieden; de Rotterdamse havengebieden vallen daar grotendeels buiten.</p>
            </div>

            <p className="text-xs text-slate-500">
              Methode: sommatie van de boomkroonoppervlaktes van alle 92 Rotterdamse buurten uit de{" "}
              <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Klimaateffectatlas — Bomen per buurt (april 2025)</a>.{" "}
              Voor de officiële NHV-beoordeling gebruikt de EU de Copernicus-afbakening van stedelijke ecosysteemgebieden; die kan iets afwijken van deze gemeentebrede meting.{" "}
              <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Natuurherstelverordening — Cobra Groeninzicht</a>.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
