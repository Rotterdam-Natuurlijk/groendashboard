"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import DATA from "./data";
import CSS from "./styles";

type Data = typeof DATA;
type Motie = Data["moties"][number];
type Partij = Data["partijen"][number];
type Uitspraak = Data["uitspraken"][number];
type Stem = "voor" | "tegen" | "onthouden";

const ONDERWERP_LABEL: Record<string, string> = {
  bomen: "Bomen",
  bomenkap: "Bomenkap",
  groen: "Groen",
  natuur: "Natuur",
  bouwen: "Bouwen/wonen"
};

const IMPACT_LABEL: Record<string, string> = {
  ontwikkelaar: "voordeel projectontwikkelaar",
  extra_gebouwen: "extra gebouwen",
  groen_impact: "impact op groen"
};

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("nl-NL");

function votesVoorMotie(data: Data, m: Motie): Record<string, Stem> {
  if (m.votes === "unaniem") {
    const v: Record<string, Stem> = {};
    data.partijen.forEach(p => { v[p.id] = "voor"; });
    return v;
  }
  return ((m.votes as unknown) as Record<string, Stem>) || {};
}

function partyById(data: Data, id: string) {
  return data.partijen.find(p => p.id === id || p.naam.toLowerCase() === String(id).toLowerCase());
}

function expectedVote(richting: string, ref: "RN" | "NHV") {
  return richting === "groen" ? "voor" : "tegen";
}

function partyExpectedVote(p: Partij, richting: string): Stem | "neutraal" | null {
  const g = p.stance && p.stance.groen;
  if (!g) return null;
  if (g >= 4) return richting === "groen" ? "voor" : "tegen";
  if (g <= 2) return richting === "groen" ? "tegen" : "voor";
  return "neutraal";
}

function matchStats(data: Data) {
  const perParty: Record<string, { partij: { m: number; n: number }; RN: { m: number; n: number }; NHV: { m: number; n: number } }> = {};
  data.partijen.forEach(p => { perParty[p.id] = { partij: { m: 0, n: 0 }, RN: { m: 0, n: 0 }, NHV: { m: 0, n: 0 } }; });
  data.moties.forEach(m => {
    if (m.gremium !== "raad") return;
    const votes = votesVoorMotie(data, m);
    data.partijen.forEach(p => {
      const v = votes[p.id] as Stem | undefined;
      if (!v) return;
      const expP = partyExpectedVote(p, m.richting);
      if (expP && expP !== "neutraal") {
        perParty[p.id].partij.n++;
        if (v === expP) perParty[p.id].partij.m++;
      }
      (["RN", "NHV"] as const).forEach(ref => {
        const exp = expectedVote(m.richting, ref);
        perParty[p.id][ref].n++;
        if (v === exp) perParty[p.id][ref].m++;
      });
    });
  });
  return perParty;
}

const pct = (x: { m: number; n: number }) => (x.n === 0 ? null : Math.round((100 * x.m) / x.n));

function Chip({ text, cls }: { text: string; cls?: string }) {
  return <span className={`chip ${cls || ""}`}>{text}</span>;
}

function VoteChip({ v }: { v: Stem }) {
  if (v === "voor") return <Chip text="VOOR" cls="voor" />;
  if (v === "tegen") return <Chip text="TEGEN" cls="tegen" />;
  return <Chip text="ONTHOUDEN" cls="onth" />;
}

function StackedBar({ segments, width = 520, height = 26 }: { segments: { label: string; value: number; color: string }[]; width?: number; height?: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let x = 0;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img">
      {segments.map((seg, i) => {
        if (!seg.value) return null;
        const w = (seg.value / total) * width;
        const el = <rect key={i} x={x} y={0} width={Math.max(w, 0.5)} height={height} rx={4} fill={seg.color} className="seg"><title>{`${seg.label}: ${seg.value}`}</title></rect>;
        x += w;
        return el;
      })}
    </svg>
  );
}

function Legend({ items }: { items: { label: string; value?: number; color: string }[] }) {
  return (
    <div className="chart-legend">
      {items.map((it, i) => (
        <span key={i} className="legend-item">
          <span className="dot" style={{ background: it.color }} />
          {it.label}{it.value !== undefined ? ` (${fmt(it.value)})` : ""}
        </span>
      ))}
    </div>
  );
}

interface Series { naam: string; kleur: string; type?: "line" | "bar"; punten: { x: string; y: number | null; missing?: string }[] }

