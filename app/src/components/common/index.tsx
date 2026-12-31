import React, { useRef, useState } from "react";
import { IconCheck, IconXmark, IconMinus } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import type { Stem } from "@/types";
import { THEME } from "@/model/config";

/* ==========================================================================
   KLEINE UI-ONDERDELEN (gedeeld over meerdere tabbladen)
   ========================================================================== */
export function StemIcon({ stem, withLabel = false }: { stem: Stem; withLabel?: boolean }) {
  const map: Record<Stem, { icon: React.ReactNode; label: string; kleur: string }> = {
    voor: { icon: <IconCheck className="h-4 w-4" />, label: "Voor", kleur: THEME.voor },
    tegen: { icon: <IconXmark className="h-4 w-4" />, label: "Tegen", kleur: THEME.tegen },
    onthouding: { icon: <IconMinus className="h-4 w-4" />, label: "Onthouding", kleur: "inherit" },
    afwezig: { icon: <IconMinus className="h-4 w-4" />, label: "Afwezig", kleur: "inherit" },
  };
  const m = map[stem];
  return (
    <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: m.kleur }}>
      {m.icon}
      {withLabel && <span className="text-sm">{m.label}</span>}
    </span>
  );
}

export function ScoreMeter({ label, pct, kleur }: { label: string; pct: number | null; kleur: string }) {
  return (
    <div className="min-w-[150px] flex-1">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="text-lg font-bold" style={{ color: kleur }}>
          {pct === null ? "n.v.t." : `${pct}%`}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="meter" aria-valuenow={pct ?? undefined} aria-label={label}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct ?? 0}%`, backgroundColor: kleur }} />
      </div>
    </div>
  );
}

export function NhBadge({ status }: { status: "conform" | "strijdig" | "neutraal" }) {
  if (status === "conform")
    return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> NHV: conform</Badge>;
  if (status === "strijdig")
    return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> NHV: strijdig</Badge>;
  return <Badge variant="outline">NHV: neutraal</Badge>;
}

/* Tooltip bij hover of toetsenbordfocus: beweeg over het element om de
   toelichting te zien; op een touchapparaat werkt tikken ook. */
export function ClickTooltip({
  inhoud,
  placement = "bottom",
  className = "",
  children,
}: {
  inhoud: React.ReactNode;
  placement?: "top" | "bottom";
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Open direct bij hover/focus; bij weggehen pas na 250 ms sluiten, zodat de
  // cursor rustig de tooltip in kan (incl. hyperlinks/selecteerbare tekst).
  const openNow = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } setOpen(true); };
  const closeLater = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 250); };
  return (
    <div
      className={`relative ${className}`}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      onMouseEnter={openNow}
      onMouseLeave={closeLater}
      onFocus={openNow}
      onBlur={closeLater}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-label="Toelichting"
        className="block h-full cursor-pointer rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {children}
      </div>
      {open && (
        <div
          role="tooltip"
          onMouseEnter={openNow}
          onMouseLeave={closeLater}
          className={`absolute left-0 z-50 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xl ${
            placement === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
          }`}
        >
          {inhoud}
          <div className="mt-2 text-right">
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false); }}
              className="rounded-md px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* Informatie-pictogram (.inline, geen externe iconenlibrary nodig) */
export function IcoonInfo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

/* Boom-pictogram voor de kaartweergave (eigen SVG, geen iconenlibrary) */
export function BoomPictogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2 19 11h-3.2l4.7 7H14v4h-4v-4H3.5l4.7-7H5z" />
    </svg>
  );
}
