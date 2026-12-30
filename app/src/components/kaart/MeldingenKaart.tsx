import React, { useMemo, useRef, useState } from "react";
import { IconMapPin } from "@/lib/icons";
import type { Melding } from "@/types";
import { MELDING_KLEUR, MELDING_LABEL, MELDING_VORM, MELDING_WIJK } from "@/model/meldingen";
import { WIJK_INFO, WIJK_LABELS, WIJK_PADEN, WIJK_MIDDEN } from "@/model/stedelijk";

/* Zwevende tooltip die de muis volgt; positie in beeldschermcoordinaten. */
export function KaartTip({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  const links = Math.max(8, Math.min(x + 14, (typeof window !== "undefined" ? window.innerWidth : 1200) - 232));
  const boven = Math.max(8, Math.min(y + 14, (typeof window !== "undefined" ? window.innerHeight : 800) - 150));
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 w-56 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-xl"
      style={{ left: links, top: boven }}
    >
      {children}
    </div>
  );
}

/* Stand van zaken per wijk voor de kaart-tooltips */
export function WijkTipInhoud({ wijkKey }: { wijkKey: string }) {
  const info = WIJK_INFO[wijkKey];
  if (!info) return <p className="font-bold text-slate-800">Rotterdam</p>;
  return (
    <div>
      <p className="font-bold text-slate-800">{info.naam}</p>
      <p className="mt-1">{String(info.pct).replace(".", ",")}% boomkroonbedekking · {info.ha} ha kroon · {info.opp}</p>
      <p className="mt-1 text-slate-500">Mutatie bomenbestand 2025: {info.mutatie ?? "onbekend"}</p>
    </div>
  );
}

/* Interactieve kaart met echte meldingen en feiten op de wijkvormen van
   Rotterdam: verslepen met muis of touch, zoomknoppen, wijk-tooltips en
   klikbare stippen per verleende kapvergunning of bomenbalans-cijfer.
   Posities indicatief, op wijk/stadsdeel geschat. In productie vervang je
   deze weergave door een Leaflet-kaart met de NHV-kaartviewer als officiële
   laag voor herstelzones. */
