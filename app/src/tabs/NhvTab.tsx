import { useState } from "react";
import { useCountUp } from "@/hooks/useCountUp";
import { IconArrowTrendDown, IconArrowTrendUp, IconChart, IconCheck, IconClock, IconEye, IconGavel, IconLeaf } from "@/lib/icons";
import { KaartTip } from "@/components/kaart/MeldingenKaart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClickTooltip, IcoonInfo } from "@/components/common";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, THEME } from "@/model/config";
import { nf } from "@/model/raads";
import {
  AANPLANT_5JAAR, AANPLANT_REG, BOMEN_KAP_2025, BOMEN_REGISTER, BOMEN_TOTAAL_INCL_BOS,
  BOMEN_TREND, GEM_KROON_PER_BOOM, INWONERS, ITREE, KAP_2026_REG, KROON_BRON,
  KROON_KM2_STED, KROON_M2_PER_INWONER, KROON_OPP_HA, KROON_OPP_M2, KROON_PCT_GEMEENTE,
  KROON_PCT_STED, KROON_HA_STED, STED_WIJKEN, KROON_PER_TYPE, KROON_PER_WIJK, NETTO_TOENAME_2025, NHV_NULPUNT,
  PARKHAVEN, STADSDEEL_KLEUR, WIJK_INFO, WIJK_INWONERS, WIJK_TABEL, kroonStatusKort,
} from "@/model/stedelijk";

/* ==========================================================================
   TAB: NHV — doelen artikel 8, stand t.o.v. het nulpunt, boomkroontrend
   (verplaatst uit BomenTab)
   ========================================================================== */