function LineChart({ labels, series, width = 640, height = 280, zeroBase = false }: { labels: string[]; series: Series[]; width?: number; height?: number; zeroBase?: boolean }) {
  const padL = 56, padR = 16, padT = 18, padB = 34;
  const iw = width - padL - padR, ih = height - padT - padB;
  const allY: number[] = [];
  series.forEach(s => s.punten.forEach(p => { if (p.y !== null) allY.push(p.y as number); }));
  let yMax = Math.max(1, ...allY), yMin = Math.min(0, ...allY);
  if (zeroBase) yMin = Math.min(0, yMin);
  const span0 = (yMax - yMin) || 1;
  yMax += span0 * 0.08; yMin -= span0 * 0.08;
  const xAt = (i: number) => padL + (i + 0.5) * (iw / labels.length);
  const yAt = (y: number) => padT + ih - ((y - yMin) / (yMax - yMin)) * ih;
  const ticks = 4;
  const tickVals: number[] = [];
  for (let t = 0; t <= ticks; t++) tickVals.push(yMin + (yMax - yMin) * (t / ticks));
  const barCount = series.filter(s => s.type === "bar").length;
  const barW = Math.min(26, (iw / labels.length) * 0.28);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg">
      {tickVals.map((y, i) => (
        <g key={i}>
          <line x1={padL} x2={width - padR} y1={yAt(y)} y2={yAt(y)} stroke="#2c3a33" strokeWidth={1} />
          <text x={padL - 8} y={yAt(y) + 4} textAnchor="end" className="axis-text">{fmt(Math.round(y))}</text>
        </g>
      ))}
      {labels.map((l, i) => (
        <text key={i} x={xAt(i)} y={height - padB + 20} textAnchor="middle" className="axis-text">{l}</text>
      ))}
      {yMin < 0 && yMax > 0 && <line x1={padL} x2={width - padR} y1={yAt(0)} y2={yAt(0)} stroke="#5a6b60" strokeDasharray="4 3" strokeWidth={1} />}
      {series.map((s, si) => {
        if (s.type === "bar") {
          const bars = series.filter(x => x.type === "bar");
          const off = (bars.indexOf(s) - (bars.length - 1) / 2) * (barW + 4);
          return (
            <g key={si}>
              {s.punten.map((p, i) => {
                const cx = xAt(i) + off;
                if (p.y === null) {
                  return (
                    <g key={i}>
                      <line x1={cx - barW / 2} x2={cx + barW / 2} y1={yAt(0)} y2={yAt(0)} stroke="#94a3b8" strokeWidth={2} strokeDasharray="3 2" />
                      <text x={cx} y={yAt(0) - 6} textAnchor="middle" className="bar-label missing-label"><title>{`${s.naam} ${labels[i]}: ${p.missing || "nog geen cijfer beschikbaar"}`}</title>n.n.b.</text>
                    </g>
                  );
                }
                const y = p.y as number;
                const h = Math.abs(yAt(y) - yAt(0));
                return (
                  <g key={i}>
                    <rect x={cx - barW / 2} y={y >= 0 ? yAt(y) : yAt(0)} width={barW} height={Math.max(h, 1)} rx={3} fill={s.kleur} className="seg"><title>{`${s.naam} ${labels[i]}: ${fmt(y)}`}</title></rect>
                    <text x={cx} y={y >= 0 ? yAt(y) - 5 : yAt(0) + Math.max(h, 1) + 12} textAnchor="middle" className="bar-label">{fmt(Math.abs(y))}</text>
                  </g>
                );
              })}
            </g>
          );
        }
        const pts = s.punten.map((p, i) => (p.y === null ? null : `${xAt(i)},${yAt(p.y as number)}`)).filter(Boolean).join(" ");
        return (
          <g key={si}>
            {pts.includes(" ") && <polyline points={pts} fill="none" stroke={s.kleur} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
            {s.punten.map((p, i) => p.y === null ? null : <circle key={i} cx={xAt(i)} cy={yAt(p.y as number)} r={4} fill={s.kleur} className="seg"><title>{`${s.naam} ${labels[i]}: ${fmt(p.y)}`}</title></circle>)}
          </g>
        );
      })}
    </svg>
  );
}

function Gauge({ pct: p, label, sublabel, color }: { pct: number; label: string; sublabel: string; color: string }) {
  const W = 200, H = 120, r = 80, cx = W / 2, cy = H - 16;
  const a0 = Math.PI, a1 = 2 * Math.PI;
  const arc = (x0: number, y0: number, x1: number, y1: number, col: string) => {
    const large = Math.abs(x1 - x0) > r ? 1 : 0;
    return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
  };
  const P = Math.max(0, Math.min(1, p));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg gauge">
      <path d={arc(cx + r * Math.cos(a0), cy + r * Math.sin(a0), cx + r * Math.cos(a1), cy + r * Math.sin(a1), "#24332b")} fill="none" stroke="#24332b" strokeWidth={18} strokeLinecap="round" />
      <path d={arc(cx + r * Math.cos(a0), cy + r * Math.sin(a0), cx + r * Math.cos(a0 + P * Math.PI), cy + r * Math.sin(a0 + P * Math.PI), color)} fill="none" stroke={color} strokeWidth={18} strokeLinecap="round" />
      <text x={cx} y={cy - 26} textAnchor="middle" className="gauge-value">{label}</text>
      <text x={cx} y={cy - 8} textAnchor="middle" className="gauge-sub">{sublabel}</text>
    </svg>
  );
}

