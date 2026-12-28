import React from "react";

/* ==========================================================================
   BoomSmiley — boom-icoon in 4 "groeistadia" als KPI-smiley:
   0 = kale boom, 1 = paar blaadjes, 2 = half vol in blad, 3 = volle boom.
   ========================================================================== */

// blaadjes per niveau: [cx, cy, r]
const BLAADJES: [number, number, number][][] = [
  [], // 0: kaal
  [[32, 22, 6], [24, 30, 5], [40, 30, 5]], // 1: paar blaadjes
  [[32, 18, 7], [22, 26, 6], [42, 26, 6], [28, 34, 5], [36, 34, 5]], // 2: half vol
  [[32, 14, 7], [22, 20, 7], [42, 20, 7], [16, 30, 6], [48, 30, 6], [26, 30, 6], [38, 30, 6], [32, 26, 6], [32, 36, 5]], // 3: vol in blad
];

export function BoomSmiley({ niveau, className = "h-8 w-8", title }: { niveau: 0 | 1 | 2 | 3; className?: string; title?: string }) {
  const labels = ["Kale boom", "Boom met een paar blaadjes", "Half vol in blad", "Volle boom met bladeren"];
  const bladeren = BLAADJES[niveau];
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title ?? labels[niveau]}>
      {title && <title>{title}</title>}
      {/* stam en takken */}
      <path d="M32 58 L32 34 M32 40 L22 28 M32 40 L42 28 M32 46 L26 38 M32 46 L38 38" stroke="#7c4a21" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="24" y="56" width="16" height="4" rx="2" fill="#7c4a21" />
      {/* bladeren */}
      {bladeren.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={niveau === 3 ? "#15803d" : "#22c55e"} stroke="#166534" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

/* Niveau op basis van boomkroon-bedekkingspercentage (3-30-300): <10 kaal, 10-20 paar blaadjes, 20-30 half vol, >=30 volle boom */
export function boomNiveau(pct: number): 0 | 1 | 2 | 3 {
  if (pct >= 30) return 3;
  if (pct >= 20) return 2;
  if (pct >= 10) return 1;
  return 0;
}