export default function NhvTab({ onOpenParkhaven, onWijkOpen, onOpenBomen }: { onOpenParkhaven?: () => void; onWijkOpen?: (key: string) => void; onOpenBomen?: () => void }) {
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);
  const [batenUitlegOpen, setBatenUitlegOpen] = useState(false);
  const countUp = useCountUp(KROON_OPP_M2);
  const [selWijk, setSelWijk] = useState<string | null>(null);
  const [wijkTabelOpen, setWijkTabelOpen] = useState(true);
  const [wijkRestOpen, setWijkRestOpen] = useState(false);
  const [batenPeriode, setBatenPeriode] = useState<"aanplant2026" | "aanplant5jaar">("aanplant5jaar");
  const [batenLocatie, setBatenLocatie] = useState<"stad" | "parkhaven">("stad");
  const stedInwoners = STED_WIJKEN.reduce((tot, k) => tot + (WIJK_INWONERS[k] ?? 0), 0);
  const statusSted = kroonStatusKort(parseFloat(KROON_PCT_STED.replace(",", ".")));
  const kroonM2StedPerInw = (KROON_HA_STED * 10000 / stedInwoners).toFixed(1).replace(".", ",");

  return (
    <div className="space-y-5">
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
            Toelichting: de bomenbalans telt alleen bomen in openbaar gebied (bosplantsoen buiten beschouwing gelaten); kap op particuliere grond is daarin niet meegewogen (in 2025: 2.959 bomen in verleende kapvergunningen, geteld in officiële besluiten). Ter vergelijking: <a href="https://natuurenmilieu.nl/app/uploads/NM2024-Onderzoek-Tekort-aan-groen-in-Nederlandse-steden.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Natuur &amp; Milieu/Sweco (december 2024)</a> constateerde voor de G4-gemeenten (incl. Rotterdam) sinds 2019 een afname van het aantal buurten dat aan de groennorm voldoet (−13,6%); in de G30 nam het gemiddelde groen per woonadres af met 24,2% en het oppervlak openbaar groen met 2,5%. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (2024: +536; 2025: +1.155), officiële gemeentebladpublicaties van verleende kapvergunningen, Klimaateffectatlas (meting april 2025), PBL-nulmeting groen (18 februari 2026; definitieve versie met alle gegevens over startjaar 2024: 25 augustus 2026).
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
                <a href="https://natuurenmilieu.nl/app/uploads/NM2024-Onderzoek-Tekort-aan-groen-in-Nederlandse-steden.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Natuur &amp; Milieu/Sweco (december 2024)</a>: in de G4 (incl. Rotterdam) nam het aantal buurten dat aan de groennorm (75 m² per woonadres) voldoet sinds 2019 af met 13,6%. Groen is een bredere maat dan boomkroon (ook gras en struiken tellen mee), maar het is wel een signaal in dezelfde richting.
              </p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm leading-relaxed text-slate-700">
            <span className="font-semibold">Indicatief beeld:</span> korte termijn lichte druk omlaag (kap van volwassen bomen werkt direct), langere termijn lichte druk omhoog door de netto aanwas. Of het netto-resultaat in 2030 plus of min is, bepaalt de officiële hermeting van de boomkroonbedekking vanaf 2030.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Bronnen: jaarlijkse bomenbalans gemeente Rotterdam, verleende kapvergunningen uit officiële gemeentebladpublicaties van gemeente Rotterdam (zoek.officielebekendmakingen.nl), Klimaateffectatlas — Bomen per buurt (april 2025), Natuur &amp; Milieu Groenmonitor (2024), PBL-nulmeting stedelijk groen en boomkroonbedekking (2024, definitieve versie 25 augustus 2026).
          </p>
        </CardContent>
      </Card>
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

      {/* KPI'S STEDELIJK GEBIED */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconChart className="h-4 w-4" /> KPI's stedelijk gebied
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {STED_WIJKEN.length} CBS-wijken · excl. haven- en bedrijfsterreinen</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <ClickTooltip
              inhoud={
                <div className="max-w-xs space-y-1">
                  <p className="text-sm font-bold text-slate-800">{KROON_PCT_STED}% van het stedelijk gebied is bedekt met boomkronen.</p>
                  <p className="text-xs text-slate-600">Dit betekent dat bijna één op de vijf vierkante meter in het stedelijk gebied van Rotterdam onder de kruinen van bomen ligt (circa {KROON_KM2_STED} km²). Haven- en bedrijfsterreinen zijn hierbij niet meegerekend.</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Boomkroonbedekking</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_STED}%</p>
                <p className="mt-1 text-xs text-slate-600">{nf.format(KROON_HA_STED)} ha boomkroon op {KROON_KM2_STED} km² stedelijk gebied</p>
                <Badge className={"mt-2 " + statusSted.kleur}>{statusSted.label}</Badge>
              </div>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="max-w-xs space-y-1">
                  <p className="text-sm font-bold text-slate-800">{kroonM2StedPerInw} m² boomkroon per inwoner in het stedelijk gebied.</p>
                  <p className="text-xs text-slate-600">Gemiddeld is er per inwoner van het stedelijk gebied {kroonM2StedPerInw} vierkante meter aan boomkronen. Berekend door de boomkroonoppervlakte van de {STED_WIJKEN.length} CBS-wijken te delen door {nf.format(stedInwoners)} inwoners. Ter vergelijking: de NHV streeft naar minimaal 30% boomkroonbedekking in woonbuurten.</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Boomkroon per inwoner</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">{kroonM2StedPerInw} <span className="text-sm font-semibold text-slate-400">m²</span></p>
                <p className="mt-1 text-xs text-slate-600">in het stedelijk gebied ({nf.format(stedInwoners)} inwoners)</p>
              </div>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="max-w-xs space-y-1">
                  <p className="text-sm font-bold text-slate-800">Bomen per inwoner</p>
                  <p className="text-xs text-slate-600">In Rotterdam staan naar schatting {nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen. Dat zijn gemiddeld ongeveer {(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} boom per inwoner, incl. particulier terrein en bosplantsoen. Van deze bomen beheert de gemeente er {nf.format(NHV_NULPUNT.stand)} (0,25 per inwoner).</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bomen per inwoner</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")}</p>
                <p className="mt-1 text-xs text-slate-600">± 1 boom per Rotterdammer ({nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen incl. bosplantsoen)</p>
              </div>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="max-w-xs space-y-1">
                  <p className="text-sm font-bold text-slate-800">Netto aanwas bomen sinds het NHV-nulpunt</p>
                  <p className="text-xs text-slate-600">Hoeveel bomen heeft Rotterdam er netto bij gekregen sinds 18 augustus 2024? De teller laat zien hoeveel bomen de gemeente beheert en hoeveel er sinds die datum zijn bijgekomen, na aftrek van de verdwenen bomen. De cijfers zijn gebaseerd op de jaarlijkse bomenbalansen van de gemeente Rotterdam.</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Netto aanwas sinds 18 aug 2024</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</p>
                <p className="mt-1 text-xs text-slate-600">bomen netto erbij (bomenbalans, gemeente)</p>
              </div>
            </ClickTooltip>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Het stedelijk gebied umfasst de {STED_WIJKEN.length} CBS-wijken van Rotterdam samen (zonder het haven- en bedrijfsterrein): {KROON_KM2_STED} km² en {nf.format(stedInwoners)} inwoners.{" "}
            <button type="button" onClick={() => onOpenBomen?.()} className="font-medium text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bekijk de KPI's per wijk in de Bomenmonitor →</button>
          </p>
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
                      onClick={() => { const next = geselecteerd ? null : (r.key ?? null); setSelWijk(next); if (next) onWijkOpen?.(next); }}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const next = geselecteerd ? null : (r.key ?? null); setSelWijk(next); if (next) onWijkOpen?.(next); } }}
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
    </div>
  );
}