function Counter({ target }: { target: number }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVal(target); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now(), dur = 1400;
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / dur);
          setVal(Math.round(target * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [target]);
  return <div ref={ref} className="teller-groot">{fmt(val)}</div>;
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let cls = "badge";
  if (s.includes("aangenomen") || s.includes("vastgesteld")) cls += " goed";
  if (s.includes("verworpen")) cls += " slecht";
  if (s.includes("ibabs") || s.includes("collegebesluit") || s.includes("mededeling") || s.includes("vergunning")) cls += " info";
  return <span className={cls}>{status}</span>;
}

function AlignmentChips({ data, m, partij }: { data: Data; m: Motie; partij: Partij }) {
  const v = votesVoorMotie(data, m)[partij.id] as Stem | undefined;
  if (!v) return <Chip text="geen stem bekend" cls="onbekend" />;
  const out: { t: string; ok: boolean }[] = [];
  const expP = partyExpectedVote(partij, m.richting);
  if (expP && expP !== "neutraal") out.push({ t: `eigen partijprogramma: ${v === expP ? "✓" : "✗"}`, ok: v === expP });
  (["RN", "NHV"] as const).forEach(ref => {
    const exp = expectedVote(m.richting, ref);
    out.push({ t: `${ref === "RN" ? "Rotterdam Natuurlijk!" : "NHV art. 8"}: ${v === exp ? "✓" : "✗"}`, ok: v === exp });
  });
  return <>{out.map((o, i) => <Chip key={i} text={o.t} cls={o.ok ? "match" : "mismatch"} />)}</>;
}

function MotionCard({ data, m, open, onToggle, onPartyClick }: { data: Data; m: Motie; open: boolean; onToggle: () => void; onPartyClick: (id: string) => void }) {
  const votes = votesVoorMotie(data, m);
  const counts = { voor: 0, tegen: 0, onthouden: 0 } as Record<string, number>;
  Object.values(votes).forEach(v => { if (counts[v] !== undefined) counts[v]++; });
  const hasVotes = Object.keys(votes).length > 0;
  const segs = hasVotes
    ? [
        { label: "Voor", value: counts.voor, color: "#3fbf6f" },
        { label: "Tegen", value: counts.tegen, color: "#e5484d" },
        { label: "Onthouden", value: counts.onthouden, color: "#9aa5a0" }
      ]
    : [];
  return (
    <article className={`motion-card${open ? " open" : ""}`}>
      <header className="motion-head" tabIndex={0} role="button" aria-expanded={open} onClick={onToggle}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); } }}>
        <div className="motion-title">
          <strong>{m.titel}</strong>
          <span className="motion-meta">
            {m.datum} · {m.gremium === "raad" ? "Gemeenteraad" : "College van B&W"} · {ONDERWERP_LABEL[m.onderwerp] || m.onderwerp} · indiener: {m.indiener}
          </span>
        </div>
        <div className="motion-side">
          <StatusBadge status={m.status} />
          <span className="richting" title="Richting van het voorstel">{m.richting === "groen" ? "🌳 groen" : "🏗️ bouw"}</span>
          <span className="chev">{open ? "▾" : "▸"}</span>
        </div>
      </header>
      <div className="motion-bar">
        {hasVotes ? (
          <>
            <StackedBar segments={segs} />
            <Legend items={segs.map(s => ({ label: s.label, value: s.value, color: s.color }))} />
          </>
        ) : (
          <div className="no-votes">Per-fractie/per-persoonstemmen niet publiek in dataset — importeer via iBabs (zie Kaarten &amp; data)</div>
        )}
      </div>
      <div className="motion-detail">
        {m.notitie && <p className="notitie">{m.notitie}</p>}
        <div className="vote-grid">
          {data.partijen.map(p => {
            const v = votes[p.id] as Stem | undefined;
            if (!v && !hasVotes) return null;
            return (
              <div key={p.id} className={`vote-row${v ? "" : " dim"}`}>
                <span className="dot" style={{ background: p.kleur }} />
                <span className="pnaam" style={{ cursor: "pointer" }} onClick={() => onPartyClick(p.id)} title="Klik om op deze partij te filteren">
                  {p.naam} <em>({p.zetels} zetels)</em>
                </span>
                {v ? <VoteChip v={v} /> : <Chip text="onbekend" cls="onbekend" />}
                <span className="align">{v ? <AlignmentChips data={data} m={m} partij={p} /> : null}</span>
              </div>
            );
          })}
        </div>
        <div className="motion-foot">
          <span className="bron">Bron: {m.bron}</span>
          {m.link && <a href={m.link} target="_blank" rel="noopener">Bron openen ↗</a>}
        </div>
      </div>
    </article>
  );
}

