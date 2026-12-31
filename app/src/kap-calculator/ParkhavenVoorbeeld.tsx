import React from "react";
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconArrowTrendDown, IconChart, IconClock, IconGavel, IconLeaf } from "@/lib/icons";
import { THEME } from "@/model/config";
import { nf } from "@/model/raads";
import { BOOM_GROEI, ITREE, PARKHAVEN } from "@/model/stedelijk";

/* ==========================================================================
   VOORBEELD PARKHAVEN 19 — dezelfde kaarten/grafiek als op de tab Parkhaven,
   binnen de Kap-calculator als referentie voor een uitgewerkte zaak.
   Berekening identiek aan ParkhavenTab (Bomenspotter-waarden, i-Tree NL +
   EuroTrees, groeicurve uit het bomenregister).
   ========================================================================== */

export default function ParkhavenVoorbeeld() {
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
  const basisHa = PARKHAVEN.registerHa - wegHa;
  const kroonM2 = (d: number) => (Math.PI * d * d) / 4;
  const klassen = PARKHAVEN.verplichtKlassen.map((k) => ({ ...k, capM2: kroonM2((k.dMin + k.dMax) / 2) }));
  const aanplantJaren = PARKHAVEN.verplichtAanplantJaren;
  const herplantM2 = klassen.reduce((a, k) => a + k.n * k.capM2, 0);
  const toekomst: { jaar: number; ha: number; oud: number }[] = [];
  for (let t = 2026; t <= 2075; t++) {
    const l = t - kapJaar;
    const nieuwM2 = l < 0 ? 0 : klassen.reduce((a, k) => a + k.n * Math.min(k.capM2, groeiM2(aanplantJaren + l)), 0);
    const ha = l < 0 ? PARKHAVEN.registerHa : basisHa + nieuwM2 / 10000;
    toekomst.push({ jaar: t, ha: Math.round(ha * 100) / 100, oud: Math.round(wegHa * 100) / 100 });
  }
  const feats: { icon: React.ReactNode; kop: string; waarde: string; noot: string; kleur: string }[] = [
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Bomen en kroon", waarde: PARKHAVEN.bsN + " · 0,93 ha", noot: "159 bomen met samen 9.301 m² gemeten kroonoppervlak (gemiddeld 58,5 m² per boom)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconArrowTrendDown className="h-4 w-4" />, kop: "CO2-vastlegging", waarde: "10,6 ton p/j", noot: "jaarlijkse CO2-vastlegging die wegvalt; per boom gemiddeld 66,8 kg per jaar", kleur: "border-red-200 bg-red-50" },
    { icon: <IconClock className="h-4 w-4" />, kop: "CO2 al vastgelegd", waarde: "112,8 ton", noot: "koolstof die in de bomen zit; komt bij verbranding of verwerking vrij", kleur: "border-red-200 bg-red-50" },
    { icon: <IconChart className="h-4 w-4" />, kop: "Waterafvang", waarde: "157.454 l p/j", noot: "regenwater dat de kronen en bladeren nu onderscheppen", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Verdampingskoeling (indicatief)", waarde: nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL)) + " kWh p/j", noot: "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter; i-Tree-interceptiemodel)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Schaduw (gemeten kroon)", waarde: "9.301 m²", noot: "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen; volgroeide herplant circa 6.626 m² (71%)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Luchtzuivering", waarde: "64,9 kg p/j", noot: "afvang van luchtverontreinigende stoffen (fijnstof, ozon)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconGavel className="h-4 w-4" />, kop: "Boombaten p/j", waarde: "€ 155.013", noot: "jaarlijkse maatschappelijke baten (EuroTrees); geschatte actuele boomwaarde samen: € 980.519", kleur: "border-emerald-300 bg-white" },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-800">
            <IconLeaf className="h-5 w-5 text-emerald-700" /> Voorbeeld: kapvergunning Parkhaven 19
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
            De kapvergunning voor Parkhaven 19 (verleend 30 oktober 2025) staat het verwijderen van 159 bomen en 550 m² bosplantsoen toe. Voor 159 van de 179 Parkhavenbomen in het officiële register zijn de echte per-boomwaarden opgehaald uit Bomenspotter (i-Tree ECO NL + EuroTrees). Dit zijn de totalen van die 159 bomen — dezelfde kaarten als op de tab Parkhaven.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feats.map((f) => (
              <div key={f.kop} className={"rounded-xl border p-3 " + f.kleur}>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{f.icon} {f.kop}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-800">{f.waarde}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.noot}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconChart className="h-4 w-4" /> Toekomstbeeld: kroonoppervlak Parkhaven met verplichte herplant (2026–2075)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomst} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, "auto"]} tickFormatter={(v: number) => v.toString().replace(".", ",")} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [value.toFixed(2).replace(".", ",") + " ha", name === "ha" ? "Kroonoppervlak Parkhaven (scenario)" : "Kroon van de 159 kapbomen nu"]}
                  labelFormatter={(jaar: number) => "Jaar " + jaar}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <Area type="monotone" dataKey="ha" stroke={THEME.primair} fill={THEME.voor} fillOpacity={0.35} strokeWidth={2.5} name="Kroonoppervlak Parkhaven (scenario)" />
                <Line type="monotone" dataKey="oud" stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Kroon van de 159 kapbomen nu" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            De scenario-lijn volgt de groeicurve uit het bomenregister (BOOM_GROEI) voor de 236 verplichte herplantbomen in drie grootteklassen. Bronnen: kapvergunning Parkhaven 19 (gemeenteblad) · Bomenspotter (i-Tree ECO NL + EuroTrees) · Bomenregister gemeente Rotterdam (ArcGIS).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
