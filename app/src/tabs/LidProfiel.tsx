import { IconCheck, IconXmark, IconUsers2 } from "@/lib/icons";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScoreMeter, StemIcon } from "@/components/common";
import type { Lid, Voorstel } from "@/types";
import { Raads } from "@/model/raads";
import { partijOp } from "@/model/leden";
import { VOORSTELLEN } from "@/model/voorstellen";
import { PARTIJKLEUR, ZETELS, COALITIE } from "@/model/meldingen";

/* ==========================================================================
   LIDPROFIEL — stemoverzicht en conformiteitsscores van één raadslid/wethouder
   ========================================================================== */
export default function LidProfiel({ lid, onOpenVoorstel }: { lid: Lid; onOpenVoorstel: (v: Voorstel) => void }) {
  const { voteOf, lidScores, nhvVerwacht, fmtDatum } = Raads;
  const scores = lidScores(lid);
  return (
    <div className="space-y-5">
      <DialogHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }}>
            {lid.naam.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div>
            <DialogTitle className="text-left text-xl">{lid.naam}</DialogTitle>
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }} />
              {lid.partij} · {lid.zetels ?? ZETELS[lid.partij] ?? "?"} zetels{(lid.coalitie ?? COALITIE.includes(lid.partij)) ? " · coalitie" : " · oppositie"} · {lid.rol === "wethouder" ? `Wethouder${lid.portefeuille ? ` (${lid.portefeuille})` : ""}` : "Raadslid"}{lid.van ? ` · zetel ${lid.van.slice(0, 4)}${lid.tot ? `-${lid.tot.slice(0, 4)}` : "-nu"}` : ""} · <IconUsers2 className="h-3.5 w-3.5" /> {VOORSTELLEN.filter((v) => voteOf(lid, v) !== "afwezig").length} stemmen
            </p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-wrap gap-4">
        <ScoreMeter label="Conform eigen partijstandpunt" pct={scores.partij} kleur={PARTIJKLEUR[lid.partij]} />
        <ScoreMeter label="Overeenkomst Rotterdam Natuurlijk!" pct={scores.rn} kleur="#0d9488" />
        <ScoreMeter label="Overeenkomst NHV-doelen" pct={scores.nhv} kleur="#15803d" />
      </div>

      <div>
        <h4 className="mb-2 text-sm font-bold text-slate-700">Stemoverzicht over tijd</h4>
        {lid.rol === "wethouder" && (
          <p className="mb-2 text-xs text-slate-500">Wethouders hebben in de gemeenteraad geen stemrecht; onderstaande stemmen zijn geplaatst vóór aantreden als college van B&amp;W.</p>
        )}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Datum</th>
                <th className="px-3 py-2">Voorstel</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {[...VOORSTELLEN].sort((a, b) => (a.datum < b.datum ? 1 : -1)).filter((v) => voteOf(lid, v) !== "afwezig").map((v) => {
                const s = voteOf(lid, v);
                const verwacht = nhvVerwacht(v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? s === verwacht : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(lid, v.datum)] : lid.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(lid, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={v.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fmtDatum(v.datum)}</td>
                    <td className="px-3 py-2">
                      <button
                        className="text-left font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenVoorstel(v)}
                      >
                        {v.titel}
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
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /></span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /></span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