function Stemgedrag({ data }: { data: Data }) {
  const [zoek, setZoek] = useState("");
  const [gremium, setGremium] = useState("alle");
  const [onderwerp, setOnderwerp] = useState("alle");
  const [jaar, setJaar] = useState("alle");
  const [party, setParty] = useState("alle");
  const [sort, setSort] = useState("datum-desc");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const jaren = useMemo(() => Array.from(new Set(data.moties.map(m => m.datum.slice(0, 4)))).sort().reverse(), [data.moties]);
  const onderwerpen = useMemo(() => Array.from(new Set(data.moties.map(m => m.onderwerp))), [data.moties]);

  const list = useMemo(() => {
    let l = data.moties.filter(m => {
      if (gremium !== "alle" && m.gremium !== gremium) return false;
      if (onderwerp !== "alle" && m.onderwerp !== onderwerp) return false;
      if (jaar !== "alle" && !m.datum.startsWith(jaar)) return false;
      if (party !== "alle" && !votesVoorMotie(data, m)[party]) return false;
      if (zoek) {
        const q = zoek.toLowerCase();
        if (!`${m.titel} ${m.indiener} ${m.notitie} ${m.bron} ${m.status}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    l = [...l].sort((a, b) => {
      if (sort === "datum-desc") return b.datum.localeCompare(a.datum);
      if (sort === "datum-asc") return a.datum.localeCompare(b.datum);
      if (sort === "titel") return a.titel.localeCompare(b.titel, "nl");
      return 0;
    });
    return l;
  }, [data, zoek, gremium, onderwerp, jaar, party, sort]);

  const stats = useMemo(() => matchStats(data), [data]);
  const heatRows = useMemo(() => data.partijen
    .map(p => ({ p, s: stats[p.id] }))
    .filter(r => party === "alle" || r.p.id === party)
    .sort((a, b) => (pct(b.s.RN) ?? -1) - (pct(a.s.RN) ?? -1)), [data, stats, party]);

  const heatCell = (p: number | null, key: string) => {
    if (p === null) return <td key={key} className="heat none">—</td>;
    const cls = p >= 75 ? "h-goed" : p >= 50 ? "h-mid" : "h-slecht";
    return <td key={key} className={`heat ${cls}`} title={`${p}% overeenkomst`}>{p}%</td>;
  };

  const reset = () => {
    setZoek(""); setGremium("alle"); setOnderwerp("alle"); setJaar("alle"); setParty("alle"); setSort("datum-desc"); setOpen({});
  };

  return (
    <>
      <div className="paneel filters">
        <div className="filter-rij">
          <input type="search" value={zoek} onChange={e => setZoek(e.target.value)} placeholder="Zoek op titel, indiener, bron…" aria-label="Zoeken" />
          <select value={gremium} onChange={e => setGremium(e.target.value)} aria-label="Gremium">
            <option value="alle">Raad én college</option>
            <option value="raad">Alleen gemeenteraad</option>
            <option value="college">Alleen college van B&amp;W</option>
          </select>
          <select value={onderwerp} onChange={e => setOnderwerp(e.target.value)} aria-label="Onderwerp">
            <option value="alle">Alle onderwerpen</option>
            {onderwerpen.map(o => <option key={o} value={o}>{ONDERWERP_LABEL[o] || o}</option>)}
          </select>
          <select value={jaar} onChange={e => setJaar(e.target.value)} aria-label="Periode">
            <option value="alle">Alle periodes</option>
            {jaren.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
          <select value={party} onChange={e => setParty(e.target.value)} aria-label="Partij">
            <option value="alle">Alle partijen</option>
            {data.partijen.map(p => <option key={p.id} value={p.id}>{p.naam}</option>)}
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sorteren">
            <option value="datum-desc">Nieuwste eerst</option>
            <option value="datum-asc">Oudste eerst</option>
            <option value="titel">Titel A–Z</option>
          </select>
          <button className="btn" onClick={reset}>Filters resetten</button>
        </div>
        <p className="hint">Klik op een kaart voor per-fractie stemmen en de overeenkomst met het eigen partijprogramma, Stichting Rotterdam Natuurlijk! en de NHV (artikel 8). Klik in de matrix of op een partijnaam om te filteren. Het college stemt niet in de raad; daar worden collegebesluiten getoond.</p>
        <p className="count">{list.length} van {data.moties.length} items</p>
      </div>

      <div className="motie-lijst">
        {list.length === 0 && <div className="leeg">Geen resultaten binnen de huidige filters.</div>}
        {list.map(m => (
          <MotionCard key={m.id} data={data} m={m} open={!!open[m.id]}
            onToggle={() => setOpen(o => ({ ...o, [m.id]: !o[m.id] }))}
            onPartyClick={id => setParty(cur => (cur === id ? "alle" : id))} />
        ))}
      </div>

      <div className="paneel">
        <h2>Overeenkomst per partij</h2>
        <p className="hint">Percentage stemgedrag dat overeenkomt met: het eigen partijprogramma (stance groen), het standpunt van Stichting Rotterdam Natuurlijk!, en artikel 8 van de EU-Natuurherstelverordening (NHV). Alleen moties met publiek gedocumenteerde fractiestemmen tellen mee.</p>
        <table className="heatmap">
          <thead>
            <tr>
              <th>Partij</th>
              <th title="Overeenkomst met eigen partijprogramma">Eigen partij</th>
              <th title="Overeenkomst met Stichting Rotterdam Natuurlijk!">Rotterdam Natuurlijk!</th>
              <th title="Overeenkomst met NHV artikel 8">NHV art. 8</th>
              <th>Aantal</th>
            </tr>
          </thead>
          <tbody>
            {heatRows.map(({ p, s }) => (
              <tr key={p.id} style={{ cursor: "pointer" }} title="Klik om moties van deze partij te filteren"
                onClick={() => setParty(cur => (cur === p.id ? "alle" : p.id))}>
                <td className="heat-party"><span className="dot" style={{ background: p.kleur }} />{p.naam} <em>({p.zetels})</em></td>
                {heatCell(pct(s.partij), p.id + "-p")}{heatCell(pct(s.RN), p.id + "-rn")}{heatCell(pct(s.NHV), p.id + "-nhv")}
                <td className="heat-n">{s.RN.n} stemmingen</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="paneel">
        <h2>Raadsleden &amp; college van B&amp;W</h2>
        <p className="hint">Bekende indieners en portefeuillehouders uit openbare bronnen. Laad de volledige 45-ledenlijst en per-persoonstemmen in via de data-import (formaat: data/voorbeeld-import.json bij de statische versie).</p>
        <table className="personen">
          <thead><tr><th>Naam</th><th>Rol</th><th>Partij</th><th>Stemmen</th><th>Bron</th></tr></thead>
          <tbody>
            {data.leden.map(l => {
              const p = partyById(data, l.party);
              return (
                <tr key={l.id}>
                  <td><strong>{l.naam}</strong></td>
                  <td>Raadslid</td>
                  <td><span className="dot" style={{ background: p ? p.kleur : "#888" }} />{p ? p.naam : l.party}</td>
                  <td>0 gedocumenteerde stemmen</td>
                  <td className="bron-klein">{l.bron}</td>
                </tr>
              );
            })}
            {data.college.map(c => {
              const p = partyById(data, c.party);
              return (
                <tr key={c.id}>
                  <td><strong>{c.naam}</strong></td>
                  <td>{c.functie}</td>
                  <td><span className="dot" style={{ background: p ? p.kleur : "#888" }} />{c.party}</td>
                  <td>collegebesluit (geen raadsstem)</td>
                  <td className="bron-klein">{c.bron} — portefeuilles: {c.portefeuilles.join(", ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Bomen({ data }: { data: Data }) {
  const b = data.bomen;
  const j25 = b.jaren.find(j => j.jaar === 2025);
  const j24 = b.jaren.find(j => j.jaar === 2024);
  const labels = b.jaren.map(j => String(j.jaar));
  return (
    <>
      <div className="bomenteller paneel">
        <div className="teller-blok">
          <Counter target={b.totaal.waarde} />
          <div className="teller-label">bomen in de stad Rotterdam</div>
          <div className="bron-klein">{b.totaal.bron}</div>
        </div>
        <div className="teller-sub">
          <div><span className="teller-klein groen">{fmt(j24 ? j24.aanplant : null)}</span><span className="teller-sublabel">aangeplant 2024 (OG)</span></div>
          <div><span className="teller-klein rood">{j25 && j25.kap ? "−" + fmt(j25.kap) : "—"}</span><span className="teller-sublabel">gekapt via vergunningen 2025 (RN!)</span></div>
          <div><span className="teller-klein blauw">{j25 && j25.netto !== null ? (j25.netto >= 0 ? "+" : "") + fmt(j25.netto) : "—"}</span><span className="teller-sublabel">netto saldo 2025 OG (gemeente)</span></div>
          <div><span className="teller-klein" title={b.inBeheer.bron}>{fmt(b.inBeheer.waarde)}</span><span className="teller-sublabel">bomen in beheer (OG, {b.inBeheer.peildatum})</span></div>
        </div>
      </div>

      <div className="paneel">
        <h2>Bomenbestand: geplant, gekapt en bomen in beheer (2021–2025)</h2>
        <h3>Geplant vs gekapt en netto mutatie per jaar (openbaar gebied)</h3>
        <LineChart labels={labels} zeroBase series={[
          { naam: "Geplant (aanplant OG)", kleur: "#3fbf6f", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.aanplant, missing: j.aanplant === null ? "nog niet gepubliceerd — Bomenbalans 2025 (tabel 1) volgt; expres geen schatting" : undefined })) },
          { naam: "Gekapt/geroiod", kleur: "#e5484d", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.kap ? -j.kap : null, missing: j.kap ? undefined : "niet apart gepubliceerd in bron" })) },
          { naam: "Netto mutatie", kleur: "#4da3ff", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.netto })) }
        ]} />
        <Legend items={[
          { label: "Geplant", color: "#3fbf6f" },
          { label: "Gekapt/geroiod (negatief)", color: "#e5484d" },
          { label: "Netto mutatie totaal", color: "#4da3ff" }
        ]} />
        <h3>Bomen in beheer — totaal openbaar gebied, stand einde jaar (peildatum 1 jan. volgende jaar)</h3>
        <LineChart labels={labels} series={[
          { naam: "Bomen in beheer (totaal OG)", kleur: "#f5c518", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.totaalBeheer })) }
        ]} />
        <Legend items={[{ label: "Totaal bomen in beheer (OG)", color: "#f5c518" }]} />
        <div className="bronnen-box">
          {b.jaren.map(j => (
            <div key={j.jaar} className="bron-rij">
              <strong>{j.jaar}</strong> — geplant: {j.aanplant ? fmt(j.aanplant) : "—"}, gekapt/geroiod: {j.kap ? fmt(j.kap) : "—"}
              {j.kapVergunningen ? ` (kapvergunningen: ${fmt(j.kapVergunningen)} beschikkingen)` : ""}
              {", bomen in beheer (einde jaar): " + (j.totaalBeheer ? fmt(j.totaalBeheer) : "—")}
              {", netto: " + (j.netto !== null ? (j.netto >= 0 ? "+" : "") + fmt(j.netto) : "—")}
              <br /><span className="bron-klein">{j.bron}</span>
            </div>
          ))}
        </div>
        {b.arcgis && (() => {
          const ag = b.arcgis;
          const maxJaar = Math.max(...Object.values(ag.perAanlegjaar));
          return (
            <>
              <h3>Live open data - ArcGIS bomenlaag (per boom via GisWeb)</h3>
              <div className="bronnen-box">
                <div className="bron-rij">
                  <strong>Live ArcGIS-bomenlaag</strong> ({ag.bron}): <strong>{fmt(ag.aanwezigRecords)}</strong> boomrecords AANWEZIG; per beheerder: {Object.entries(ag.perBeheerder).map(([k, v]) => `${k} ${fmt(v)}`).join(", ")}; {fmt(ag.nietAanwezigRecords)} records 'niet aanwezig' (historisch). Per boom raadpleegbaar via <a href="https://www.gis.rotterdam.nl" target="_blank" rel="noopener">GisWeb</a>; open data via de <a href={ag.mapserver} target="_blank" rel="noopener">MapServer-laag</a>.
                  <br /><span className="bron-klein">{ag.kanttekening}</span>
                  <br /><span className="bron-klein">{ag.kapvergunningen}</span>
                </div>
                <div className="arcgis-bars">
                  <div className="arcgis-bar-kop">Aanwezige bomen per AANLEGJAAR, live uit ArcGIS (2021-2026)</div>
                  {Object.entries(ag.perAanlegjaar).map(([j, n]) => (
                    <div key={j} className="arcgis-bar-rij">
                      <span className="arcgis-bar-jaar">{j}</span>
                      <span className="arcgis-bar-track"><span className="arcgis-bar-fill" style={{ width: Math.round((n / maxJaar) * 100) + "%" }} /></span>
                      <span className="arcgis-bar-waarde">{fmt(n)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}
      </div>

      <div className="paneel-grid">
        <div className="paneel">
          <h2>NHV artikel 8 — nulmeting &amp; doel</h2>
          <div className="gauge-box">
            <Gauge pct={1} label="2024 = nulmeting" sublabel="NHV art. 8: ≥ 100 t/m 2030, > 100 vanaf 2031" color="#4da3ff" />
          </div>
          <p>
            <strong>{b.nhv.artikel}</strong> — {b.nhv.doel}<br />
            <span className="bron-klein">
              Boomkroonbedekking Rotterdam (nulmeting 2024): {b.nhv.boomkroonbedekkingPct ? b.nhv.boomkroonbedekkingPct + "%" : "af te lezen in de Cobra gemeentemonitor NHV (zie Kaarten & bronnen)"}. {b.nhv.boomkroonbedekkingBron}.
            </span><br />
            <span className="bron-klein">Bron: {b.nhv.bron}</span>
          </p>
          <p className="hint">Copernicus (EU) meet grofmazig; de BomenMonitor (Cobra) herkent meer boomkronen. Vergelijk beide in de Cobra NHV-kaartviewer.</p>
        </div>
        <div className="paneel">
          <h2>Groen in Rotterdam</h2>
          <p>Collegetarget: <strong>{b.collegetarget.waarde} {b.collegetarget.eenheid}</strong> (Groene Waterstad 2050).</p>
          <p>Stichting Rotterdam Natuurlijk! signaleert dat de gemeente bij claims over "toename van groen" geen eenduidige netto-meting hanteert en dat de NHV sinds 18 augustus 2024 van kracht is.</p>
          <p className="bron-klein">Bronnen: RotterdamRaad Document 5b4b7f87 (Groene Waterstad 2050); rotterdamnatuurlijk.nl/project/rotterdam-kapt.</p>
        </div>
      </div>
    </>
  );
}

function Uitspraken({ data }: { data: Data }) {
  const [instantie, setInstantie] = useState("alle");
  const [impact, setImpact] = useState("alle");
  const [zoek, setZoek] = useState("");

  const list = useMemo(() => data.uitspraken
    .filter(u => {
      if (instantie === "rvs" && !u.instantie.toLowerCase().includes("raad van state")) return false;
      if (instantie === "rb" && !u.instantie.toLowerCase().includes("rechtbank")) return false;
      if (impact !== "alle" && !u.impact.includes(impact)) return false;
      if (zoek) {
        const q = zoek.toLowerCase();
        if (!`${u.titel} ${u.samenvatting} ${u.zaak} ${u.instantie}`.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.datum.localeCompare(a.datum)), [data, instantie, impact, zoek]);

  return (
    <>
      <div className="paneel filters">
        <div className="filter-rij">
          <select value={instantie} onChange={e => setInstantie(e.target.value)} aria-label="Instantie">
            <option value="alle">Alle instanties</option>
            <option value="rvs">Raad van State</option>
            <option value="rb">Rechtbank</option>
          </select>
          <select value={impact} onChange={e => setImpact(e.target.value)} aria-label="Impact">
            <option value="alle">Alle impact</option>
            <option value="ontwikkelaar">Voordeel projectontwikkelaar</option>
            <option value="extra_gebouwen">Extra gebouwen</option>
            <option value="groen_impact">Impact op groen</option>
          </select>
          <input type="search" value={zoek} onChange={e => setZoek(e.target.value)} placeholder="Zoek op zaak, titel, ECLI…" aria-label="Zoeken in uitspraken" />
        </div>
        <p className="count">{list.length} van {data.uitspraken.length} uitspraken</p>
      </div>
      <div className="uitspraken-lijst">
        {list.map(u => (
          <article key={u.id} className="uitspraak-card">
            <header>
              <span className="instantie">{u.instantie}</span>
              <span className="datum">{u.datum}</span>
            </header>
            <h3>{u.titel}</h3>
            <div className="zaak">{u.zaak} · {u.type}</div>
            <p>{u.samenvatting}</p>
            <div className="impact">{u.impact.map(i => <Chip key={i} text={IMPACT_LABEL[i] || i} cls={"impact-" + i} />)}</div>
            <div className="voordeel">{u.voordeel}</div>
            <footer>
              <a href={u.link} target="_blank" rel="noopener">Uitspraak/ECLI ↗</a>
              <span className="bron-klein">Bron: {u.bron}</span>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}

function Kaarten({ data, onImport }: { data: Data; onImport: (d: Partial<Data>) => void }) {
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rotterdam-groen-dashboard-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = (f: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        onImport(parsed);
        setStatus("Import geslaagd.");
      } catch {
        setStatus("Import mislukt: geen geldige JSON.");
      }
    };
    reader.readAsText(f);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const int = data.integraties;
  return (
    <>
      <div className="paneel">
        <h2>Geïntegreerde kaarten</h2>
        <p className="hint">De BomenSpotter (Cobra) en de Cobra NHV-kaartviewer zijn hieronder ingebed. Werkt een embed niet? Gebruik dan "Open op volledig scherm".</p>
        <div className="kaarten-grid">
          {[int.bomenspotter, int.cobraNhvViewer].map((it, i) => (
            <div key={i} className="kaart-card">
              <h3>{it.naam}</h3>
              <p>{it.beschrijving}</p>
              <div className="iframe-wrap">
                <iframe src={it.embedUrl || it.url} loading="lazy" title={it.naam} referrerPolicy="no-referrer" />
              </div>
              <a className="open-volledig" href={it.url} target="_blank" rel="noopener">Open op volledig scherm ↗</a>
              <span className="bron-klein">Bron: {it.bron}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="paneel">
        <h2>Externe bronnen &amp; open data</h2>
        <div className="links-grid">
          {[int.cobraNhvProduct, int.rotterdamBomen, int.iBabs, int.rn].map((it, i) => (
            <a key={i} className="link-card" href={it.url} target="_blank" rel="noopener">
              <strong>{it.naam}</strong>
              <span>{it.beschrijving}</span>
              <em>Bron: {it.bron}</em>
            </a>
          ))}
        </div>
      </div>

      <div className="paneel-grid">
        <div className="paneel">
          <h2>Data bijwerken</h2>
          <p className="hint">Exporteer de huidige dataset als JSON, of importeer aanvullende moties/uitspraken/jaren. Bij import worden dubbele id's overgeslagen.</p>
          <div className="btn-rij">
            <button className="btn" onClick={exportJson}>Exporteer data (JSON)</button>
            <button className="btn" onClick={() => fileRef.current && fileRef.current.click()}>Importeer data (JSON)</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files && e.target.files[0]; if (f) importFile(f); e.target.value = ""; }} />
          </div>
          <p className="status">{status}</p>
        </div>
        <div className="paneel">
          <h2>Deelbaar maken</h2>
          <p className="hint">Kopieer een directe link naar deze pagina.</p>
          <button className="btn" onClick={copyLink}>{copied ? "Gekopieerd ✓" : "Kopieer link naar deze pagina"}</button>
        </div>
      </div>

      <div className="paneel">
        <h2>Gebruikte bronnen</h2>
        <ul className="bronnen-lijst">
          {data.bronnen.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      </div>
    </>
  );
}

function Overzicht({ data }: { data: Data }) {
  const b = data.bomen;
  const j25 = b.jaren.find(j => j.jaar === 2025);
  const groenMoties = data.moties.filter(m => m.richting === "groen").length;
  const ontw = data.uitspraken.filter(u => u.impact.includes("ontwikkelaar") || u.impact.includes("extra_gebouwen")).length;
  const stats = useMemo(() => matchStats(data), [data]);
  const top = data.partijen
    .map(p => ({ p, rn: pct(stats[p.id].RN) }))
    .filter(r => r.rn !== null)
    .sort((a, b) => (b.rn as number) - (a.rn as number))
    .slice(0, 5);
  const labels = b.jaren.map(j => String(j.jaar));
  return (
    <>
      <div className="kpi-grid">
        <div className="kpi"><div className="kpi-waarde">{fmt(b.totaal.waarde)}</div><div className="kpi-label">bomen in Rotterdam</div></div>
        <div className="kpi groen"><div className="kpi-waarde">{j25 && j25.netto !== null ? (j25.netto >= 0 ? "+" : "") + fmt(j25.netto) : "—"}</div><div className="kpi-label">netto saldo {j25 ? j25.jaar : ""} (gemeente)</div></div>
        <div className="kpi rood"><div className="kpi-waarde">{j25 && j25.kap ? "−" + fmt(j25.kap) : "—"}</div><div className="kpi-label">gekapt via vergunningen {j25 && j25.kap ? j25.jaar : ""} (RN!)</div></div>
        <div className="kpi"><div className="kpi-waarde">{data.moties.length} ({groenMoties} groen)</div><div className="kpi-label">moties/besluiten in dataset</div></div>
        <div className="kpi oranje"><div className="kpi-waarde">{ontw} van {data.uitspraken.length}</div><div className="kpi-label">uitspraken in voordeel bouwen/ontwikkelaar</div></div>
      </div>
      <div className="paneel-grid">
        <div className="paneel">
          <h2>Bomen &amp; groen in de tijd</h2>
          <LineChart labels={labels} width={520} height={200} series={[
            { naam: "Aangeplant", kleur: "#3fbf6f", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.aanplant, missing: j.aanplant === null ? "nog niet gepubliceerd" : undefined })) },
            { naam: "Netto", kleur: "#4da3ff", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.netto })) }
          ]} />
        </div>
        <div className="paneel">
          <h2>Top 5 partijen — overeenkomst met Rotterdam Natuurlijk!</h2>
          <div className="ov-lijst">
            {top.map(r => (
              <div key={r.p.id} className="ov-rij">
                <span><span className="dot" style={{ background: r.p.kleur }} />{r.p.naam}</span>
                <span className="pct">{r.rn}% RN!</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default function RotterdamGroenDashboard({ hoogte = 720 }: { hoogte?: number }) {
  const [data, setData] = useState<Data>(DATA);
  const [tab, setTab] = useState("overzicht");

  const handleImport = (parsed: Partial<Data>) => {
    setData(prev => {
      const next = { ...prev } as Data;
      if (Array.isArray(parsed.moties)) {
        const ids = new Set(prev.moties.map(m => m.id));
        next.moties = [...prev.moties, ...parsed.moties.filter(m => !ids.has(m.id))];
      }
      if (Array.isArray(parsed.uitspraken)) {
        const ids = new Set(prev.uitspraken.map(u => u.id));
        next.uitspraken = [...prev.uitspraken, ...parsed.uitspraken.filter(u => !ids.has(u.id))];
      }
      if (parsed.bomen && Array.isArray(parsed.bomen.jaren)) {
        const map = new Map(prev.bomen.jaren.map(j => [j.jaar, j] as const));
        parsed.bomen.jaren.forEach(j => map.set(j.jaar, Object.assign({}, map.get(j.jaar), j)));
        next.bomen = { ...prev.bomen, jaren: Array.from(map.values()).sort((a, b) => a.jaar - b.jaar) };
      }
      return next;
    });
  };

  const tabs = [
    ["overzicht", "Overzicht"],
    ["stemgedrag", "Stemgedrag"],
    ["bomen", "Bomenteller & groen"],
    ["uitspraken", "Uitspraken RvS & rechtbank"],
    ["kaarten", "Kaarten, BomenSpotter & data"]
  ] as const;

  return (
    <div className="rgd-root" style={{ height: hoogte, overflowY: "auto" }}>
      <style>{CSS}</style>
      <header className="site-header">
        <div className="wrap">
          <h1>{data.meta.titel}</h1>
          <p className="ondertitel">{data.meta.ondertitel}</p>
          <p className="disclaimer">{data.meta.disclaimer}</p>
        </div>
        <nav className="nav wrap" aria-label="Hoofdnavigatie">
          {tabs.map(([id, label]) => (
            <button key={id} data-tab={id} className={tab === id ? "actief" : ""} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
      </header>
      <main className="wrap">
        {tab === "overzicht" && <Overzicht data={data} />}
        {tab === "stemgedrag" && <Stemgedrag data={data} />}
        {tab === "bomen" && <Bomen data={data} />}
        {tab === "uitspraken" && <Uitspraken data={data} />}
        {tab === "kaarten" && <Kaarten data={data} onImport={handleImport} />}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <span>Data bijgewerkt: {data.meta.laatstBijgewerkt}</span>
          <span>Component: RotterdamGroenDashboard — hoogte aanpasbaar via prop hoogte</span>
        </div>
      </footer>
    </div>
  );
}
