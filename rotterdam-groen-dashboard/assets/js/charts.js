

const Charts = (() => {
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function fmt(n) {
    if (n === null || n === undefined) return "—";
    return n.toLocaleString("nl-NL");
  }

  
  function stackedBar(container, segments, opts = {}) {
    const total = segments.reduce((s, x) => s + (x.value || 0), 0) || 1;
    const W = opts.width || 520, H = opts.height || 26, r = 4;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img" }, container);
    let x = 0;
    segments.forEach(seg => {
      if (!seg.value) return;
      const w = (seg.value / total) * W;
      el("rect", { x: x, y: 0, width: Math.max(w, 0.5), height: H, rx: r, fill: seg.color, class: "seg" }, svg)
        .appendChild(Object.assign(document.createElementNS(NS, "title"), { textContent: `${seg.label}: ${seg.value}` }));
      x += w;
    });
    return svg;
  }

  
  function legend(container, items) {
    const div = document.createElement("div");
    div.className = "chart-legend";
    items.forEach(it => {
      const s = document.createElement("span");
      s.className = "legend-item";
      s.innerHTML = `<span class="dot" style="background:${it.color}"></span>${it.label}${it.value !== undefined ? ` (${fmt(it.value)})` : ""}`;
      div.appendChild(s);
    });
    container.appendChild(div);
  }

  
  function lineChart(container, xLabels, series, opts = {}) {
    const W = opts.width || 640, H = opts.height || 280;
    const padL = 56, padR = 16, padT = 18, padB = 34;
    const iw = W - padL - padR, ih = H - padT - padB;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg" }, container);

    const allY = [];
    series.forEach(s => s.punten.forEach(p => { if (p.y !== null && p.y !== undefined) allY.push(p.y); }));
    let yMax = Math.max(1, ...allY), yMin = Math.min(0, ...allY);
    if (opts.zeroBase) yMin = Math.min(0, yMin);
    const span = (yMax - yMin) || 1;
    yMax += span * 0.08; yMin -= span * 0.08;

    const xAt = i => padL + (i + 0.5) * (iw / xLabels.length);
    const yAt = y => padT + ih - ((y - yMin) / (yMax - yMin)) * ih;

    
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const y = yMin + (span * 0.96) * (t / ticks) + span * 0.04;
      const yy = yAt(y);
      el("line", { x1: padL, x2: W - padR, y1: yy, y2: yy, stroke: "#2c3a33", "stroke-width": 1 }, svg);
      const txt = el("text", { x: padL - 8, y: yy + 4, "text-anchor": "end", class: "axis-text" }, svg);
      txt.textContent = fmt(Math.round(y));
    }
    xLabels.forEach((l, i) => {
      const txt = el("text", { x: xAt(i), y: H - padB + 20, "text-anchor": "middle", class: "axis-text" }, svg);
      txt.textContent = l;
    });

    
    if (yMin < 0 && yMax > 0) {
      el("line", { x1: padL, x2: W - padR, y1: yAt(0), y2: yAt(0), stroke: "#5a6b60", "stroke-dasharray": "4 3", "stroke-width": 1 }, svg);
    }

    const barW = Math.min(26, (iw / xLabels.length) * 0.28);
    series.forEach((s, si) => {
      if (s.type === "bar") {
        const off = (si - (series.filter(x => x.type === "bar").length - 1) / 2) * (barW + 4);
        s.punten.forEach((p, i) => {
          const cx = xAt(i) + off;
          if (p.y === null || p.y === undefined) {
            el("line", { x1: cx - barW / 2, x2: cx + barW / 2, y1: yAt(0), y2: yAt(0), stroke: "#94a3b8", "stroke-width": 2, "stroke-dasharray": "3 2" }, svg);
            const mt = el("text", { x: cx, y: yAt(0) - 6, "text-anchor": "middle", class: "bar-label missing-label" }, svg);
            mt.textContent = "n.n.b.";
            mt.appendChild(Object.assign(document.createElementNS(NS, "title"), { textContent: `${s.naam} ${xLabels[i]}: ${p.missing || "nog geen cijfer beschikbaar"}` }));
            return;
          }
          const h = Math.abs(yAt(p.y) - yAt(0));
          const y = p.y >= 0 ? yAt(p.y) : yAt(0);
          el("rect", { x: cx - barW / 2, y: y, width: barW, height: Math.max(h, 1), rx: 3, fill: s.kleur, class: "seg" }, svg)
            .appendChild(Object.assign(document.createElementNS(NS, "title"), { textContent: `${s.naam} ${xLabels[i]}: ${fmt(p.y)}` }));
          const lbl = el("text", { x: cx, y: p.y >= 0 ? y - 5 : y + Math.max(h, 1) + 12, "text-anchor": "middle", class: "bar-label" }, svg);
          lbl.textContent = fmt(Math.abs(p.y));
        });
      } else {
        const pts = s.punten.map((p, i) => p.y === null || p.y === undefined ? null : `${xAt(i)},${yAt(p.y)}`).filter(Boolean);
        if (pts.length > 1) {
          el("polyline", { points: pts.join(" "), fill: "none", stroke: s.kleur, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
        }
        s.punten.forEach((p, i) => {
          if (p.y === null || p.y === undefined) return;
          el("circle", { cx: xAt(i), cy: yAt(p.y), r: 4, fill: s.kleur, class: "seg" }, svg)
            .appendChild(Object.assign(document.createElementNS(NS, "title"), { textContent: `${s.naam} ${xLabels[i]}: ${fmt(p.y)}` }));
        });
      }
    });
    return svg;
  }

  
  function gauge(container, pct, label, sublabel, color) {
    const W = 200, H = 120, r = 80, cx = W / 2, cy = H - 16, sw = 18;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart-svg gauge" }, container);
    const arc = (a0, a1, col) => {
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      el("path", { d: `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`, fill: "none", stroke: col, "stroke-width": sw, "stroke-linecap": "round" }, svg);
    };
    const a0 = Math.PI, a1 = 2 * Math.PI;
    arc(a0, a1, "#24332b");
    const p = Math.max(0, Math.min(1, pct));
    arc(a0, a0 + p * Math.PI, color || "#3fbf6f");
    const t1 = el("text", { x: cx, y: cy - 26, "text-anchor": "middle", class: "gauge-value" }, svg);
    t1.textContent = label;
    const t2 = el("text", { x: cx, y: cy - 8, "text-anchor": "middle", class: "gauge-sub" }, svg);
    t2.textContent = sublabel || "";
    return svg;
  }

  
  function hbar(container, pct, color, label) {
    const wrap = document.createElement("div");
    wrap.className = "hbar";
    const track = document.createElement("div");
    track.className = "hbar-track";
    const fill = document.createElement("div");
    fill.className = "hbar-fill";
    fill.style.width = "0%";
    fill.style.background = color || "#3fbf6f";
    fill.dataset.target = Math.max(0, Math.min(100, pct)) + "%";
    if (label) fill.title = label;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "hbar-val";
    val.textContent = Math.round(pct) + "%";
    wrap.appendChild(track); wrap.appendChild(val);
    container.appendChild(wrap);
    requestAnimationFrame(() => { fill.style.width = fill.dataset.target; });
    return wrap;
  }

  return { stackedBar, legend, lineChart, gauge, hbar, fmt };
})();

if (typeof module !== "undefined" && module.exports) { module.exports = Charts; }
