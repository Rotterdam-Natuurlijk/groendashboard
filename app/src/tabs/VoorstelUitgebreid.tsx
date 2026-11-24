import { IconCheck, IconXmark, IconMinus, IconClock, IconEye, IconLeaf, IconGavel } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { NhBadge, StemIcon } from "@/components/common";
import type { Lid, Stem, Voorstel, ZoekFocus } from "@/types";
import { NHV_BRON, NHV_KAARTVIEWER } from "@/model/config";
import { Raads } from "@/model/raads";
import { partijOp } from "@/model/leden";
import { PARTIJKLEUR } from "@/model/meldingen";

/* ==========================================================================
   VOORSTEL UITGEBREID — uitslag, standpunten, stemmen per persoon
   ========================================================================== */
export default function VoorstelUitgebreid({ v, onOpenLid }: { v: Voorstel; onOpenLid: (l: Lid) => void }) {
  const { voteOf, relevanteLeden, nhvVerwacht, raadsperiodeVan } = Raads;
  const verwacht = nhvVerwacht(v);
  const partijen = Object.keys(PARTIJKLEUR);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Linkerkolom: uitslag, standpunten en bronnen */}
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline">Uitslag: {v.uitslag}</Badge>
            <Badge variant="outline">Raadsperiode {raadsperiodeVan(v.datum)}</Badge>
            {v.indieners && <span className="text-xs text-slate-600">Indieners: {v.indieners}</span>}
          </div>
          <a href={v.bron} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
            <IconEye className="h-3.5 w-3.5" /> {v.bronLabel}
          </a>
          {!v.stemverdelingBekend && (
            <p className="mt-2 text-xs text-slate-600">De stemverdeling per partij volgt na publicatie van het officiële raadsverslag.</p>
          )}
        </div>
        {v.rn ? (
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 bg-emerald-50 p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconLeaf className="h-3.5 w-3.5" /> Rotterdam Natuurlijk!</div>
            <p className="mb-2"><StemIcon stem={v.rn} withLabel /></p>
            <p className="text-sm leading-relaxed text-slate-700">{v.rnMotivatie}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">Rotterdam Natuurlijk!</div>
            <p className="text-sm text-slate-600">Voor dit voorstel heeft Stichting Rotterdam Natuurlijk! (nog) geen gepubliceerd standpunt.</p>
          </div>
        )}
        <div className={`rounded-xl border border-slate-200 border-l-4 p-4 ${v.nhv.status === "strijdig" ? "border-l-red-500 bg-red-50" : "border-l-emerald-500 bg-emerald-50"}`}>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700"><IconGavel className="h-3.5 w-3.5" /> Natuurherstelverordening</div>
          <p className="mb-2"><NhBadge status={v.nhv.status} /></p>
          <p className="text-sm leading-relaxed text-slate-700">{v.nhv.toelichting}</p>
          <p className="mt-2 text-xs text-slate-600">Bron: {v.nhv.bepaling} ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Cobra Groeninzicht</a>{" "}·{" "}
            <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Kaartviewer</a>
          </p>
        </div>
        {v.college ? (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-700"><StemIcon stem={v.college.standpunt} withLabel /> — {v.college.toelichting}</p>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-600">Het collegestandpunt volgt via het officiële raadsverslag.</p>
          </div>
        )}
      </div>

      {/* Rechterkolom: partijstandpunten en stemmen */}
      <div className="space-y-4">
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Officiële partijstandpunten</div>
        <div className="flex flex-wrap gap-2">
          {partijen.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[p] }} />
              <span className="font-semibold">{p}</span>
              <StemIcon stem={v.partijStandpunt[p] ?? "afwezig"} />
            </span>
          ))}
        </div>
        </div>

      {/* Stemmen per persoon */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Stemmen per persoon</div>
          <span className="text-[11px] font-medium text-slate-400">{verwacht ? `NHV-verwachting: ${verwacht}` : "NHV: neutraal"}</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Raadslid / wethouder</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {relevanteLeden(v).map((l) => {
                const s = voteOf(l, v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? (s === verwacht) : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(l, v.datum)] : l.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(l, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={l.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <button
                        className="inline-flex flex-wrap items-center gap-1.5 font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenLid(l)}
                        aria-label={`Open profiel van ${l.naam}`}
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PARTIJKLEUR[l.partij] }} />
                        {l.naam}
                        <span className="text-xs font-normal text-slate-500">({l.partij})</span>
                        {l.rol === "wethouder" && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">B&amp;W</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2"><StemIcon stem={s} withLabel /></td>
                    <td className="px-3 py-2">
                      {lijn === null ? <span className="text-slate-400">—</span> : lijn
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> in lijn</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> afwijkend</span>}
                    </td>
                    <td className="px-3 py-2">
                      {conform === null ? <span className="text-slate-400">—</span> : conform
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> conform</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> strijdig</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-400">Partijlijn: gestemd in lijn met de fractiemeerderheid van de eigen partij. Wethouders hebben in de raad geen stemrecht; hun stemmen van vóór aantreden als college (juli 2026) telden nog als raadslid. Klik op een naam voor het stemoverzicht en conformiteitsscores van deze persoon.</p>
      </div>
      </div>
    </div>
  );
}
