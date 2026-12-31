import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconArrowTrendDown, IconChart, IconGavel, IconLeaf } from "@/lib/icons";
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LAATST_BIJGEWERKT, THEME } from "@/model/config";
import { nf } from "@/model/raads";
import { BOOM_GROEI, ITREE, WIJK_INFO } from "@/model/stedelijk";

/* ==========================================================================
   KAP-CALCULATOR — standalone pagina (kap-calculator.html).
   Schat het verlies aan ecosysteemdiensten bij kap van N bomen in een wijk,
   met dezelfde per-m²-waarden als de wijk-KPI's en het Parkhaven-scenario
   (i-Tree NL + EuroTrees). Het gaat om schattingen, geen exacte wetenschap.
   ========================================================================== */

const KLASSEN = [
  { key: "klein", label: "Kleine boom (kroondiameter tot 4 m)", d: 3 },
  { key: "middel", label: "Middelgrote boom (4–8 m)", d: 6 },
  { key: "groot", label: "Grote boom (8–12 m)", d: 10 },
] as const;

const kroonM2 = (d: number) => (Math.PI * d * d) / 4;
const VOLGROEID_M2 = BOOM_GROEI[BOOM_GROEI.length - 1].m2; /* 57,3 m² bij 35 jaar */
const LINK = "font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600";

