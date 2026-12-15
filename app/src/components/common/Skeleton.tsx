import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ==========================================================================
   SKELETONS — laad-placeholders per UI-vorm.
   Getoond zolang een asynchrone bron bezig is (live ArcGIS-fetch, iframe,
   straks de Python-pipeline); bij falen volgt de momentopname/fallback,
   zodat de pagina nooit mee-faalt. Visuals zijn aria-hidden met een
   sr-only statusmelding voor screenreaders.
   ========================================================================== */

/* Basisblok met pulse-animatie — puur visueel */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" style={style} className={cn("animate-pulse rounded-md bg-slate-200", className)} />;
}

/* Wrapper met sr-only statusmelding; visuals verborgen voor hulptechnologie */
function LaadStatus({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label ?? "Laden…"}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/* KPI-kaart: labelregel, groot getal, subregel */
export function SkeletonKpi({ label, className }: { label?: string; className?: string }) {
  return (
    <LaadStatus label={label} className={className}>
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </LaadStatus>
  );
}

/* Grafiek: assen + balken met wisselende hoogte (recharts-achtig silhouet) */
export function SkeletonChart({ label, balken = 8, className, hoogte = 256 }: { label?: string; balken?: number; className?: string; hoogte?: number }) {
  return (
    <LaadStatus label={label} className={className}>
      <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-4" style={{ height: hoogte }}>
        {Array.from({ length: balken }).map((_, i) => (
          <Skeleton key={i} className="flex-1" style={{ height: `${35 + ((i * 37) % 55)}%` }} />
        ))}
      </div>
    </LaadStatus>
  );
}

/* Lijst: rijen met datum, badge-vorm en tekstregel */
export function SkeletonList({ label, rijen = 4, className }: { label?: string; rijen?: number; className?: string }) {
  return (
    <LaadStatus label={label} className={className}>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {Array.from({ length: rijen }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 px-3 py-2.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-3 flex-1" />
          </li>
        ))}
      </ul>
    </LaadStatus>
  );
}

/* Kaart-oppervlak (SVG-kaart of iframe) met gecentreerde laadregels */
export function SkeletonMap({ label, hoogte = 420, className }: { label?: string; hoogte?: number; className?: string }) {
  return (
    <LaadStatus label={label} className={className}>
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50" style={{ height: hoogte }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2/3 space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="mx-auto h-3 w-4/5" />
            <Skeleton className="mx-auto h-3 w-3/5" />
          </div>
        </div>
      </div>
    </LaadStatus>
  );
}

/* Badge/pill-vorm — voor filterknoppen en tellers die (nog) geen waarde hebben */
export function SkeletonBadge({ className }: { className?: string }) {
  return <Skeleton className={cn("h-6 w-28 rounded-full", className)} />;
}

/* Tekstblok: titelregel + doorlopende regels */
export function SkeletonText({ label, regels = 3, className }: { label?: string; regels?: number; className?: string }) {
  return (
    <LaadStatus label={label} className={className}>
      <div className="space-y-2">
        {Array.from({ length: regels }).map((_, i) => (
          <Skeleton key={i} className={cn("h-3", i === 0 ? "w-1/3" : i === regels - 1 ? "w-2/3" : "w-full")} />
        ))}
      </div>
    </LaadStatus>
  );
}
