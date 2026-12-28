import React from "react";

/* ==========================================================================
   BoomSmiley — natuurgetrouwe boom in 4 "groeistadia" als KPI-smiley:
   0 = kale boom, 1 = paar blaadjes, 2 = half vol in blad, 3 = volle boom.
   Stam en takken zijn gebogen paden met afnemende dikte; elk blaadje is
   een puntig ovaal in een wisselende groentint.
   ========================================================================== */

/* één blaadje: puntig ovaal, getekend rond de oorsprong (wordt geroteerd/verschaald) */
const LEAF = "M0 -5 C3 -3.5 4.2 0.5 0 5.5 C-4.2 0.5 -3 -3.5 0 -5 Z";
const GROENEN = ["#15803d", "#16a34a", "#22c55e", "#4ade80", "#14532d"];

/* bladeren per niveau: [x, y, rotatie(graden), schaal, kleurIndex] — gepositioneerd rond de takkenpunten */
type Blad = [number, number, number, number, number];
const BLADEREN: Blad[][] = [
  [], // 0: kaal
  [
    [20, 27, 35, 1.0, 1],   // paar blaadjes aan de takkenpunten
    [44, 25, -35, 1.0, 2],
    [32, 19, 0, 0.95, 3],
  ],
  [
    [20, 27, 40, 1.05, 1],
    [44, 25, -40, 1.05, 2],
    [32, 18, 0, 1.0, 0],
    [26, 22, 70, 0.95, 3],
    [38, 22, -70, 0.95, 4],
    [27, 31, 15, 0.9, 2],
    [37, 31, -15, 0.9, 1],
    [32, 26, 0, 0.95, 3],
  ],
  [
    [32, 15, 0, 1.1, 0],
    [25, 18, 55, 1.1, 1],
    [39, 18, -55, 1.1, 2],
    [18, 24, 70, 1.1, 3],
    [46, 24, -70, 1.1, 4],
    [20, 30, 35, 1.05, 2],
    [44, 30, -35, 1.05, 1],
    [26, 25, 20, 1.05, 3],
    [38, 25, -20, 1.05, 0],
    [32, 21, 0, 1.1, 4],
    [30, 31, 10, 1.0, 1],
    [35, 32, -10, 1.0, 2],
    [23, 33, 50, 0.95, 0],
    [41, 33, -50, 0.95, 3],
    [32, 36, 0, 0.9, 1],
    [28, 28, 80, 0.9, 4],
  ],
];

/* takken: [path, strokeWidth] — gebogen lijnen vanuit de stam naar buiten/boven */
const TAKKEN: [string, number][] = [
  ["M32 46 C28 40 24 35 20 30", 2.6],
  ["M32 44 C36 38 40 33 44 28", 2.6],
  ["M32 40 C30 34 29 29 28 24", 2.2],
  ["M32 40 C34 34 35 29 36 24", 2.2],
  ["M32 36 C32 31 32 27 32 22", 2.0],
  ["M24 35 C22 32 21 30 20 28", 1.5],
  ["M40 33 C42 30 43 28 44 26", 1.5],
  ["M29 30 C27 27 26 25 26 23", 1.4],
  ["M35 30 C37 27 38 25 38 23", 1.4],
];

export function BoomSmiley({ niveau, className = "h-8 w-8", title }: { niveau: 0 | 1 | 2 | 3; className?: string; title?: string }) {
  const labels = ["Kale boom", "Boom met een paar blaadjes", "Half vol in blad", "Volle boom met bladeren"];
  const bladeren = BLADEREN[niveau];
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title ?? labels[niveau]}>
      {title && <title>{title}</title>}
      {/* grond */}
      <ellipse cx="32" cy="59.5" rx="11" ry="2.6" fill="#d9f0d3" />
      {/* stam: brede voet, steeds dunner naar boven */}
      <path d="M32 59 C31.5 52 31.5 45 32 36" stroke="#7c4a21" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M32 38 C32 33 32 28 32 22" stroke="#8a5527" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* takken */}
      {TAKKEN.map(([d, w], i) => (
        <path key={i} d={d} stroke="#7c4a21" strokeWidth={w} strokeLinecap="round" fill="none" />
      ))}
      {/* bladeren: puntige blaadjes in wisselende groentinten */}
      {bladeren.map(([x, y, rot, s, k], i) => (
        <path
          key={i}
          d={LEAF}
          transform={'translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')'}
          fill={GROENEN[k % GROENEN.length]}
          stroke="#14532d"
          strokeWidth="0.6"
        />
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