export default function KapCalculator() {
  const wijken = Object.keys(WIJK_INFO);
  const [wijk, setWijk] = useState<string>(wijken[0]);
  const [aantal, setAantal] = useState<number>(10);
  const [klasse, setKlasse] = useState<(typeof KLASSEN)[number]["key"]>("middel");

  const info = WIJK_INFO[wijk];
  const klasseInfo = KLASSEN.find((x) => x.key === klasse) ?? KLASSEN[1];

  const result = useMemo(() => {
    const kroon = Math.max(0, Math.round(aantal)) * kroonM2(klasseInfo.d);
    const wijkKroonM2 = info.ha * 10000;
    return {
      kroonM2: kroon,
      kroonHa: kroon / 10000,
      pctWijk: wijkKroonM2 > 0 ? (kroon / wijkKroonM2) * 100 : 0,
      co2KgJr: kroon * ITREE.co2KgPerM2,
      waterLJr: kroon * ITREE.waterLPerM2,
      luchtGJr: kroon * ITREE.luchtGPerM2,
      eurJr: kroon * ITREE.eurPerM2,
      herplant: Math.max(1, Math.ceil(kroon / VOLGROEID_M2)),
    };
  }, [aantal, klasseInfo, info]);

  /* Toekomstbeeld op basis van de invoer: na kap daalt de kroon van de wijk,
     daarna groeien de herplantbomen volgens de groeicurve (BOOM_GROEI) weer
     aan (halfvolwassen aangeplant = circa 12 jaar, zelfde als Parkhaven). */
  const groeiM2 = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    return laatste.m2 + ((laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd)) * (l - laatste.leeftijd);
  };
  const toekomst = useMemo(() => {
    const kapJaar = 2026;
    const startM2 = Math.max(0, info.ha * 10000 - result.kroonM2);
    const rows: { jaar: number; scenario: number; nu: number }[] = [];
    for (let jaar = 2026; jaar <= 2075; jaar++) {
      const l = jaar - kapJaar;
      const nieuwM2 = l < 0 ? 0 : result.herplant * Math.min(VOLGROEID_M2, groeiM2(12 + l));
      rows.push({ jaar, scenario: Math.round((startM2 + nieuwM2) / 100) / 100, nu: Math.round(info.ha * 100) / 100 });
    }
    return rows;
  }, [info, result]);
  /* Y-as zoomt in op het relevante bereik, anders liggen beide lijnen
     (bijna) over elkaar en is de scenario-dip niet zichtbaar. */
  const yMin = Math.floor((Math.min(...toekomst.map((r) => Math.min(r.scenario, r.nu))) - 0.5) * 100) / 100;
  const yMax = Math.ceil((Math.max(...toekomst.map((r) => Math.max(r.scenario, r.nu))) + 0.5) * 100) / 100;

  return (
    <div className="min-h-screen p-4 text-slate-900 sm:p-6" style={{ backgroundColor: THEME.bg }}>
      <div className="mx-auto max-w-3xl space-y-5">
        <header>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <IconArrowTrendDown className="h-6 w-6 text-rose-600" /> Kap-calculator: wat kost het kappen van bomen in jouw wijk?
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Vul in hoeveel bomen er gekapt dreigen te worden en hoe groot ze zijn. De calculator schat het verlies aan boomkroon en de
            ecosysteemdiensten die daarbij verloren gaan: schaduw/koeling, CO₂-vastlegging, wateropvang en luchtzuivering, plus de
            geschatte geldwaarde per jaar. Ook zie je hoeveel volgroeide bomen je zou moeten herplanten om dat verlies te compenseren.
          </p>
        </header>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-slate-500">Invoer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Wijk</span>
              <select
                value={wijk}
                onChange={(e) => setWijk(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                {wijken.map((key) => (
                  <option key={key} value={key}>{WIJK_INFO[key].naam} ({String(WIJK_INFO[key].pct).replace(".", ",")}% boomkroon)</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Aantal bomen dat gekapt wordt</span>
              <input
                type="number"
                min={0}
                max={100000}
                value={aantal}
                onChange={(e) => setAantal(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              />
            </label>
            <fieldset>
              <legend className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Grootte van de bomen</legend>
              <div className="flex flex-wrap gap-2">
                {KLASSEN.map((kl) => (
                  <button
                    key={kl.key}
                    type="button"
                    onClick={() => setKlasse(kl.key)}
                    aria-pressed={klasse === kl.key}
                    className={"rounded-lg border px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 " + (klasse === kl.key ? "border-emerald-600 bg-emerald-50 font-semibold text-emerald-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}
                  >
                    {kl.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
              <IconLeaf className="h-4 w-4" /> Wat gaat er verloren in {info.naam}?
              <Badge variant="outline" className="border-rose-300 bg-rose-50 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> schatting</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Boomkroonverlies</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">{nf.format(Math.round(result.kroonM2))} m² <span className="text-sm font-semibold text-slate-400">({result.kroonHa.toFixed(2).replace(".", ",")} ha)</span></p>
                <p className="mt-1 text-xs text-slate-600">Dat is {result.pctWijk.toFixed(2).replace(".", ",")}% van alle boomkroon in {info.naam} ({nf.format(info.ha)} ha, {String(info.pct).replace(".", ",")}% bedekking).</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Waarde per jaar (EuroTrees)</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">€ {nf.format(Math.round(result.eurJr))} <span className="text-sm font-semibold text-slate-400">/jr</span></p>
                <p className="mt-1 text-xs text-slate-600">m² kroon × € {String(ITREE.eurPerM2).replace(".", ",")}/m²/jr.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500"><IconChart className="mr-1 inline h-3.5 w-3.5" />CO₂-vastlegging</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">{nf.format(Math.round(result.co2KgJr))} kg <span className="text-sm font-semibold text-slate-400">CO₂/jr</span></p>
                <p className="mt-1 text-xs text-slate-600">m² kroon × {String(ITREE.co2KgPerM2).replace(".", ",")} kg/m²/jr.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500"><IconChart className="mr-1 inline h-3.5 w-3.5" />Wateropvang</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">{nf.format(Math.round(result.waterLJr))} L <span className="text-sm font-semibold text-slate-400">water/jr</span></p>
                <p className="mt-1 text-xs text-slate-600">m² kroon × {String(ITREE.waterLPerM2).replace(".", ",")} L/m²/jr.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500"><IconLeaf className="mr-1 inline h-3.5 w-3.5" />Luchtzuivering</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">{nf.format(Math.round(result.luchtGJr))} g <span className="text-sm font-semibold text-slate-400">fijnstof/jr</span></p>
                <p className="mt-1 text-xs text-slate-600">m² kroon × {String(ITREE.luchtGPerM2).replace(".", ",")} g/m²/jr.</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800"><IconGavel className="mr-1 inline h-3.5 w-3.5" />Herplant nodig</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">{result.herplant} <span className="text-sm font-semibold text-emerald-800">volgroeide bomen</span></p>
                <p className="mt-1 text-xs text-emerald-900/80">om {nf.format(Math.round(result.kroonM2))} m² kroon te compenseren (1 volgroeide boom ≈ {VOLGROEID_M2.toFixed(1).replace(".", ",")} m² na 35 jaar, groeicurve bomenregister).</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Let op: dit is een schatting op basis van gemiddelde per-m²-waarden. De werkelijke impact hangt af van soort, leeftijd en standplaats van de bomen.
              Bronnen: <a href="https://www.platform-itree-nederland.nl/" target="_blank" rel="noreferrer" className={LINK}>i-Tree NL</a>{" "}
              · <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className={LINK}>EuroTrees (Norminstituut Bomen)</a>{" "}
              · <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className={LINK}>Bomenregister gemeente Rotterdam (ArcGIS)</a>.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
              <IconChart className="h-4 w-4" /> Toekomstbeeld: kroonoppervlak in {info.naam} na kap + herplant (2026–2075)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={toekomst} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="jaar" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                  <YAxis domain={[yMin, yMax]} tickFormatter={(v: number) => v.toString().replace(".", ",") + " ha"} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(value: number, name: string) => [value.toFixed(2).replace(".", ",") + " ha", name === "scenario" ? "Kroon na kap + herplant (scenario)" : "Kroon nu (vóór kap)"]}
                    labelFormatter={(jaar: number) => "Jaar " + jaar}
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                  />
                  <Area type="monotone" dataKey="scenario" stroke={THEME.primair} fill={THEME.voor} fillOpacity={0.35} strokeWidth={2.5} name="Kroon na kap + herplant (scenario)" />
                  <Line type="monotone" dataKey="nu" stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Kroon nu (vóór kap)" />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Scenario bij {Math.max(0, Math.round(aantal))} {klasseInfo.label.toLowerCase()} in {info.naam}: de kroon zakt direct na kap naar {(Math.max(0, info.ha * 10000 - result.kroonM2) / 10000).toFixed(2).replace(".", ",")} ha en groeit daarna door herplant ({result.herplant} bomen, halfvolwassen aangeplant) volgens de groeicurve uit het bomenregister (BOOM_GROEI). Schatting, geen garantie.
            </p>
          </CardContent>
        </Card>

        <footer className="space-y-1 text-xs text-slate-500">
          <p>
            <a href={import.meta.env.BASE_URL} className={LINK}>← Terug naar het Groen Dashboard</a>
          </p>
          <p>Stichting Rotterdam Natuurlijk! · Laatst bijgewerkt: {LAATST_BIJGEWERKT}</p>
        </footer>
      </div>
    </div>
  );
}
