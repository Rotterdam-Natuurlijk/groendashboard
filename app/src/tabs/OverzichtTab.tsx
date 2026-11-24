import { useState } from "react";
import { IconUsers2, IconLeaf, IconGavel, IconChart, IconXmark, IconMapPin, IconApartmentBuilding } from "@/lib/icons";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClickTooltip } from "@/components/common";
import { KaartTip } from "@/components/kaart/MeldingenKaart";
import { THEME } from "@/model/config";
import { Raads, nf } from "@/model/raads";
import { VOORSTELLEN } from "@/model/voorstellen";
import { BOMEN_TREND, KROON_OPP_HA, KROON_PCT_GEMEENTE, KROON_M2_PER_INWONER, NETTO_TOENAME_2025 } from "@/model/stedelijk";
import { MELDINGEN, UITSPRAKEN } from "@/model/meldingen";

/* ==========================================================================
   TAB: OVERZICHT — KPI's en samenvattingen per onderwerp
   ========================================================================== */
export default function OverzichtTab({ onOpenVoorstel }: { onOpenVoorstel: (id: string) => void }) {
  const { stemmenTelling, fmtDatum } = Raads;
  const aangenomenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === true).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const verworpenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === false).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const aangenomen = aangenomenLijst.length;
  const verworpen = verworpenLijst.length;
  const conform = VOORSTELLEN.filter((v) => v.nhv.status === "conform").length;
  const strijdig = VOORSTELLEN.filter((v) => v.nhv.status === "strijdig").length;
  const neutraal = VOORSTELLEN.length - conform - strijdig;
  const aangenomenStrijdig = aangenomenLijst.filter((v) => v.nhv.status === "strijdig").length;
  const bekendLijst = VOORSTELLEN.filter((v) => v.stemverdelingBekend);
  const onbekendLijst = VOORSTELLEN.filter((v) => !v.stemverdelingBekend);
  const bekend = bekendLijst.length;
  /* NHV-balk: per segment één voorstel (conform, dan neutraal, dan strijdig),
     interactief zoals de tellerkaarten op het tabblad Juridische uitspraken */
  const nhvSort: Record<string, number> = { conform: 0, neutraal: 1, strijdig: 2 };
  const nhvVolgorde = [...VOORSTELLEN].sort((a, b) => nhvSort[a.nhv.status] - nhvSort[b.nhv.status]);
  /* Hover/focus-tooltip op de NHV-balksegmenten */
  const [nhvTip, setNhvTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const spotterGeplant = MELDINGEN.filter((m) => m.type === "geplant").length;
  const spotterGekapt = MELDINGEN.filter((m) => m.type === "gekapt").length;
  const spotterZiek = MELDINGEN.filter((m) => m.type === "ziek").length;
  const rvs = UITSPRAKEN.filter((u) => u.instantie === "Raad van State").length;
  const rb = UITSPRAKEN.filter((u) => u.instantie === "Rechtbank").length;
  const ehrm = UITSPRAKEN.filter((u) => u.instantie === "EHRM").length;
  const behoudGroen = UITSPRAKEN.filter((u) => u.behoudGroen).length;
  const toevoegingGroen = UITSPRAKEN.filter((u) => u.toevoegingGroen).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {/* Stemgedrag */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconUsers2 className="h-5 w-5 text-emerald-700" /> Stemgedrag in de raad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Aangenomen: {aangenomen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties aangenomen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {aangenomenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{aangenomen}</div>
                  <div className="text-xs font-medium text-emerald-800">aangenomen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Verworpen: {verworpen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties verworpen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {verworpenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-rose-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-rose-700">{verworpen}</div>
                  <div className="text-xs font-medium text-rose-800">verworpen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Individuele stemmen bekend: {bekend} van de {VOORSTELLEN.length} voorstellen</p>
                    <p>Van deze voorstellen staat in het officiële raadsverslag hoe de afzonderlijke raadsleden stemden (voor of tegen; onthoudingen publiceert Rotterdam niet afzonderlijk). Daarop zijn de partijanalyse en de conformiteitsscores gebaseerd.</p>
                    <p>Van de overige {onbekendLijst.length} voorstellen volgen de uitslag en de stemverdeling zodra het raadsverslag is gepubliceerd.</p>
                    <p className="pt-1 text-xs font-semibold text-slate-700">Stemverdeling bekend voor (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {[...bekendLijst].sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-slate-700">{bekend}/{VOORSTELLEN.length}</div>
                  <div className="text-xs font-medium text-slate-600">stemverdeling per partij bekend</div>
                </div>
              </ClickTooltip>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>NHV-conformiteit van de voorstellen</span>
                <span>{conform} conform · {neutraal} neutraal · {strijdig} strijdig</span>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="group"
                aria-label={`NHV-conformiteit van ${VOORSTELLEN.length} voorstellen: per segment één voorstel (${conform} conform, ${neutraal} neutraal, ${strijdig} strijdig). Beweeg over een segment voor het voorstel; klik om het voorstel te openen.`}
              >
                {nhvVolgorde.map((v) => (
                  <div
                    key={v.id}
                    role="img"
                    tabIndex={0}
                    aria-label={`${v.titel}: NHV ${v.nhv.status}.`}
                    onMouseEnter={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setNhvTip(null)}
                    onFocus={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setNhvTip({ id: v.id, x: r.left, y: r.top });
                    }}
                    onBlur={() => setNhvTip(null)}
                    onClick={() => onOpenVoorstel(v.id)}
                    className="h-3"
                    style={{ width: `${100 / Math.max(nhvVolgorde.length, 1)}%`, backgroundColor: v.nhv.status === "conform" ? THEME.voor : v.nhv.status === "strijdig" ? THEME.tegen : THEME.afwezig, cursor: "pointer", borderRight: "1px solid rgba(255,255,255,0.55)" }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Beweeg over een segment voor het voorstel; klik om het te openen in het tabblad Stemgedrag.</p>
              {aangenomenStrijdig > 0 && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-700">
                  <IconXmark className="h-3.5 w-3.5" /> {aangenomenStrijdig} aangenomen voorstel(len) strijdig met de Natuurherstelverordening
                </p>
              )}
            </div>
            <p className="text-xs text-slate-500">Filters, stemverdelingen per voorstel en klikbare profielen: tabblad{" "}<span className="font-semibold text-slate-700">Stemgedrag</span>.</p>
          </CardContent>
        </Card>

        {/* Bomen & groen */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconLeaf className="h-5 w-5 text-emerald-700" /> Bomen &amp; groen in Rotterdam</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)}</div>
                <div className="text-xs font-medium text-emerald-800">bomen in beheer (2025)</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NETTO_TOENAME_2025)}</div>
                <div className="text-xs font-medium text-emerald-800">netto toename 2025</div>
              </div>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend.</p>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} <span className="text-sm font-semibold text-emerald-600">ha</span></div>
                  <div className="text-xs font-medium text-emerald-800">boomkroonoppervlakte (2025)</div>
                </div>
              </ClickTooltip>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="jaar" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} domain={["dataMin - 2000", "dataMax + 500"]} tickFormatter={(w) => nf.format(Number(w))} width={52} />
                  <Tooltip
                    formatter={(w) => [nf.format(Number(w)), "Bomen in beheer"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <IconMapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>Bomenspotter-meldingen:</span>
              <Badge className="bg-emerald-100 text-emerald-800">{spotterGeplant} geplant</Badge>
              <Badge className="bg-rose-100 text-rose-800">{spotterGekapt} gekapt</Badge>
              <Badge className="bg-amber-100 text-amber-800">{spotterZiek} ziek</Badge>
            </div>
            <p className="text-xs text-slate-500">Wijkkaart boomkroonoppervlakte, trendgrafiek en meldingenlijst: tabblad{" "}<span className="font-semibold text-slate-700">Bomen &amp; Groen</span>.</p>
          </CardContent>
        </Card>

        {/* Juridische uitspraken */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconGavel className="h-5 w-5 text-emerald-700" /> Juridische uitspraken</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-slate-800 text-white">Raad van State: {rvs}</Badge>
              <Badge className="bg-slate-800 text-white">Rechtbank: {rb}</Badge>
              <Badge className="bg-slate-800 text-white">EHRM: {ehrm}</Badge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconApartmentBuilding className="h-4 w-4 text-slate-400" /> Projectontwikkelaars in het gelijk</span>
                <span className="font-bold tabular-nums text-slate-800">{UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").length}/{UITSPRAKEN.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconLeaf className="h-4 w-4 text-slate-400" /> Behoud of toevoeging van groen</span>
                <span className="font-bold tabular-nums text-slate-800">{behoudGroen + toevoegingGroen}/{UITSPRAKEN.length}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">Alle uitspraken met zaaknummer, samenvatting, filters en links naar de volledige tekst: tabblad{" "}<span className="font-semibold text-slate-700">Juridische uitspraken</span>.</p>
          </CardContent>
        </Card>

        {/* Zo werkt het */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconChart className="h-5 w-5 text-emerald-700" /> Zo werkt het dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5 text-sm text-slate-700">
              <li className="flex gap-2"><span className="font-bold text-emerald-700">1.</span><span><span className="font-semibold">Kerncijfers bovenaan:</span> beweeg over een KPI voor uitleg en de bron van het cijfer.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">2.</span><span><span className="font-semibold">Tabbladen:</span> per onderwerp alles over stemgedrag, bomen &amp; groen en juridische uitspraken.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">3.</span><span><span className="font-semibold">Drill-down:</span> via Details-knoppen en klikbare items open je volledige bronnen, zaaknummers en toelichtingen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">4.</span><span><span className="font-semibold">Filters:</span> in het tabblad Stemgedrag filter je op datum, onderwerp, partij, raadsperiode, raadslid/wethouder en voor/tegen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">5.</span><span><span className="font-semibold">Klikbare profielen:</span> per raadslid en wethouder zie je het stemoverzicht over tijd met conformiteitsscores.</span></li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">Doel, databeheer en embedden: tabblad{" "}<span className="font-semibold text-slate-700">Over het dashboard</span>.</p>
          </CardContent>
        </Card>
      </div>
      {nhvTip && (() => {
        const v = VOORSTELLEN.find((x) => x.id === nhvTip.id);
        if (!v) return null;
        return (
          <KaartTip x={nhvTip.x} y={nhvTip.y}>
            <p className="font-bold text-slate-800">{v.titel}</p>
            <p className="mt-1">{fmtDatum(v.datum)} · {v.onderwerp}</p>
            <p className="mt-1">
              NHV:{" "}
              <span className={v.nhv.status === "conform" ? "font-bold text-emerald-700" : v.nhv.status === "strijdig" ? "font-bold text-red-700" : "font-bold text-slate-600"}>
                {v.nhv.status === "conform" ? "conform" : v.nhv.status === "strijdig" ? "strijdig" : "neutraal"}
              </span>
            </p>
            <p className="mt-1 text-slate-500">Klik om dit voorstel te openen.</p>
          </KaartTip>
        );
      })()}
    </div>
  );
}
