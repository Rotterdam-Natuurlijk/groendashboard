
(() => {
  const D = DASHBOARD_DATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = Charts.fmt;

  const params = new URLSearchParams(location.search);
  const EMBED = params.get("embed") === "1";
  if (EMBED) document.body.classList.add("embed");

  const state = {
    tab: "overzicht",
    stem: { zoek: "", gremium: "alle", onderwerp: "alle", jaar: "alle", party: "alle", sort: "datum-desc", open: {} },
    uit: { instantie: "alle", impact: "alle", zoek: "" }
  };

  const RICHTING_LABEL = { groen: "groen/bomen behouden", bouw: "bouwen/verdichten" };
  const IMPACT_LABEL = { ontwikkelaar: "voordeel projectontwikkelaar", extra_gebouwen: "extra gebouwen", groen_impact: "impact op groen" };

  function partyById(id) { return D.partijen.find(p => p.id === id || p.naam.toLowerCase() === String(id).toLowerCase()); }

  function votesVoorMotie(m) {
    if (m.votes === "unaniem") {
      const v = {};
      D.partijen.forEach(p => { v[p.id] = "voor"; });
      return v;
    }
    return m.votes || {};
  }

  function expectedVote(richting, ref) {
    if (ref === "RN" || ref === "NHV") return richting === "groen" ? "voor" : "tegen";
    if (ref === "partij") return null;
    return null;
  }

  function partyExpectedVote(partij, richting) {
    const g = partij.stance && partij.stance.groen;
    if (!g) return null;
    if (g >= 4) return richting === "groen" ? "voor" : "tegen";
    if (g <= 2) return richting === "groen" ? "tegen" : "voor";
    return "neutraal";
  }

  function matchStats() {
    const refs = ["partij", "RN", "NHV"];
    const perParty = {};
    D.partijen.forEach(p => { perParty[p.id] = { partij: { m: 0, n: 0 }, RN: { m: 0, n: 0 }, NHV: { m: 0, n: 0 } }; });
    D.moties.forEach(m => {
      if (m.gremium !== "raad") return;
      const votes = votesVoorMotie(m);
      D.partijen.forEach(p => {
        const v = votes[p.id];
        if (!v) return;
        const expP = partyExpectedVote(p, m.richting);
        if (expP && expP !== "neutraal") {
          perParty[p.id].partij.n++;
          if (v === expP) perParty[p.id].partij.m++;
        }
        ["RN", "NHV"].forEach(ref => {
          const exp = expectedVote(m.richting, ref);
          perParty[p.id][ref].n++;
          if (v === exp) perParty[p.id][ref].m++;
        });
      });
    });
    return perParty;
  }

  function pct(x) { return x.n === 0 ? null : Math.round((100 * x.m) / x.n); }

  function chip(text, cls) { return `<span class="chip ${cls || ""}">${esc(text)}</span>`; }

  function voteChip(v) {
    if (v === "voor") return chip("VOOR", "voor");
    if (v === "tegen") return chip("TEGEN", "tegen");
    if (v === "onthouden") return chip("ONTHOUDEN", "onth");
    return chip("onbekend", "onbekend");
  }

  function alignmentChips(m, partij) {
    const votes = votesVoorMotie(m);
    const v = votes[partij.id];
    if (!v) return chip("geen stem bekend", "onbekend");
    const out = [];
    const expP = partyExpectedVote(partij, m.richting);
    if (expP && expP !== "neutraal") out.push(`eigen partijprogramma: ${v === expP ? "✓" : "✗"}`);
    ["RN", "NHV"].forEach(ref => {
      const exp = expectedVote(m.richting, ref);
      out.push(`${ref === "RN" ? "Rotterdam Natuurlijk!" : "NHV art. 8"}: ${v === exp ? "✓" : "✗"}`);
    });
    return out.map(t => chip(t, t.endsWith("✓") ? "match" : "mismatch")).join(" ");
  }

  function statusBadge(m) {
    const s = (m.status || "").toLowerCase();
    let cls = "badge";
    if (s.includes("aangenomen") || s.includes("vastgesteld")) cls += " goed";
    if (s.includes("verworpen")) cls += " slecht";
    if (s.includes("iBabs") || s.includes("collegebesluit") || s.includes("mededeling") || s.includes("vergunning")) cls += " info";
    return `<span class="${cls}">${esc(m.status)}</span>`;
  }

  function motionCard(m) {
    const votes = votesVoorMotie(m);
    const counts = { voor: 0, tegen: 0, onthouden: 0 };
    Object.values(votes).forEach(v => { if (counts[v] !== undefined) counts[v]++; });
    const hasVotes = Object.keys(votes).length > 0;
    const open = state.stem.open[m.id];
    const card = document.createElement("article");
    card.className = "motion-card" + (open ? " open" : "");
    const segs = hasVotes
      ? [
          { label: "Voor", value: counts.voor, color: "#3fbf6f" },
          { label: "Tegen", value: counts.tegen, color: "#e5484d" },
          { label: "Onthouden", value: counts.onthouden, color: "#9aa5a0" }
        ]
      : [];
    card.innerHTML = `
      <header class="motion-head" data-id="${m.id}" tabindex="0" role="button" aria-expanded="${!!open}">
        <div class="motion-title">
          <strong>${esc(m.titel)}</strong>
          <span class="motion-meta">${m.datum} · ${m.gremium === "raad" ? "Gemeenteraad" : "College van B&W"} · ${esc(ONDERWERP_LABEL[m.onderwerp] || m.onderwerp)} · indiener: ${esc(m.indiener)}</span>
        </div>
        <div class="motion-side">
          ${statusBadge(m)}
          <span class="richting" title="Richting van het voorstel">${m.richting === "groen" ? "🌳 groen" : "🏗️ bouw"}</span>
          <span class="chev">${open ? "▾" : "▸"}</span>
        </div>
      </header>
      <div class="motion-bar">
        ${hasVotes ? "" : `<div class="no-votes">Per-fractie/per-persoonstemmen niet publiek in dataset — importeer via iBabs (zie Kaarten & data)</div>`}
      </div>
      <div class="motion-detail">
        <p class="notitie">${esc(m.notitie || "")}</p>
        <div class="vote-grid"></div>
        <div class="motion-foot">
          <span class="bron">Bron: ${esc(m.bron)}</span>
          ${m.link ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">Bron openen ↗</a>` : ""}
        </div>
      </div>`;
    if (hasVotes) {
      const barBox = $(".motion-bar", card);
      Charts.stackedBar(barBox, segs);
      Charts.legend(barBox, segs.map(s => ({ label: s.label, value: s.value, color: s.color })));
    }
    const grid = $(".vote-grid", card);
    D.partijen.forEach(p => {
      const v = votes[p.id];
      if (!v && !hasVotes) return;
      const row = document.createElement("div");
      row.className = "vote-row" + (v ? "" : " dim");
      row.innerHTML = `<span class="dot" style="background:${p.kleur}"></span>
        <span class="pnaam">${esc(p.naam)} <em>(${p.zetels} zetels)</em></span>
        ${v ? voteChip(v) : chip("onbekend", "onbekend")}
        <span class="align">${v ? alignmentChips(m, p) : ""}</span>`;
      grid.appendChild(row);
    });
    $(".motion-head", card).addEventListener("click", () => {
      state.stem.open[m.id] = !open;
      renderStemgedrag();
    });
    $(".motion-head", card).addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.stem.open[m.id] = !open; renderStemgedrag(); }
    });
    return card;
  }

  const ONDERWERP_LABEL = { bomen: "Bomen", bomenkap: "Bomenkap", groen: "Groen", natuur: "Natuur", bouwen: "Bouwen/wonen" };

  function filteredMoties() {
    const f = state.stem;
    let list = D.moties.filter(m => {
      if (f.gremium !== "alle" && m.gremium !== f.gremium) return false;
      if (f.onderwerp !== "alle" && m.onderwerp !== f.onderwerp) return false;
      if (f.jaar !== "alle" && !m.datum.startsWith(f.jaar)) return false;
      if (f.party && f.party !== "alle") {
        const v = votesVoorMotie(m)[f.party];
        if (!v) return false;
      }
      if (f.zoek) {
        const q = f.zoek.toLowerCase();
        const hay = `${m.titel} ${m.indiener} ${m.notitie} ${m.bron} ${m.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const s = f.sort;
    list.sort((a, b) => {
      if (s === "datum-desc") return b.datum.localeCompare(a.datum);
      if (s === "datum-asc") return a.datum.localeCompare(b.datum);
      if (s === "titel") return a.titel.localeCompare(b.titel, "nl");
      return 0;
    });
    return list;
  }

  function renderStemgedrag() {
    const list = filteredMoties();
    const box = $("#motie-lijst");
    box.innerHTML = "";
    $("#motie-count").textContent = `${list.length} van ${D.moties.length} items`;
    if (!list.length) {
      box.innerHTML = `<div class="leeg">Geen resultaten binnen de huidige filters.</div>`;
    }
    list.forEach(m => box.appendChild(motionCard(m)));
    renderHeatmap();
    renderPersonen();
  }

  function heatCell(p) {
    if (p === null) return `<td class="heat none">—</td>`;
    const cls = p >= 75 ? "h-goed" : p >= 50 ? "h-mid" : "h-slecht";
    return `<td class="heat ${cls}" title="${p}% overeenkomst">${p}%</td>`;
  }

  function renderHeatmap() {
    const stats = matchStats();
    const tbody = $("#heatmap tbody");
    tbody.innerHTML = "";
    const f = state.stem;
    const rows = D.partijen
      .map(p => ({ p, s: stats[p.id] }))
      .filter(r => f.party === "alle" || r.p.id === f.party)
      .sort((a, b) => (pct(b.s.RN) ?? -1) - (pct(a.s.RN) ?? -1));
    rows.forEach(({ p, s }) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="heat-party"><span class="dot" style="background:${p.kleur}"></span>${esc(p.naam)} <em>(${p.zetels})</em></td>
        ${heatCell(pct(s.partij))}${heatCell(pct(s.RN))}${heatCell(pct(s.NHV))}
        <td class="heat-n">${s.RN.n} stemmingen</td>`;
      tr.style.cursor = "pointer";
      tr.title = "Klik om moties van deze partij te filteren";
      tr.addEventListener("click", () => {
        state.stem.party = state.stem.party === p.id ? "alle" : p.id;
        $("#f-partij").value = state.stem.party;
        renderStemgedrag();
      });
      tbody.appendChild(tr);
    });
  }

  function renderPersonen() {
    const box = $("#personen-lijst");
    const rows = [];
    D.leden.forEach(l => {
      const p = partyById(l.party);
      rows.push({ naam: l.naam, rol: "Raadslid", partij: p ? p.naam : l.party, kleur: p ? p.kleur : "#888", bron: l.bron, n: 0 });
    });
    D.college.forEach(c => {
      rows.push({ naam: c.naam, rol: c.functie, partij: c.party, kleur: (partyById(c.party) || { kleur: "#888" }).kleur, bron: c.bron + " — portefeuilles: " + c.portefeuilles.join(", "), n: null });
    });
    box.innerHTML = rows.map(r => `
      <tr>
        <td><strong>${esc(r.naam)}</strong></td>
        <td>${esc(r.rol)}</td>
        <td><span class="dot" style="background:${r.kleur}"></span>${esc(r.partij)}</td>
        <td>${r.n === null ? "collegebesluit (geen raadsstem)" : r.n + " gedocumenteerde stemmen"}</td>
        <td class="bron-klein">${esc(r.bron)}</td>
      </tr>`).join("");
  }

  function renderBomen() {
    const b = D.bomen;
    $("#kpi-bomen-totaal").dataset.target = b.totaal.waarde;
    $("#kpi-bomen-totaal-bron").textContent = b.totaal.bron;
    const j25 = b.jaren.find(j => j.jaar === 2025);
    $("#kpi-kap-2025").textContent = j25 && j25.kap ? "−" + fmt(j25.kap) : "—";
    $("#kpi-netto-2025").textContent = j25 && j25.netto !== null ? (j25.netto >= 0 ? "+" : "") + fmt(j25.netto) : "—";
    $("#kpi-anplant-2024").textContent = fmt(b.jaren.find(j => j.jaar === 2024).aanplant);
    $("#kpi-inbeheer").textContent = fmt(b.inBeheer.waarde);
    $("#kpi-inbeheer").title = b.inBeheer.bron;

    const chartBox = $("#bomen-chart");
    chartBox.innerHTML = "";
    const labels = b.jaren.map(j => String(j.jaar));
    Charts.lineChart(chartBox, labels, [
      { naam: "Geplant (aanplant OG)", kleur: "#3fbf6f", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.aanplant, missing: j.aanplant === null ? "nog niet gepubliceerd — Bomenbalans 2025 (tabel 1) volgt; expres geen schatting" : undefined })) },
      { naam: "Gekapt/geroiod", kleur: "#e5484d", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.kap ? -j.kap : null, missing: j.kap ? undefined : "niet apart gepubliceerd in bron" })) },
      { naam: "Netto mutatie", kleur: "#4da3ff", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.netto })) }
    ], { zeroBase: true });
    Charts.legend(chartBox, [
      { label: "Geplant", color: "#3fbf6f" },
      { label: "Gekapt/geroiod (negatief)", color: "#e5484d" },
      { label: "Netto mutatie totaal", color: "#4da3ff" }
    ]);

    const beheerBox = $("#bomen-chart-beheer");
    beheerBox.innerHTML = "";
    Charts.lineChart(beheerBox, labels, [
      { naam: "Bomen in beheer (totaal OG)", kleur: "#f5c518", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.totaalBeheer })) }
    ], {});
    Charts.legend(beheerBox, [{ label: "Totaal bomen in beheer (OG)", color: "#f5c518" }]);

    const bronBox = $("#bomen-bronnen");
    bronBox.innerHTML = b.jaren.map(j => `<div class="bron-rij"><strong>${j.jaar}</strong> — geplant: ${j.aanplant ? fmt(j.aanplant) : "—"}, gekapt/geroiod: ${j.kap ? fmt(j.kap) : "—"}${j.kapVergunningen ? ` (kapvergunningen: ${fmt(j.kapVergunningen)} beschikkingen)` : ""}, bomen in beheer (einde jaar): ${j.totaalBeheer ? fmt(j.totaalBeheer) : "—"}, netto: ${j.netto !== null ? (j.netto >= 0 ? "+" : "") + fmt(j.netto) : "—"}<br><span class="bron-klein">${esc(j.bron)}</span></div>`).join("");

    const ag = b.arcgis;
    if (ag) {
      const agBox = $("#bomen-arcgis");
      const maxJaar = Math.max(...Object.values(ag.perAanlegjaar));
      const bars = Object.entries(ag.perAanlegjaar).map(([j, n]) => {
        const pct = Math.round((n / maxJaar) * 100);
        return `<div class="arcgis-bar-rij"><span class="arcgis-bar-jaar">${j}</span><span class="arcgis-bar-track"><span class="arcgis-bar-fill" style="width:${pct}%"></span></span><span class="arcgis-bar-waarde">${fmt(n)}</span></div>`;
      }).join("");
      agBox.innerHTML = `<div class="bron-rij"><strong>Live ArcGIS-bomenlaag</strong> (${esc(ag.bron)}): <strong>${fmt(ag.aanwezigRecords)}</strong> boomrecords AANWEZIG; per beheerder: ${Object.entries(ag.perBeheerder).map(([k, v]) => `${esc(k)} ${fmt(v)}`).join(", ")}; ${fmt(ag.nietAanwezigRecords)} records 'niet aanwezig' (historisch). Per boom raadpleegbaar via <a href="https://www.gis.rotterdam.nl" target="_blank" rel="noopener">GisWeb</a>; open data via de <a href="${esc(ag.mapserver)}" target="_blank" rel="noopener">MapServer-laag</a>.<br><span class="bron-klein">${esc(ag.kanttekening)}</span><br><span class="bron-klein">${esc(ag.kapvergunningen)}</span></div>
      <div class="arcgis-bars"><div class="arcgis-bar-kop">Aanwezige bomen per AANLEGJAAR, live uit ArcGIS (2021-2026)</div>${bars}</div>`;
    }

    const g = $("#nhv-gauge");
    g.innerHTML = "";
    Charts.gauge(g, 1, "2024 = nulmeting", "NHV art. 8: ≥ 100 t/m 2030, > 100 vanaf 2031", "#4da3ff");
    $("#nhv-tekst").innerHTML = `<strong>${esc(b.nhv.artikel)}</strong> — ${esc(b.nhv.doel)}<br>
      <span class="bron-klein">Boomkroonbedekking Rotterdam (nulmeting 2024): ${b.nhv.boomkroonbedekkingPct ? b.nhv.boomkroonbedekkingPct + "%" : "af te lezen in de Cobra gemeentemonitor NHV (zie Kaarten & bronnen)"}. ${esc(b.nhv.boomkroonbedekkingBron)}.</span><br>
      <span class="bron-klein">Bron: ${esc(b.nhv.bron)}</span>`;
  }

  function renderUitspraken() {
    const f = state.uit;
    const list = D.uitspraken.filter(u => {
      if (f.instantie === "rvs" && !u.instantie.toLowerCase().includes("raad van state")) return false;
      if (f.instantie === "rb" && !u.instantie.toLowerCase().includes("rechtbank")) return false;
      if (f.impact !== "alle" && !u.impact.includes(f.impact)) return false;
      if (f.zoek) {
        const q = f.zoek.toLowerCase();
        if (!`${u.titel} ${u.samenvatting} ${u.zaak} ${u.instantie}`.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.datum.localeCompare(a.datum));
    const box = $("#uitspraken-lijst");
    box.innerHTML = "";
    $("#uitspraken-count").textContent = `${list.length} van ${D.uitspraken.length} uitspraken`;
    list.forEach(u => {
      const card = document.createElement("article");
      card.className = "uitspraak-card";
      card.innerHTML = `
        <header>
          <span class="instantie">${esc(u.instantie)}</span>
          <span class="datum">${u.datum}</span>
        </header>
        <h3>${esc(u.titel)}</h3>
        <div class="zaak">${esc(u.zaak)} · ${esc(u.type)}</div>
        <p>${esc(u.samenvatting)}</p>
        <div class="impact">${u.impact.map(i => chip(IMPACT_LABEL[i], "impact-" + i)).join("")}</div>
        <div class="voordeel">${esc(u.voordeel)}</div>
        <footer>
          <a href="${esc(u.link)}" target="_blank" rel="noopener">Uitspraak/ECLI ↗</a>
          <span class="bron-klein">Bron: ${esc(u.bron)}</span>
        </footer>`;
      box.appendChild(card);
    });
  }

  function renderKaarten() {
    const box = $("#integratie-kaarten");
    box.innerHTML = "";
    const items = [D.integraties.bomenspotter, D.integraties.cobraNhvViewer];
    items.forEach(it => {
      const card = document.createElement("div");
      card.className = "kaart-card";
      card.innerHTML = `
        <h3>${esc(it.naam)}</h3>
        <p>${esc(it.beschrijving)}</p>
        <div class="iframe-wrap">
          <iframe src="${esc(it.embedUrl || it.url)}" loading="lazy" title="${esc(it.naam)}" referrerpolicy="no-referrer"></iframe>
        </div>
        <a class="open-volledig" href="${esc(it.url)}" target="_blank" rel="noopener">Open op volledig scherm ↗</a>
        <span class="bron-klein">Bron: ${esc(it.bron)}</span>`;
      box.appendChild(card);
    });
    const links = $("#integratie-links");
    links.innerHTML = "";
    [D.integraties.cobraNhvProduct, D.integraties.rotterdamBomen, D.integraties.iBabs, D.integraties.rn].forEach(it => {
      const a = document.createElement("a");
      a.className = "link-card";
      a.href = it.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = `<strong>${esc(it.naam)}</strong><span>${esc(it.beschrijving)}</span><em>Bron: ${esc(it.bron)}</em>`;
      links.appendChild(a);
    });
    const br = $("#bronnen-lijst");
    br.innerHTML = D.bronnen.map(b => `<li>${esc(b)}</li>`).join("");
  }

  function renderOverzicht() {
    const b = D.bomen;
    const j25 = b.jaren.find(j => j.jaar === 2025);
    $("#ov-bomen").textContent = fmt(b.totaal.waarde);
    $("#ov-netto").textContent = j25 && j25.netto !== null ? (j25.netto >= 0 ? "+" : "") + fmt(j25.netto) : "—";
    $("#ov-netto-jaar").textContent = j25 ? `netto saldo ${j25.jaar} (gemeente)` : "";
    $("#ov-kap").textContent = j25 && j25.kap ? "−" + fmt(j25.kap) : "—";
    $("#ov-kap-jaar").textContent = j25 && j25.kap ? `gekapt via vergunningen ${j25.jaar} (RN!)` : "";
    const groenMoties = D.moties.filter(m => m.richting === "groen").length;
    $("#ov-moties").textContent = `${D.moties.length} (${groenMoties} groen-gericht)`;
    const ontw = D.uitspraken.filter(u => u.impact.includes("ontwikkelaar") || u.impact.includes("extra_gebouwen")).length;
    $("#ov-uitspraken").textContent = `${ontw} van ${D.uitspraken.length}`;
    const mini = $("#ov-mini-chart");
    mini.innerHTML = "";
    const labels = b.jaren.map(j => String(j.jaar));
    Charts.lineChart(mini, labels, [
      { naam: "Aangeplant", kleur: "#3fbf6f", type: "bar", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.aanplant, missing: j.aanplant === null ? "nog niet gepubliceerd" : undefined })) },
      { naam: "Netto", kleur: "#4da3ff", type: "line", punten: b.jaren.map(j => ({ x: String(j.jaar), y: j.netto })) }
    ], { width: 520, height: 200 });
    const top = $("#ov-top-partijen");
    const stats = matchStats();
    top.innerHTML = D.partijen
      .map(p => ({ p, rn: pct(stats[p.id].RN) }))
      .filter(r => r.rn !== null)
      .sort((a, b) => b.rn - a.rn)
      .slice(0, 5)
      .map(r => `<div class="ov-rij"><span><span class="dot" style="background:${r.p.kleur}"></span>${esc(r.p.naam)}</span><span class="pct">${r.rn}% RN!</span></div>`)
      .join("");
  }

  function animateCounters() {
    const els = $$("[data-target]");
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        io.unobserve(el);
        const target = parseInt(el.dataset.target, 10);
        const dur = 1400, t0 = performance.now();
        const step = t => {
          const k = Math.min(1, (t - t0) / dur);
          const ease = 1 - Math.pow(1 - k, 3);
          el.textContent = fmt(Math.round(target * ease));
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(el => io.observe(el));
  }

  function bindTabs() {
    $$(".nav button").forEach(btn => {
      btn.addEventListener("click", () => {
        location.hash = "#" + btn.dataset.tab;
      });
    });
    const onHash = () => {
      const tab = (location.hash || "#overzicht").slice(1);
      state.tab = ["overzicht", "stemgedrag", "bomen", "uitspraken", "kaarten"].includes(tab) ? tab : "overzicht";
      $$(".nav button").forEach(b => b.classList.toggle("actief", b.dataset.tab === state.tab));
      $$(".tabblad").forEach(t => t.classList.toggle("actief", t.id === "tab-" + state.tab));
      if (state.tab === "bomen" || state.tab === "overzicht") renderBomen(), state.tab === "overzicht" && renderOverzicht();
    };
    window.addEventListener("hashchange", onHash);
    onHash();
  }

  function bindFilters() {
    $("#f-zoek").addEventListener("input", e => { state.stem.zoek = e.target.value; renderStemgedrag(); });
    $("#f-gremium").addEventListener("change", e => { state.stem.gremium = e.target.value; renderStemgedrag(); });
    $("#f-onderwerp").addEventListener("change", e => { state.stem.onderwerp = e.target.value; renderStemgedrag(); });
    $("#f-jaar").addEventListener("change", e => { state.stem.jaar = e.target.value; renderStemgedrag(); });
    $("#f-partij").addEventListener("change", e => { state.stem.party = e.target.value; renderStemgedrag(); });
    $("#f-sort").addEventListener("change", e => { state.stem.sort = e.target.value; renderStemgedrag(); });
    $("#f-reset").addEventListener("click", () => {
      state.stem = { zoek: "", gremium: "alle", onderwerp: "alle", jaar: "alle", party: "alle", sort: "datum-desc", open: {} };
      ["#f-zoek"].forEach(s => { $(s).value = ""; });
      $("#f-gremium").value = "alle"; $("#f-onderwerp").value = "alle"; $("#f-jaar").value = "alle";
      $("#f-partij").value = "alle"; $("#f-sort").value = "datum-desc";
      renderStemgedrag();
    });
    $("#u-instantie").addEventListener("change", e => { state.uit.instantie = e.target.value; renderUitspraken(); });
    $("#u-impact").addEventListener("change", e => { state.uit.impact = e.target.value; renderUitspraken(); });
    $("#u-zoek").addEventListener("input", e => { state.uit.zoek = e.target.value; renderUitspraken(); });

    const jaarSel = $("#f-jaar");
    const jaren = Array.from(new Set(D.moties.map(m => m.datum.slice(0, 4)))).sort().reverse();
    jaarSel.innerHTML = `<option value="alle">Alle periodes</option>` + jaren.map(j => `<option value="${j}">${j}</option>`).join("");
    const ondSel = $("#f-onderwerp");
    const ond = Array.from(new Set(D.moties.map(m => m.onderwerp)));
    ondSel.innerHTML = `<option value="alle">Alle onderwerpen</option>` + ond.map(o => `<option value="${o}">${ONDERWERP_LABEL[o] || o}</option>`).join("");
    const partijSel = $("#f-partij");
    partijSel.innerHTML = `<option value="alle">Alle partijen</option>` + D.partijen.map(p => `<option value="${p.id}">${esc(p.naam)}</option>`).join("");
  }

  function bindDataTools() {
    $("#export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(D, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "rotterdam-groen-dashboard-data.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });
    $("#import-file").addEventListener("change", e => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (Array.isArray(data.moties)) {
            const ids = new Set(D.moties.map(m => m.id));
            data.moties.forEach(m => { if (!ids.has(m.id)) D.moties.push(m); });
          }
          if (Array.isArray(data.uitspraken)) {
            const ids = new Set(D.uitspraken.map(u => u.id));
            data.uitspraken.forEach(u => { if (!ids.has(u.id)) D.uitspraken.push(u); });
          }
          if (data.bomen && Array.isArray(data.bomen.jaren)) {
            const map = new Map(D.bomen.jaren.map(j => [j.jaar, j]));
            data.bomen.jaren.forEach(j => map.set(j.jaar, Object.assign(map.get(j.jaar) || {}, j)));
            D.bomen.jaren = Array.from(map.values()).sort((a, b) => a.jaar - b.jaar);
          }
          $("#import-status").textContent = "Import geslaagd — ververs de secties om de nieuwe data te zien.";
          renderStemgedrag(); renderUitspraken(); renderBomen(); renderOverzicht();
        } catch (err) {
          $("#import-status").textContent = "Import mislukt: geen geldige JSON. Zie data/voorbeeld-import.json voor het formaat.";
        }
      };
      reader.readAsText(f);
    });
    $("#embed-code-btn").addEventListener("click", () => {
      const url = location.href.split("?")[0] + "?embed=1";
      const code = `<iframe src="${url}" width="100%" height="900" style="border:0;border-radius:12px" loading="lazy" title="Rotterdam Groen Dashboard"></iframe>`;
      $("#embed-code").value = code;
      navigator.clipboard && navigator.clipboard.writeText(code).catch(() => {});
      $("#embed-status").textContent = "Embed-code gekopieerd naar klembord.";
    });
  }

  function init() {
    if (EMBED) {
      document.body.classList.add("embed");
      const h = $(".site-header"), f = $(".site-footer");
      if (h) h.style.display = "none";
      if (f) f.style.display = "none";
    }
    $("#meta-titel").textContent = D.meta.titel;
    $("#meta-ondertitel").textContent = D.meta.ondertitel;
    $("#meta-disclaimer").textContent = D.meta.disclaimer;
    $("#meta-bijgewerkt").textContent = "Data bijgewerkt: " + D.meta.laatstBijgewerkt;
    bindTabs();
    bindFilters();
    bindDataTools();
    renderOverzicht();
    renderStemgedrag();
    renderBomen();
    renderUitspraken();
    renderKaarten();
    animateCounters();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
