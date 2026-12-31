import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconArrowTrendDown, IconChart, IconGavel, IconLeaf } from "@/lib/icons";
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
          <p className="mt-2 text-sm font-semibold text-slate-900">Meer inzicht nodig om bomenkap te voorkomen?</p>
          <p className="mt-1">Stichting Rotterdam Natuurlijk! kan uitgebreidere berekeningen en overzichten aanleveren. Daarmee brengen we in beeld wat de gevolgen van bomenkap zijn voor het groen en de ecosysteemdiensten in een wijk. Deze informatie kan helpen om bomenkap te voorkomen en betere keuzes te maken.</p>
          <p className="mt-1">Wil je hier meer over weten of gebruikmaken van onze kennis? Neem dan contact met ons op via <a href="mailto:info@rotterdamnatuurlijk.nl" className={LINK}>info@rotterdamnatuurlijk.nl</a>.</p>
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
