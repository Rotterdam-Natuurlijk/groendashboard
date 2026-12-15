import { useMemo, useState } from "react";
import { IconMagnifier, IconUsers2, IconChart, IconGavel, IconMapPin } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import type { ZoekFocusSoort, ZoekResultaat } from "@/types";
import { ZOEK_SOORT_INFO } from "@/model/config";
import { LEDEN } from "@/model/leden";
import { VOORSTELLEN } from "@/model/voorstellen";
import { MELDINGEN, UITSPRAKEN } from "@/model/meldingen";

export function zoekNorm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function zoekInDashboard(q: string): ZoekResultaat[] {
  const qn = zoekNorm(q.trim());
  if (qn.length < 2) return [];
  const heeft = (...velden: (string | undefined)[]) => velden.some((v) => v != null && zoekNorm(v).includes(qn));
  const uit: ZoekResultaat[] = [];
  LEDEN.forEach((l) => {
    if (heeft(l.naam, l.partij, l.rol, l.portefeuille))
      uit.push({ soort: "lid", id: l.id, titel: l.naam, sub: `${l.rol === "wethouder" ? "Wethouder" : "Raadslid"} · ${l.partij}${l.portefeuille ? " · " + l.portefeuille : ""}` });
  });
  VOORSTELLEN.forEach((v) => {
    if (heeft(v.titel, v.onderwerp, v.indieners, v.uitslag))
      uit.push({ soort: "voorstel", id: v.id, titel: v.titel, sub: `${v.datum} · ${v.onderwerp} · ${v.uitslag}` });
  });
  UITSPRAKEN.forEach((u) => {
    if (heeft(u.titel, u.zaaknummer, u.instantie, u.samenvatting))
      uit.push({ soort: "uitspraak", id: u.id, titel: u.titel, sub: `${u.instantie} · ${u.datum} · ${u.zaaknummer}` });
  });
  MELDINGEN.forEach((m) => {
    if (heeft(m.locatie, m.detail, m.bron, m.status, m.id))
      uit.push({ soort: "melding", id: m.id, titel: m.locatie, sub: `${m.type === "geplant" ? "geplant" : m.type === "gekapt" ? "gekapt" : "ziek/onderzoek"} · ${m.datum}${m.detail ? " · " + m.detail : ""}` });
  });
  return uit;
}

export function ZoekBalk({ onResultaat }: { onResultaat: (r: ZoekResultaat) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const resultaten = useMemo(() => zoekInDashboard(q), [q]);
  const term = q.trim();

  return (
    <div className="relative w-full md:w-96">
      <div className="relative">
        <IconMagnifier className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <Input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && resultaten.length > 0) { onResultaat(resultaten[0]); setOpen(false); }
          }}
          placeholder="Zoek: raadslid, voorstel, uitspraak, locatie…"
          aria-label="Zoeken in het dashboard"
          className="bg-white pl-9"
        />
      </div>
      {open && term.length >= 2 && (
        <div>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
            {resultaten.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">Geen resultaten voor &ldquo;{term}&rdquo;. Probeer een andere naam, onderwerp of locatie.</p>
            ) : (
              <div>
                <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{resultaten.length} resultaten · klik om te openen</div>
                {(["lid", "voorstel", "uitspraak", "melding"] as ZoekFocusSoort[]).map((soort) => {
                  const groep = resultaten.filter((r) => r.soort === soort);
                  if (groep.length === 0) return null;
                  return (
                    <div key={soort} className="border-t border-slate-100">
                      <div className="px-3 pb-0.5 pt-2 text-[11px] font-bold uppercase tracking-wide text-emerald-800">{ZOEK_SOORT_INFO[soort].label}</div>
                      {groep.map((r) => (
                        <button
                          key={r.soort + "-" + r.id}
                          type="button"
                          onClick={() => { setOpen(false); onResultaat(r); }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        >
                          {r.soort === "lid" ? <IconUsers2 className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "voorstel" ? <IconChart className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "uitspraak" ? <IconGavel className="h-4 w-4 shrink-0 text-emerald-700" /> : <IconMapPin className="h-4 w-4 shrink-0 text-emerald-700" />}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{r.titel}</span>
                            <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{ZOEK_SOORT_INFO[r.soort].tab === "stemgedrag" ? "stemgedrag" : ZOEK_SOORT_INFO[r.soort].tab === "juridisch" ? "juridisch" : "bomen"}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
