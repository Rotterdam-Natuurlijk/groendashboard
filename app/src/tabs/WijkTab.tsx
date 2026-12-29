import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconChart, IconLeaf, IconMapPin, IconUsers2 } from "@/lib/icons";
import { BoomSmiley, boomNiveau } from "@/components/common/BoomSmiley";
import { nf } from "@/model/raads";
import {
  GEM_KROON_PER_BOOM, INWONERS, KROON_M2_PER_INWONER, KROON_OPP_M2,
  WIJK_INFO, WIJK_INWONERS, kroonStatusKort, wijkOppHa,
} from "@/model/stedelijk";

/* ==========================================================================
   TAB: WIJK-KPI — alle kengetallen en KPI's van de geselecteerde wijk.
   Wordt in BomenTab gerenderd onder de wijkkaart zodra een wijk is geselecteerd.
   ========================================================================== */
export default function WijkTab({ wijkKey, onWijkChange }: { wijkKey: string; onWijkChange: (key: string) => void }) {
  const info = WIJK_INFO[wijkKey] ?? WIJK_INFO["01"];
  const inwoners = WIJK_INWONERS[wijkKey] ?? 0;
  const kroonM2 = info.ha * 10000;
  const perInwoner = inwoners > 0 ? kroonM2 / inwoners : null;
  const bomenPerInwoner = perInwoner && perInwoner > 0 ? perInwoner / GEM_KROON_PER_BOOM : null;
  const gem = KROON_OPP_M2 / INWONERS;
  const status = kroonStatusKort(info.pct);
  const oppHa = wijkOppHa(wijkKey);
  const pctStr = String(info.pct).replace(".", ",");
  const perInwStr = perInwoner ? perInwoner.toFixed(1).replace(".", ",") : null;
  const bomenStr = bomenPerInwoner ? bomenPerInwoner.toFixed(2).replace(".", ",") : null;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <IconMapPin className="h-5 w-5 text-emerald-700" /> Wijk-KPI: {info.naam}
            {wijkKey !== "HAV" && (<span className="ml-auto block w-full sm:w-64">}
              <label htmlFor="wijk-tab-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Kies je wijk</label>
              <select
                id="wijk-tab-select"
                value={wijkKey}
                onChange={(e) => onWijkChange(e.target.value)}
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {Object.keys(WIJK_INFO).sort((a, b) => WIJK_INFO[a].naam.localeCompare(WIJK_INFO[b].naam, "nl")).map((key) => (
                  <option key={key} value={key}>{WIJK_INFO[key].naam}</option>
                ))}
              </select>
            </span>)}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Card className="p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Boomkroonoppervlakte</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{nf.format(info.ha)} <span className="text-xl font-semibold text-slate-400">ha</span></div>
              <div className="mt-1 text-xs font-medium text-slate-500">{pctStr}% bedekking · wijkoppervlak {nf.format(oppHa)} ha</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Inwoners</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(inwoners)}</div>
              <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconUsers2 className="h-3.5 w-3.5" /> CBS-wijk {wijkKey}</div>
            </Card>
            {perInwStr && (
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Boomkroon per wijkbewoner</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{perInwStr} <span className="text-xl font-semibold text-slate-400">m²</span></div>
                <div className={"mt-1 text-xs font-medium " + (perInwoner! >= gem ? "text-emerald-600" : "text-red-600")}>
                  {perInwoner! >= gem ? "boven" : "onder"} het Rotterdamse gemiddelde van {KROON_M2_PER_INWONER} m²
                </div>
              </Card>
            )}
            {bomenStr && (
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Bomen per wijkbewoner (schatting)</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{bomenStr} <span className="text-xl font-semibold text-slate-400">bomen</span></div>
                <div className="mt-1 text-xs font-medium text-slate-500">via ±{GEM_KROON_PER_BOOM} m² kroon per boom (bomenbalans 2025)</div>
              </Card>
            )}
            <Card className="p-4">
              <div className="flex items-center justify-between gap-2"><div className="text-xs font-medium uppercase tracking-wide text-slate-500">NHV-status boomkroon</div><BoomSmiley niveau={boomNiveau(info.pct)} className="h-9 w-9 shrink-0" /></div>
              <div className="mt-2"><Badge className={status.kleur}>{status.label}</Badge></div>
              <div className="mt-1 text-xs font-medium text-slate-500">3-30-300-vuistregel: 30% in woonbuurten</div>
            </Card>
            {info.mutatie && (
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Mutatie bomenbestand</div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-800">{info.mutatie}</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconChart className="h-3.5 w-3.5" /> jaarmutatie per wijk (bomenbalans)</div>
              </Card>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-slate-100 p-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Boom-smiley</span>
            {([0, 1, 2, 3] as const).map((n) => (
              <span key={n} className="flex items-center gap-1.5 text-xs text-slate-600">
                <BoomSmiley niveau={n} className="h-7 w-7" />
                {n === 0 ? "kaal (<10%)" : n === 1 ? "paar blaadjes (10-20%)" : n === 2 ? "half vol (20-30%)" : "volle boom (≥30%)"}
              </span>
            ))}
          </div>
          {inwoners === 0 && (
            <p className="text-sm text-slate-600">Haven- en bedrijventerreinen is virtually onbewoond: per bewoner is geen betekenisvol gemiddelde. De wijk telt wel {nf.format(info.ha)} ha boomkroon ({pctStr}% bedekking).</p>
          )}
          <p className="text-xs text-slate-400">Bronnen: kroonoppervlakte Klimaateffectatlas — Bomen per buurt (april 2025) · inwoners per wijk OIS/wijkprofiel Rotterdam (1 januari 2025) · bomenaantal per wijk is een schatting via de gemiddelde kroonoppervlakte per boom (bomenbalans 2025).</p>
        </CardContent>
      </Card>
    </div>
  );
}