export function MeldingenKaart({ meldingen, geselecteerd, onSelect }: { meldingen: Melding[]; geselecteerd: string | null; onSelect: (id: string) => void }) {
  const [vb, setVb] = useState<[number, number, number, number]>([0, 0, 640, 280]);
  const sleepRef = useRef<{ px: number; py: number; breed: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [hoverMelding, setHoverMelding] = useState<Melding | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  /* Een stip per melding, verspreid rond het wijkmidden (gouden hoek);
     live kapvergunningen hebben een exacte kaartpositie (kx/ky) */
  const posities = useMemo(() => {
    const gezien: Record<string, number> = {};
    return meldingen.map((m) => {
      if (m.kx != null && m.ky != null) return { m, x: m.kx, y: m.ky };
      const key = MELDING_WIJK[m.id] ?? "HAV";
      const c = WIJK_MIDDEN[key] ?? { x: 320, y: 140 };
      const i = gezien[key] ?? 0;
      gezien[key] = i + 1;
      const hoek = i * 2.39996;
      const r = i === 0 ? 0 : 8 + 2.5 * i;
      return { m, x: c.x + r * Math.cos(hoek), y: c.y + r * 0.8 * Math.sin(hoek) };
    });
  }, [meldingen]);

  const zoom = (f: number) => {
    setVb(([x, y, w, h]) => {
      const nw = Math.min(640, Math.max(80, w * f));
      const nh = nw * (280 / 640);
      const kx = Math.max(0, Math.min(x + w / 2 - nw / 2, 640 - nw));
      const ky = Math.max(0, Math.min(y + h / 2 - nh / 2, 280 - nh));
      return [kx, ky, nw, nh];
    });
  };
  const zoomIn = () => zoom(0.75);
  const zoomUit = () => zoom(1 / 0.75);
  const reset = () => setVb([0, 0, 640, 280]);

  const slepenStart = (e: React.PointerEvent<HTMLDivElement>) => {
    sleepRef.current = { px: e.clientX, py: e.clientY, breed: e.currentTarget.clientWidth || 640 };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer capture niet beschikbaar */ }
  };
  const slepenBeweeg = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sleepRef.current;
    if (!s) return;
    const schaal = vb[2] / s.breed;
    const dx = (e.clientX - s.px) * schaal;
    const dy = (e.clientY - s.py) * schaal;
    sleepRef.current = { px: e.clientX, py: e.clientY, breed: s.breed };
    setVb(([x, y, w, h]) => [Math.max(0, Math.min(x - dx, 640 - w)), Math.max(0, Math.min(y - dy, 280 - h)), w, h]);
  };
  const slepenStop = () => { sleepRef.current = null; };

  return (
    <div
      className="relative cursor-grab touch-none select-none overflow-hidden rounded-xl border border-slate-200 bg-[#eef6ef]"
      role="application"
      aria-label="Kaart van Rotterdam met meldingen en feiten. Versleep met muis of touch, gebruik de zoomknoppen, beweeg over een wijk voor cijfers en klik op een stip voor details."
      onPointerDown={slepenStart}
      onPointerMove={slepenBeweeg}
      onPointerUp={slepenStop}
      onPointerCancel={slepenStop}
    >
      <svg viewBox={`${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]}`} className="block h-auto w-full">
        {WIJK_PADEN.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill={hoverWijk === p.key ? "#d8ecd9" : "#e9f3ea"}
            fillRule="evenodd"
            stroke="#ffffff"
            strokeWidth={0.8}
            className="cursor-pointer"
            onPointerEnter={(e) => { setHoverWijk(p.key); setTip({ x: e.clientX, y: e.clientY }); }}
            onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY })}
            onPointerLeave={() => setHoverWijk(null)}
          />
        ))}
        {WIJK_LABELS.map((l) => (
          <text key={l.key} x={l.x} y={l.y - 4} fontSize={Math.max(5, l.fs)} fill="#3f5b46" textAnchor="middle" opacity="0.9" className="pointer-events-none select-none">{l.naam}</text>
        ))}
        {posities.map(({ m, x, y }) => {
          const actief = geselecteerd === m.id;
          return (
            <g
              key={m.id}
              transform={`translate(${x} ${y})`}
              className="cursor-pointer"
              tabIndex={0}
              role="button"
              aria-label={`${m.locatie}, ${MELDING_LABEL[m.type]}, ${m.datum}. Klik voor details.`}
              onPointerEnter={(e) => { e.stopPropagation(); setHoverMelding(m); setHoverWijk(null); setTip({ x: e.clientX, y: e.clientY }); }}
              onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY })}
              onPointerLeave={() => setHoverMelding(null)}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onSelect(m.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(m.id); } }}
            >
              {actief && <circle r="10.5" fill="none" stroke="#0f172a" strokeWidth="1.4" />}
              {MELDING_VORM[m.type] === "vierkant" ? (
                <rect x={-6} y={-6} width={12} height={12} rx={2} fill={MELDING_KLEUR[m.type]} stroke="#ffffff" strokeWidth="1.6" />
              ) : MELDING_VORM[m.type] === "driehoek" ? (
                <path d="M0 -7.5 L6.5 5.5 L-6.5 5.5 Z" fill={MELDING_KLEUR[m.type]} stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
              ) : (
                <circle r={7} fill={MELDING_KLEUR[m.type]} stroke="#ffffff" strokeWidth="1.6" />
              )}
              <text y="2.2" fontSize="7" fill="#ffffff" textAnchor="middle" className="pointer-events-none select-none font-bold">{m.type === "geplant" ? "+" : m.type === "ziek" ? "!" : "−"}</text>
            </g>
          );
        })}
      </svg>
      <div className="absolute right-2 top-2 z-30 flex flex-col gap-1">
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-lg font-bold leading-none text-slate-700 shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={zoomIn} aria-label="Inzoomen">+</button>
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-lg font-bold leading-none text-slate-700 shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={zoomUit} aria-label="Uitzoomen">&#8722;</button>
        <button type="button" className="h-8 w-8 rounded-lg border border-slate-300 bg-white shadow hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={reset} aria-label="Terug naar heel Rotterdam"><IconMapPin className="h-3.5 w-3.5 text-slate-700" /></button>
      </div>
      {(hoverWijk || hoverMelding) && tip && (
        <KaartTip x={tip.x} y={tip.y}>
          {hoverWijk && <WijkTipInhoud wijkKey={hoverWijk} />}
          {hoverMelding && (
            <div>
              <p className="font-bold text-slate-800">{hoverMelding.locatie}</p>
              <p className="mt-1">{hoverMelding.datum} · {MELDING_LABEL[hoverMelding.type]} ({hoverMelding.status})</p>
              {hoverMelding.detail && <p className="mt-1 text-slate-500">{hoverMelding.detail}</p>}
              <p className="mt-1 text-slate-500">Klik op de stip voor de bron en details.</p>
            </div>
          )}
        </KaartTip>
      )}
    </div>
  );
}
