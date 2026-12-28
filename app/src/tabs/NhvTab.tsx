import { useState } from "react";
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
  BOMEN_KAP_2025, BOMEN_TOTAAL_INCL_BOS, BOMEN_TREND, GEM_KROON_PER_BOOM,
  INWONERS, KROON_BRON, KROON_KM2_STED, KROON_M2_PER_INWONER, KROON_OPP_HA,
  KROON_OPP_M2, KROON_PCT_GEMEENTE, KROON_PCT_STED, KROON_PER_TYPE, KROON_PER_WIJK,
  NETTO_TOENAME_2025, NHV_NULPUNT,
} from "@/model/stedelijk";

/* ==========================================================================
   TAB: NHV — doelen artikel 8, stand t.o.v. het nulpunt, boomkroontrend
   (verplaatst uit BomenTab)
   ========================================================================== */
export default function NhvTab() {
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);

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
    </div>
  );
}
