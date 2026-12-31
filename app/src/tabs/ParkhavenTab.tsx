import React, { useState } from "react";
import {
  IconLeaf, IconClock, IconChart, IconGavel, IconXmark, IconEye, IconArrowTrendUp, IconArrowTrendDown,
} from "@/lib/icons";
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { THEME } from "@/model/config";
import { nf } from "@/model/raads";
import { BOOM_GROEI, ITREE, PARKHAVEN } from "@/model/stedelijk";

/* ==========================================================================
   TAB: PARKHAVEN — apart scenario voor de kapvergunning Parkhaven 19, met
   per-boomwaarden geverifieerd via Bomenspotter (i-Tree ECO NL + EuroTrees).
   ========================================================================== */
export default function ParkhavenTab() {
  const [uitlegOpen, setUitlegOpen] = useState(false);
  /* Groeicurve: empirisch kroonoppervlak per leeftijd uit het Rotterdamse
     bomenregister (BOOM_GROEI). Na het laatste ijkpunt (35 jaar, 57,3 m2)
     wordt de laatste groeisnelheid (1,64 m2 per jaar) onbegrensd doorgetrokken. */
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
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const kapJaar = 2027;
  const wegHa = PARKHAVEN.bsKroonM2 / 10000;
  const basisHa = PARKHAVEN.registerHa - wegHa; // kroon van de 20 bomen die blijven staan
  /* Wettelijke herplantplicht (Opa 5.1.1): minimaal 236 bomen in drie
     grootteklassen met te bereiken kroondiameters. Per klas is het kroon-
     oppervlak bij de midden-kroondiameter aangehouden (rond: pi*d2/4):
     40 x 78,5 m2 + 99 x 28,3 m2 + 97 x 7,1 m2 = 6.626 m2 (0,66 ha). */
  const kroonM2 = (d: number) => (Math.PI * d * d) / 4;
  const klassen = PARKHAVEN.verplichtKlassen.map((k) => ({ ...k, capM2: kroonM2((k.dMin + k.dMax) / 2) }));
  /* Halfvolwassen aanplant (stamomtrek 30/35 cm): in de curve gelijk aan een
     boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m2
     kroon in plaats van als zaailing (1,3 m2). */
  const aanplantJaren = PARKHAVEN.verplichtAanplantJaren;
  const herplantM2 = klassen.reduce((a, k) => a + k.n * k.capM2, 0);
  const eindHa = basisHa + herplantM2 / 10000; // verwacht kroonoppervlak als alle klassen volgroeid zijn
  const compensatiePct = Math.round((herplantM2 / PARKHAVEN.bsKroonM2) * 100);
  const maxHa = basisHa + klassen.reduce((a, k) => a + k.n * kroonM2(k.dMax), 0) / 10000; // bij maximale kroondiameters
  const toekomst: { jaar: number; ha: number; oud: number }[] = [];
  const haRauw: number[] = [];
  for (let t = 2026; t <= 2075; t++) {
    const l = t - kapJaar;
    const nieuwM2 = l < 0 ? 0 : klassen.reduce((a, k) => a + k.n * Math.min(k.capM2, groeiM2(aanplantJaren + l)), 0);
    const ha = l < 0 ? PARKHAVEN.registerHa : basisHa + nieuwM2 / 10000;
    haRauw.push(ha);
    toekomst.push({ jaar: t, ha: Math.round(ha * 100) / 100, oud: Math.round(wegHa * 100) / 100 });
  }
  // per klas het jaar waarin die volgroeid is (groei haalt de klaskroon),
  // meegenomen dat de bomen halfvolwassen (30/35 cm) worden aangeplant
  const klasJaar = klassen.map((k) => {
    for (let t = kapJaar; t <= 2075; t++) if (groeiM2(aanplantJaren + t - kapJaar) >= k.capM2) return t;
    return null;
  });
  const feats: { icon: React.ReactNode; kop: string; waarde: string; noot: string; kleur: string }[] = [
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Bomen en kroon", waarde: `${PARKHAVEN.bsN} · 0,93 ha`, noot: "159 bomen met samen 9.301 m² gemeten kroonoppervlak (gemiddeld 58,5 m² per boom)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconArrowTrendDown className="h-4 w-4" />, kop: "CO2-vastlegging", waarde: "10,6 ton p/j", noot: "jaarlijkse CO2-vastlegging die wegvalt; per boom gemiddeld 66,8 kg per jaar", kleur: "border-red-200 bg-red-50" },
    { icon: <IconClock className="h-4 w-4" />, kop: "CO2 al vastgelegd", waarde: "112,8 ton", noot: "koolstof die in de bomen zit; komt bij verbranding of verwerking vrij", kleur: "border-red-200 bg-red-50" },
    { icon: <IconChart className="h-4 w-4" />, kop: "Waterafvang", waarde: "157.454 l p/j", noot: "regenwater dat de kronen en bladeren nu onderscheppen", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Verdampingskoeling (indicatief)", waarde: nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL)) + " kWh p/j", noot: "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter; i-Tree-interceptiemodel)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Schaduw (gemeten kroon)", waarde: "9.301 m²", noot: "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen; volgroeide herplant circa 6.626 m² (71%). Oppervlak tot 11-25°C koeler in de schaduw (US EPA)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Luchtzuivering", waarde: "64,9 kg p/j", noot: "afvang van luchtverontreinigende stoffen (fijnstof, ozon)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconGavel className="h-4 w-4" />, kop: "Boombaten p/j", waarde: "€ 155.013", noot: "jaarlijkse maatschappelijke baten (EuroTrees); geschatte actuele boomwaarde samen: € 980.519", kleur: "border-emerald-300 bg-white" },
  ];
  return (
    <div className="space-y-4">
      {/* WAT ER VERDWIJNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-800">
            <IconXmark className="h-5 w-5 text-red-600" /> Parkhaven 19: wat de 159 kapbomen waard zijn
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> geverifieerd met Bomenspotter (i-Tree ECO NL + EuroTrees)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
            De kapvergunning voor Parkhaven 19 (verleend 30 oktober 2025) staat het verwijderen van 159 bomen en 550 m² bosplantsoen toe. Voor 159 van de 179 Parkhavenbomen in het officiële register zijn de echte per-boomwaarden opgehaald uit Bomenspotter, de landelijke bomenmonitor die rekent met i-Tree ECO NL en EuroTrees. Dit zijn de totalen van die 159 bomen.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feats.map((f) => (
              <div key={f.kop} className={`rounded-xl border p-3 ${f.kleur}`}>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{f.icon} {f.kop}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-800">{f.waarde}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.noot}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* TOEKOMSTBEELD */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: de totale balans van kap en herplant
            <span className="font-medium text-slate-500">scenario: wettelijke herplantplicht, minimaal {PARKHAVEN.verplichtN} nieuwe bomen in 2027</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld kroonoppervlak Parkhaven: nu 1,0 hectare; bij de kap in 2027 daalt dit naar 0,07 hectare. Door de halfvolwassen aanplant (236 bomen, stamomtrek 30/35 cm) staat het kroonoppervlak in 2027 al op circa 0,27 hectare en volgroeid, samen met de 20 bomen die blijven staan, naar verwachting op circa 0,73 hectare: minder dan de 0,93 hectare die de kapbomen nu bedekken.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomst} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 1.2]} width={34} tickFormatter={(v: number) => v.toString().replace(".", ",")} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [value.toFixed(2).replace(".", ",") + " ha", name === "ha" ? "Kroonoppervlak Parkhaven (scenario)" : "Kroon van de 159 kapbomen nu"]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <Area type="monotone" dataKey="ha" stroke={THEME.primair} fill={THEME.voor} fillOpacity={0.35} strokeWidth={2.5} name="Kroonoppervlak Parkhaven (scenario)" />
                <Line type="monotone" dataKey="oud" stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Kroon van de 159 kapbomen nu" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-200 bg-red-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconXmark className="h-3.5 w-3.5" /> Direct bij de kap ({kapJaar})</p>
              <p className="mt-1 text-sm leading-relaxed text-red-700">-159 bomen en 0,93 hectare kroon (van 1,0 naar 0,07 hectare). Per jaar verdwijnt meteen: 10,6 ton CO2-vastlegging, 157.454 liter waterafvang, 64,9 kg luchtzuivering, € 155.013 aan boombaten en circa 107.069 kWh aan verdampingskoeling (indicatief). Daar komt bij: 112,8 ton CO2 die al in de bomen is vastgelegd, en € 980.519 aan boomwaarde.</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconClock className="h-3.5 w-3.5" /> Volgroeide herplant: minder kroon dan nu</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-900/80">De {PARKHAVEN.verplichtN} verplichte herplantbomen bedekken volgroeid, samen met de 20 bomen die blijven staan, naar verwachting circa {eindHa.toFixed(2).replace(".", ",")} hectare. De 159 kapbomen meten nu 0,93 hectare: de nieuwe aanplant compenseert daarvan naar verwachting {compensatiePct}%, de resterende {100 - compensatiePct}% komt niet terug. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon per boom): de kleine klas staat daardoor bij aanplant al op eindmaat, de middelgrote is rond {klasJaar[1]} volgroeid en de 40 grote bomen pas rond {klasJaar[0]}. Tot die tijd levert de Parkhaven elk jaar minder CO2-vastlegging, waterafvang en koeling dan nu.</p>
            </div>
            <div className="rounded-xl border border-emerald-300 bg-white p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> {PARKHAVEN.verplichtN} nieuwe bomen in drie klassen</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">De herplantplicht schrijft voor: {klassen.map((k) => `${k.n} ${k.naam} (kroon ${k.label})`).join(", ")}, geplant met stamomtrek 30/35 cm, plus minimaal 550 m² overige houtopstand (evenveel als het bosplantsoen dat mag verdwijnen). Bij de maximale kroondiameters (12, 8 en 4 m) kan de volgroeide herplant uitkomen op circa {maxHa.toFixed(2).replace(".", ",")} hectare; welke soorten het worden, bepaalt de uitkomst.</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de herplantplicht (minimaal 236 bomen en 550 m² overige houtopstand, in het eerstvolgende plantseizoen na realisatie, met inboetplicht als de aanplant niet aanslaat) staat in de voorschriften van de omgevingsplanactiviteit (Opa, onderdeel 5.1.1). Dit scenario rekent met herplant op de Parkhaven zelf en met de midden-kroondiameter per grootteklasse; welke soorten het uiteindelijk worden en waar precies, is nog niet openbaar. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm): in de groeicurve is dat gelijkgesteld aan een boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m² kroon in plaats van als zaailing. In het bomenregister staat nu één zuileik (2022). De groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister: 5 jaar: 3,4 m²; 10 jaar: 6,3 m²; 20 jaar: 22 m²; 30 jaar: 49 m²; 35 jaar: 57 m²; daarna doorgetrokken met 1,64 m² per jaar.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de cijfers tot stand kwamen:</span> de 159 kapbomen uit de vergunning hebben geen openbare bomenlijst, maar 159 van de 179 Parkhavenbomen in het officiële bomenregister zijn 1-op-1 (binnen 3 meter) gekoppeld aan bomen in Bomenspotter, de landelijke bomenmonitor van Cobra Groeninzicht. Voor elke boom staat daar het gemeten kroonoppervlak, kroonvolume, CO2-vastlegging, waterafvang, luchtzuivering en de EuroTrees-waardes. Het schaduwoppervlak bij middagzon is gelijk aan dat gemeten kroonoppervlak (samen 9.301 m²); de temperatuurbanden komen uit onderzoek (US EPA: oppervlakken tot 11-25°C koeler in de schaduw en 1-5°C lagere zomerse piektemperatuur; TU Delft i-Tree 2.0-NL: tot 2,6°C luchtverkoeling). De totalen hierboven zijn de som van die 159 per-boomwaarden (geraadpleegd 15 november 2026). De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. De verdampingskoeling is indicatief afgeleid van de waterafvang: elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte (i-Tree-interceptiemodel).</p>
          <p><span className="font-semibold">Hoe de herplantberekening tot stand kwam:</span> de voorschriften (Opa 5.1.1) schrijven minimaal 236 bomen voor met te bereiken kroondiameters van 8-12 m (40 bomen), 4-8 m (99 bomen) en tot 4 m (97 bomen), plus 550 m² overige houtopstand. Per grootteklasse is het kroonoppervlak van één volgroeide boom berekend als cirkel bij de midden-diameter (pi x d² / 4): 78,5 m², 28,3 m² en 7,1 m²; samen 6.626 m² (0,66 hectare). De jaarlijkse baten op de herplantzijde volgen uit dezelfde per-boomwaarden als de kapkant: per kroonklasse uit het 853-bomen gebiedsmonster bij Bomenspotter (kroon 60-90 m²: 1,25 kg CO2, 24,1 liter water, 9,97 g luchtzuivering en € 21,71 per m² kroon per jaar; kroon 20-40 m²: 1,49 kg, 20,9 liter, 8,60 g en € 16,08; kroon 0-20 m²: 1,46 kg, 8,9 liter, 3,74 g en € 8,19). De som is 9,1 ton CO2, 140.317 liter water, 58 kg luchtzuivering en € 118.830 per jaar; indicatief komt daar circa 95.416 kWh verdampingskoeling bij (0,68 kWh per liter waterafvang).</p>
          <p><span className="font-semibold">Hoe het toekomstbeeld is berekend:</span> de groei van de nieuwe bomen volgt de empirische curve uit het Rotterdamse bomenregister (gemiddeld kroonoppervlak per aanlegjaar-cohort: 1,3 m² bij aanplant tot 57,3 m² op 35-jarige leeftijd, daarna 1,64 m² per jaar). Omdat de verplichte bomen halfvolwassen worden aangeplant (stamomtrek 30/35 cm, kroon circa 3,5 m breed, circa 9 m²) beginnen ze niet als zaailing maar ter hoogte van een boom van circa 12 jaar in die curve: een voorsprong van 12 groeijaren. Elke klas groeit langs de curve tot de klaskroon is bereikt en houdt die daarna aan. De kleine klas (tot 4 m) staat daardoor al bij aanplant op eindmaat, de middelgrote rond 2038 en de 40 grote bomen rond 2063. Volgroeid bedekken de 236 bomen samen 0,66 hectare; met de 20 bomen die blijven staan komt de Parkhaven uit op 0,73 hectare, 71% van de 0,93 hectare die de kapbomen nu meten. Bij de maximale kroondiameters uit de voorschriften (12, 8 en 4 m) zou dat 1,14 hectare kunnen zijn; welke soorten het worden, bepaalt de uitkomst.</p>
          <p><span className="font-semibold">Kwalificatie:</span> de koppeling van 159 bomen is gebaseerd op locatie (binnen 3 meter), niet op een officiële kaplijst; de vergunning bevat geen openbare bomenlijst. Omdat het aantal precies overeenkomt met de vergunning en de Parkhaven slechts 179 registerbomen telt, zijn dit de best beschikbare cijfers. De verplichte herplant (klassen hierboven) moet plaatsvinden in het eerstvolgende plantseizoen na realisatie en bij niet aanslaan geldt een inboetplicht. De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken.</p><p className="mt-1 text-xs text-slate-500">Zo reken je dit zelf door voor een andere wijk of straat: <a href={import.meta.env.BASE_URL + "kap-calculator.html"} className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">open de Kap-calculator →</a></p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven 19 (gemeenteblad)</a>
            {" "}·{" "}
            <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
            {" "}·{" "}
            <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
            {" "}·{" "}
            <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
            {" "}·{" "}
            <span className="font-medium">voorschriften omgevingsplanactiviteit Parkhaven (Opa 5.1.1: herplantplicht, document verstrekt door de opdrachtgever)</span>
            . Geraadpleegd 15 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}
