import { useState } from "react";
import { IconCheck, IconXmark, IconMinus, IconClock, IconEye } from "@/lib/icons";
import { ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BoomPictogram } from "@/components/common";
import { THEME } from "@/model/config";
import { nf } from "@/model/raads";
import { BOOM_GROEI, MONUMENTAAL, PARKHAVEN } from "@/model/stedelijk";

/* ==========================================================================
   TAB: COMPENSATIE — hoeveel nieuwe bomen compenseren één monumentale boom?
   Rekeneenheid: de gemiddelde volgroeide herplantboom uit de verplichte
   herplant bij de kapvergunning Parkhaven (Opa 5.1.1).
   ========================================================================== */
export default function CompensatieTab() {
  const [boomId, setBoomId] = useState("A");
  const [uitlegOpen, setUitlegOpen] = useState(false);
  const boom = MONUMENTAAL.bomen.find((b) => b.id === boomId) ?? MONUMENTAAL.bomen[0];
  /* Rekeneenheid: de gemiddelde volgroeide herplantboom uit de verplichte
     herplant bij de kapvergunning Parkhaven (Opa 5.1.1): 236 bomen in drie
     grootteklassen, baten berekend met de gemeten kengetallen per kroonklasse
     (Bomenspotter, i-Tree ECO NL + EuroTrees). */
  const hb = {
    co2: PARKHAVEN.verplichtCo2JrKg / PARKHAVEN.verplichtN,
    water: PARKHAVEN.verplichtWaterJrL / PARKHAVEN.verplichtN,
    lucht: (PARKHAVEN.verplichtLuchtJrKg * 1000) / PARKHAVEN.verplichtN,
    eur: PARKHAVEN.verplichtEurJr / PARKHAVEN.verplichtN,
  };
  const nCo2 = Math.ceil(boom.co2JrKg / hb.co2);
  const nWater = Math.ceil(boom.waterJrL / hb.water);
  const nLucht = Math.ceil(boom.luchtJrG / hb.lucht);
  const nEur = Math.ceil(boom.eurJr / hb.eur);
  /* Verdampingskoeling (indicatief): de waterafvang uit het i-Tree-
     interceptiemodel is grotendeels verdampte neerslag; elke verdampte
     liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte aan de omgeving. */
  const KOEL_KWH_PER_L = 0.68;
  const koeling = boom.waterJrL * KOEL_KWH_PER_L;
  /* Schaduw (indicatief): kroonoppervlak bij middagzon, afgeleid uit de
     waterafvang (24,1 liter per m2 voor volwassen kronen, Bomenspotter-
     kengetal; de luchtzuivering van 9,97 g per m2 komt op hetzelfde
     oppervlak uit, dus de afleiding is zelfconsistent). */
  const schaduwM2 = boom.waterJrL / 24.1;
  const eur2 = (v: number) => {
    const d = v.toFixed(2).split(".");
    return "€ " + nf.format(Number(d[0])) + "," + d[1];
  };
  const indicatoren = [
    { titel: "CO2-vastlegging", somTekst: `${nf.format(boom.co2JrKg)} kg CO2 per jaar`, perBoomTekst: "38,6 kg per nieuwe boom", n: nCo2 },
    { titel: "Waterafvang", somTekst: `${nf.format(boom.waterJrL)} liter per jaar`, perBoomTekst: "595 liter per nieuwe boom", n: nWater },
    { titel: "Afvang luchtverontreiniging", somTekst: `${nf.format(boom.luchtJrG)} gram per jaar`, perBoomTekst: "246 gram per nieuwe boom", n: nLucht },
    { titel: "Jaarlijkse boombaten", somTekst: `${eur2(boom.eurJr)} per jaar`, perBoomTekst: "€ 503,52 per nieuwe boom", n: nEur },
    { titel: "Verdampingskoeling (indicatief)", somTekst: `circa ${nf.format(Math.round(koeling))} kWh per jaar`, perBoomTekst: "circa 405 kWh per nieuwe boom", n: nWater },
  ];
  /* Toekomstbeeld-grafiek: dezelfde groeicurve als het tabblad Parkhaven
     (gemiddeld kroonoppervlak per leeftijdscohort uit het Rotterdamse
     bomenregister), aangeplant in 2027 met een voorsprong van 12 groeijaren.
     De compenserende bomen zijn naar rato verdeeld over de drie
     grootteklassen van de verplichte herplant (40 groot, 99 middelgroot,
     97 klein). Per kroonklasse gelden de gemeten kengetallen uit het
     853-bomen gebiedsmonster van Bomenspotter (i-Tree ECO NL + EuroTrees);
     bij doorgroei geldt de klasse waarin de kroon op dat moment valt
     (incl. de volwassen klasse 40-60 m²). */
  const groeiM2C = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const COMP_KENGETALLEN = [
    { maxM2: 20, co2: 1.46, water: 8.9, lucht: 3.74, eur: 8.19 },
    { maxM2: 40, co2: 1.49, water: 20.9, lucht: 8.6, eur: 16.08 },
    { maxM2: 60, co2: 1.32, water: 21.2, lucht: 8.7, eur: 15.97 },
    { maxM2: Infinity, co2: 1.25, water: 24.1, lucht: 9.97, eur: 21.71 },
  ];
  const aanplantJaar = 2027;
  const mixBaten = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur") => {
    if (t < aanplantJaar) return 0;
    const l = t - aanplantJaar;
    return PARKHAVEN.verplichtKlassen.reduce((som, k) => {
      const cap = (Math.PI * ((k.dMin + k.dMax) / 2) ** 2) / 4;
      const kroon = Math.min(cap, groeiM2C(12 + l));
      const kg = COMP_KENGETALLEN.find((x) => kroon <= x.maxM2) ?? COMP_KENGETALLEN[COMP_KENGETALLEN.length - 1];
      return som + ((nB * k.n) / PARKHAVEN.verplichtN) * kroon * kg[key];
    }, 0);
  };
  const pctVoor = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => (100 * mixBaten(nB, t, key)) / doel;
  const toekomstPct: { jaar: number; co2: number; water: number; lucht: number; eur: number }[] = [];
  for (let t = 2026; t <= 2075; t++) {
    toekomstPct.push({
      jaar: t,
      co2: Math.round(pctVoor(nCo2, t, "co2", boom.co2JrKg) * 10) / 10,
      water: Math.round(pctVoor(nWater, t, "water", boom.waterJrL) * 10) / 10,
      lucht: Math.round(pctVoor(nLucht, t, "lucht", boom.luchtJrG) * 10) / 10,
      eur: Math.round(pctVoor(nEur, t, "eur", boom.eurJr) * 10) / 10,
    });
  }
  const compleetJaar = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    for (let t = 2026; t <= 2075; t++) if (pctVoor(nB, t, key, doel) >= 100) return t;
    return null;
  };
  const compleet = {
    co2: compleetJaar(nCo2, "co2", boom.co2JrKg),
    water: compleetJaar(nWater, "water", boom.waterJrL),
    lucht: compleetJaar(nLucht, "lucht", boom.luchtJrG),
    eur: compleetJaar(nEur, "eur", boom.eurJr),
  };
  const compleetJaren = [compleet.co2, compleet.water, compleet.lucht, compleet.eur].filter((x): x is number => x !== null);
  /* Gevoeligheid van de compleet-jaren: mixBaten is lineair in de
     kengetallen, dus kengetallen x1,02 komt overeen met een 2% lager
     doel (eerder compleet) en x0,98 met een 2% hoger doel (later). */
  const band = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    const van = compleetJaar(nB, key, doel / 1.02);
    const tot = compleetJaar(nB, key, doel / 0.98);
    return `${van ?? "na 2075"} tot ${tot ?? "na 2075"}`;
  };
  /* Terugbouw van de vastgelegde CO2-voorraad, parallel aan de groei
     van de bomen die de jaarlijkse CO2-vastlegging compenseren. */
  const voorraadJaar = (() => {
    let cum = 0;
    for (let t = aanplantJaar; t <= 2075; t++) {
      cum += mixBaten(nCo2, t, "co2");
      if (cum >= boom.vastgelegdeCo2Kg) return t;
    }
    return null;
  })();
  const voorraadTekst = voorraadJaar
    ? `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op: volgens het groeiscenario is die voorraad rond ${voorraadJaar} volledig teruggebouwd, in dezelfde periode waarin ook de jaarlijkse baten terugkomen.`
    : `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op; binnen dit scenario is die voorraad nog niet volledig teruggebouwd.`;
  const compleetCards = [
    { kop: "CO2-vastlegging", n: nCo2, jaar: compleet.co2, gevoeligheid: band(nCo2, "co2", boom.co2JrKg), kleur: "border-emerald-300 bg-white", txt: "text-emerald-800" },
    { kop: "Waterafvang", n: nWater, jaar: compleet.water, gevoeligheid: band(nWater, "water", boom.waterJrL), kleur: "border-sky-200 bg-sky-50", txt: "text-sky-800" },
    { kop: "Luchtzuivering", n: nLucht, jaar: compleet.lucht, gevoeligheid: band(nLucht, "lucht", boom.luchtJrG), kleur: "border-amber-200 bg-amber-50", txt: "text-amber-800" },
    { kop: "Jaarlijkse boombaten", n: nEur, jaar: compleet.eur, gevoeligheid: band(nEur, "eur", boom.eurJr), kleur: "border-slate-300 bg-slate-50", txt: "text-slate-800" },
  ];
  const stappen = [
    { jaar: "2 nov 2026", titel: "Kap", tekst: `${boom.naam} is gekapt en verliest meteen al zijn jaarlijkse baten: ${nf.format(boom.co2JrKg)} kg CO2-vastlegging, ${nf.format(boom.waterJrL)} liter waterafvang, ${nf.format(boom.luchtJrG)} gram luchtzuivering en ${eur2(boom.eurJr)} aan boombaten.` },
    { jaar: "Aanplant", titel: "Halfvolwassen start", tekst: "Nieuwe bomen (stamomtrek 30/35 cm) starten met circa 9 m² kroon: een voorsprong van 12 groeijaren, maar nog lang niet op eindmaat." },
    { jaar: "rond 2038", titel: "Middelgrote klas volgroeid", tekst: "Herplantbomen met een kroondiameter van 4 tot 8 m staan op eindmaat en leveren hun volgroeide baten." },
    { jaar: `rond ${voorraadJaar ?? 2075}`, titel: "CO2-voorraad teruggebouwd", tekst: voorraadTekst },
    { jaar: "rond 2063", titel: "Grote klas volgroeid", tekst: "Pas als ook de bomen van 8 tot 12 m kroon volgroeid zijn, tellen de compenserende bomen volledig mee." },
  ];
  return (
    <div className="space-y-4">
      {/* INTRO */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Memo Stichting Rotterdam Natuurlijk! · {MONUMENTAAL.memoDatum}</div>
            <h2 className="mt-1 text-xl font-extrabold text-emerald-900">1 monumentale boom = {nEur} nieuwe bomen</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">Op {MONUMENTAAL.kapDatum} zijn aan de {MONUMENTAAL.locatie} minstens {MONUMENTAAL.gekaptN} bomen gekapt. Twee daarvan, Boom A en Boom B, hadden stamdiameters rond of boven de gemeentelijke grens voor monumentale bomen van {MONUMENTAAL.criteriumCm} cm. Dit tabblad laat met Boom A als voorbeeldboom zien hoeveel nieuwe, volgroeide bomen er nodig zijn om één van deze bomen te compenseren, per indicator en inclusief de tijd die dat kost.</p>
          </div>
          <div className="flex shrink-0 gap-2" role="group" aria-label="Kies een boom">
            {MONUMENTAAL.bomen.map((b) => (
              <button
                key={b.id}
                onClick={() => setBoomId(b.id)}
                aria-pressed={boomId === b.id}
                className={"rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 " + (boomId === b.id ? "bg-emerald-700 text-white shadow-md" : "border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100")}
              >
                {b.naam}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* BOOMPROFIEL */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{boom.naam}</h3>
            <p className="mt-0.5 text-sm text-slate-600">{boom.metingen}.</p>
          </div>
          <span className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold " + (boom.monumentaal === "wel" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
            {boom.monumentaal === "wel" ? <IconCheck className="h-3.5 w-3.5" /> : <IconMinus className="h-3.5 w-3.5" />}
            {boom.monumentaal === "wel" ? "Voldoet aan criterium > 115 cm" : "Grensgeval: circa 115 cm"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Vastgelegde CO2 (voorraad)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.vastgelegdeCo2Kg)} kg</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">CO2-vastlegging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.co2JrKg)} kg/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Waterafvang</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.waterJrL)} l/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Verdampingskoeling (indicatief)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(koeling))} kWh/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Afvang luchtverontreiniging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.luchtJrG)} g/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Jaarlijkse boombaten</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{eur2(boom.eurJr)}/jr</div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Baten herberekend met{" "}
          <a href={boom.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter ({boom.naam})</a>
          {" "}op basis van de nagemeten actuele stamdiameters (i-Tree ECO NL + EuroTrees; overgenomen uit het memo van {MONUMENTAAL.memoDatum}).
        </p>
      </Card>

      {/* SCHADUW & TEMPERATUUR (INDICATIEF) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw en temperatuur (indicatief)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(schaduwM2))} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">schaduw bij middagzon: het kroonoppervlak van {boom.naam}, afgeleid uit de waterafvang (24,1 liter per m² voor volwassen kronen; de luchtzuivering komt op hetzelfde oppervlak uit)</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">zomerse piektemperatuur 1-5°C lager (US EPA)</span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">tot 2,6°C luchtverkoeling (TU Delft, i-Tree 2.0-NL)</span>
          </div>
        </div>
      </Card>

      {/* SCHADUW (GEMETEN KROON) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw (gemeten kroon)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(PARKHAVEN.bsKroonM2)} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">gemeten kroonoppervlak van alle {PARKHAVEN.bsN} kapbomen bij de Parkhaven/Parkkade (gemiddeld 58,5 m² per boom; Bomenspotter, i-Tree ECO NL): hun schaduw bij middagzon</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">volgroeide herplant circa {nf.format(PARKHAVEN.verplichtKroonM2)} m² (71%)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
          </div>
        </div>
      </Card>

      {/* COMPENSATIE-REKENING */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-800">Hoeveel nieuwe bomen compenseren {boom.naam}?</h3>
          <span className="text-xs text-slate-500">volgroeide herplantbomen, per indicator naar boven afgerond</span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {indicatoren.map((ind) => (
            <div key={ind.titel} className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">{ind.titel}</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tabular-nums text-emerald-700">{ind.n}</span>
                <span className="text-sm font-semibold text-slate-600">nieuwe bomen</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{ind.somTekst} ÷ {ind.perBoomTekst}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(ind.n, 25) }).map((_, i) => (
                  <BoomPictogram key={i} className="h-5 w-5 text-emerald-600" />
                ))}
                {ind.n > 25 ? <span className="text-xs font-bold text-emerald-700">+{ind.n - 25}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold">Samengeteld:</span>{" "}Boom A vraagt 10 (CO2-vastlegging) tot 21 (jaarlijkse boombaten) nieuwe bomen, Boom B 7 tot 9. Voor beide bomen samen is dat per indicator 17 tot 30 volgroeide herplantbomen. Pas als die bomen volgroeid zijn, leveren ze samen wat Boom A en Boom B nu elk jaar al leverden. De verdampingskoeling (indicatief) beweegt evenredig mee met de waterafvang en vraagt daarom dezelfde bomen en dezelfde tijd.
        </p>
      </Card>

      {/* TOEKOMSTBEELD-GRAFIEK */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: wanneer is de compensatie compleet?
            <span className="font-medium text-slate-500">scenario: nieuwe bomen halfvolwassen aangeplant in {aanplantJaar}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld compensatie ${boom.naam}: direct na de kap leveren de nieuwe bomen nog bijna niets. Rond 2038 is de middelgrote klas volgroeid en staat de compensatie ruwweg tussen de 60 en 80 procent. Pas rond ${compleetJaren.length ? Math.max(...compleetJaren) : 2075} halen de compenserende bomen samen het niveau van ${boom.naam}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomstPct} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 120]} width={38} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [`${Math.round(value)}% van het oude niveau`, name]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <ReferenceLine y={100} stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" label={{ value: `niveau van ${boom.naam}`, position: "insideTopRight", fontSize: 10, fill: THEME.tegen }} />
                <Line type="monotone" dataKey="co2" stroke="#15803d" strokeWidth={2.5} dot={false} name={`CO2-vastlegging (${nCo2} bomen)`} />
                <Line type="monotone" dataKey="water" stroke="#0369a1" strokeWidth={2.5} dot={false} name={`Waterafvang (${nWater} bomen)`} />
                <Line type="monotone" dataKey="lucht" stroke="#b45309" strokeWidth={2.5} dot={false} name={`Luchtzuivering (${nLucht} bomen)`} />
                <Line type="monotone" dataKey="eur" stroke="#334155" strokeWidth={2.5} dot={false} name={`Jaarlijkse boombaten (${nEur} bomen)`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {compleetCards.map((c) => (
              <div key={c.kop} className={`rounded-xl border p-3 ${c.kleur}`}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{c.kop} ({c.n} bomen)</p>
                <p className={`mt-1 text-lg font-extrabold tabular-nums ${c.txt}`}>{c.jaar ? `compleet rond ${c.jaar}` : "niet binnen het scenario"}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">gevoeligheid (±2% kengetallen): {c.gevoeligheid}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">middelgrote klas volgroeid rond 2038, grote klas rond 2063</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de lijnen tonen per indicator de bomen die nodig zijn voor die indicator, als percentage van wat {boom.naam} per jaar leverde. De compenserende bomen groeien langs de groeicurve uit het Rotterdamse bomenregister (aangeplant in {aanplantJaar}, voorsprong 12 groeijaren) en zijn naar rato verdeeld over de drie grootteklassen van de verplichte herplant (40 groot, 99 middelgroot, 97 klein), met de gemeten kengetallen per kroonklasse. Die groeicurve volgt het bomenregister tot een leeftijd van 35 jaar en is daarna rechtlijnig geëxtrapoleerd; omdat echte bomen op latere leeftijd vaak langzamer doorgroeien, liggen de compleet-jaren eerder aan de late kant. {compleetJaren.length > 1 ? `Het oude niveau wordt gehaald tussen ${Math.min(...compleetJaren)} en ${Math.max(...compleetJaren)}.` : ""} De CO2-voorraad die al in {boom.naam} vastlag, is in deze grafiek niet meegenomen; het tijdpad hieronder laat zien dat die voorraad parallel aan de groei terugkomt.
          </p>
        </CardContent>
      </Card>

      {/* TIJDPAD */}
      <Card className="p-5">
        <h3 className="text-lg font-bold text-slate-800">Wanneer is de compensatie compleet?</h3>
        <ol className="mt-4 space-y-3">
          {stappen.map((st, i) => (
            <li key={st.jaar} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">{i + 1}</span>
              <div>
                <span className="text-sm font-bold text-emerald-800">{st.jaar} · {st.titel}</span>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{st.tekst}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Scenario, geen zekerheid: de rekeneenheid is de herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (Opa 5.1.1). De daadwerkelijke herplant en soortenkeuze voor de Parkkade zijn nog niet openbaar; de groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister, tot 35 jaar; daarna is de curve rechtlijnig geëxtrapoleerd. De terugbouw van de CO2-voorraad loopt parallel aan de groei en is in het tijdpad meegerekend.</p>
      </Card>

      {/* UITLEG EN BRONNEN */}
      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de vergelijking is opgebouwd:</span> de rekeneenheid is de gemiddelde volgroeide herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (voorschriften omgevingsplanactiviteit, onderdeel 5.1.1): minimaal 236 bomen in drie grootteklassen. Volgroeid levert zo'n boom gemiddeld 38,6 kg CO2-vastlegging, 595 liter waterafvang, 246 gram luchtzuivering en € 503,52 aan jaarlijkse boombaten (kengetallen per kroonklasse uit het 853-bomen gebiedsmonster van Bomenspotter, i-Tree ECO NL + EuroTrees; dezelfde basis als het tabblad Parkhaven). Het benodigde aantal bomen is per indicator berekend als de baten van de gekapte boom gedeeld door die van de herplantboom, naar boven afgerond.</p>
          <p><span className="font-semibold">Baten van Boom A en Boom B:</span> overgenomen uit het memo van Stichting Rotterdam Natuurlijk! (9 november 2026), herberekend met Bomenspotter op basis van de nagemeten actuele stamdiameters. Het zijn modelmatige, indicatieve schattingen van jaarlijkse baten en geen vastgesteld schadebedrag.</p>
          <p><span className="font-semibold">Koeling (indicatief):</span> een aparte koelingspost bestaat niet in de Bomenspotter-gegevens. De waterafvang is echter grotendeels verdampte neerslag (i-Tree-interceptiemodel); elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) warmte. Daarmee leverde Boom A indicatief circa 6.256 kWh per jaar aan verdampingskoeling en Boom B circa 2.516 kWh; een volgroeide herplantboom circa 405 kWh. Omdat dit evenredig meebeweegt met de waterafvang, vraagt de koeling dezelfde bomen en dezelfde tijd (16 voor Boom A, compleet rond 2061; 7 voor Boom B, rond 2054). Schaduw en de daadwerkelijke temperatuurdaling op de locatie zitten hier niet in: boomkroonschaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, en verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C; i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling door bomen. Dat zijn generieke onderzoeksbanden, geen per boom gemeten waarden.</p>
          <p><span className="font-semibold">Schaduw (indicatief):</span> het schaduwoppervlak bij middagzon is gelijk aan het kroonoppervlak. Dat is voor Boom A en Boom B niet rechtstreeks gemeten, maar wel afgeleid: de waterafvang en de luchtzuivering uit Bomenspotter zijn per m² kroon gerekend met de kengetallen voor volwassen kronen (24,1 liter resp. 9,97 gram per m²), en beide komen voor Boom A uit op 382 resp. 381 m² en voor Boom B op 154 m². De daadwerkelijke temperatuurdaling op de locatie is niet gemeten; de banden zijn uit onderzoek: schaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C, en i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling.</p>
          <p><span className="font-semibold">Monumentale status:</span> de gemeente hanteert onder meer als criterium voor uniciteit een stamdoorsnede van meer dan 115 cm (gemeentelijke webpagina monumentale bomen); de APV Rotterdam (art. 4:11b) geeft monumentale bomen in het openbaar groen bijzondere bescherming. Boom A meet 141 cm (op 115 cm boven maaiveld) en circa 125 cm (op circa 130 cm boven maaiveld) en voldoet daarmee op basis van de beschikbare metingen; voor Boom B is circa 115 cm gemeten en kan op die waarde alleen niet worden geconcludeerd dat het criterium is gehaald.</p>
          <p><span className="font-semibold">Tijd:</span> de nieuwe bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon): een voorsprong van 12 groeijaren op de groeicurve. De middelgrote klas (kroon 4-8 m) staat daardoor rond 2038 op eindmaat, de grote klas (8-12 m) rond 2063. De terugbouw van de vastgelegde CO2-voorraad (9.708 kg voor Boom A, 3.909 kg voor Boom B) loopt parallel aan de groei: volgens het groeiscenario is die voorraad rond 2060 (Boom A), resp. 2048 (Boom B) teruggebouwd, in dezelfde periode waarin de jaarlijkse baten terugkomen.</p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <span className="font-medium">memo Stichting Rotterdam Natuurlijk! (9 november 2026, aangeleverd door de opdrachtgever)</span>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[0].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom A op Bomenspotter</a>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[1].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom B op Bomenspotter</a>
            {" "}·{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven incl. herplantplicht (Opa 5.1.1)</a>
            {" "}·{" "}
            <a href="https://www.itreetools.org/eco/resources/iTree_Eco_Precipitation_Interception_Model_Descriptions.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree-interceptiemodel</a>
            {" "}·{" "}
            <a href="https://www.tudelft.nl/2025/io/juli/tu-delft-toont-aan-dat-bomen-echt-als-natuurlijke-stadsairco-werken" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">TU Delft, bomen als stadsairco</a>
            {" "}·{" "}
            <a href="https://www.rotterdam.nl/monumentale-bomen" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">monumentale bomen, gemeente Rotterdam</a>
            . Geraadpleegd 16 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}
