// Stijlen voor het Rotterdam Groen Dashboard, gescopeerd onder .rgd-root (host-site blijft ongemoeid).
const CSS = `.rgd-root {
  --bg: #0f1713;
  --paneel: #16211b;
  --paneel-2: #1b2a22;
  --rand: #2c3a33;
  --tekst: #e8f0ea;
  --zacht: #9fb0a6;
  --groen: #3fbf6f;
  --rood: #e5484d;
  --blauw: #4da3ff;
  --oranje: #f0a13e;
  --geel: #f5c518;
  --radius: 12px;

  margin: 0;
  font-family: "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
  background: var(--bg);
  color: var(--tekst);
  line-height: 1.55;
  border-radius: 12px;
}.rgd-root * { box-sizing: border-box; }.rgd-root .wrap { max-width: 1180px; margin: 0 auto; padding: 0 20px; }.rgd-root .site-header {
  background: linear-gradient(160deg, #12241b 0%, #0f1713 70%);
  border-bottom: 1px solid var(--rand);
  padding: 28px 0 0;
}.rgd-root .site-header h1 { margin: 0 0 4px; font-size: 1.9rem; letter-spacing: 0.2px; }.rgd-root .ondertitel { margin: 0 0 10px; color: var(--zacht); font-size: 1.05rem; }.rgd-root .disclaimer {
  font-size: 0.82rem; color: var(--zacht);
  background: var(--paneel); border: 1px solid var(--rand);
  border-radius: 8px; padding: 8px 12px; max-width: 900px;
}.rgd-root .nav { display: flex; flex-wrap: wrap; gap: 6px; padding: 14px 20px 0; }.rgd-root .nav button {
  background: transparent; color: var(--zacht);
  border: 1px solid var(--rand); border-bottom: none;
  padding: 9px 16px; border-radius: 10px 10px 0 0;
  cursor: pointer; font-size: 0.95rem;
}.rgd-root .nav button:hover { color: var(--tekst); background: var(--paneel); }.rgd-root .nav button.actief { background: var(--paneel); color: var(--groen); font-weight: 600; }.rgd-root main.wrap { padding-top: 22px; padding-bottom: 40px; }.rgd-root .tabblad { display: none; }.rgd-root .tabblad.actief { display: block; animation: fade 0.25s ease; }
@keyframes fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }.rgd-root .paneel {
  background: var(--paneel);
  border: 1px solid var(--rand);
  border-radius: var(--radius);
  padding: 18px 20px;
  margin-bottom: 18px;
}.rgd-root .paneel h2 { margin-top: 0; font-size: 1.15rem; }.rgd-root .paneel h3 { margin: 16px 0 6px; font-size: 0.95rem; color: var(--zacht); font-weight: 600; }.rgd-root .paneel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 860px) {.rgd-root .paneel-grid { grid-template-columns: 1fr; } }.rgd-root .hint { color: var(--zacht); font-size: 0.88rem; }.rgd-root .count { color: var(--zacht); font-size: 0.85rem; margin: 8px 0 0; }.rgd-root .bron-klein { color: var(--zacht); font-size: 0.78rem; }.rgd-root .status { color: var(--groen); font-size: 0.88rem; min-height: 1.2em; }.rgd-root .leeg { color: var(--zacht); padding: 18px; text-align: center; }.rgd-root .kpi-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px; margin-bottom: 18px;
}.rgd-root .kpi {
  background: var(--paneel); border: 1px solid var(--rand);
  border-radius: var(--radius); padding: 16px 18px;
}.rgd-root .kpi-waarde { font-size: 1.9rem; font-weight: 700; font-variant-numeric: tabular-nums; }.rgd-root .kpi-label { color: var(--zacht); font-size: 0.85rem; }.rgd-root .kpi.groen .kpi-waarde { color: var(--groen); }.rgd-root .kpi.rood .kpi-waarde { color: var(--rood); }.rgd-root .kpi.oranje .kpi-waarde { color: var(--oranje); }.rgd-root .filters .filter-rij {
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
}.rgd-root .filters input[type="search"], .rgd-root .filters select {
  background: var(--paneel-2); color: var(--tekst);
  border: 1px solid var(--rand); border-radius: 8px;
  padding: 8px 10px; font-size: 0.9rem;
}.rgd-root .filters input[type="search"] { flex: 1 1 220px; }.rgd-root .btn {
  background: var(--paneel-2); color: var(--tekst);
  border: 1px solid var(--rand); border-radius: 8px;
  padding: 8px 14px; cursor: pointer; font-size: 0.9rem;
}.rgd-root .btn:hover { border-color: var(--groen); color: var(--groen); }.rgd-root .file-btn { display: inline-block; }.rgd-root .btn-rij { display: flex; gap: 10px; flex-wrap: wrap; margin: 10px 0; }.rgd-root textarea#embed-code {
  width: 100%; background: var(--paneel-2); color: var(--tekst);
  border: 1px solid var(--rand); border-radius: 8px;
  font-family: ui-monospace, Consolas, monospace; font-size: 0.78rem;
  padding: 10px; margin-top: 10px; resize: vertical;
}.rgd-root code { background: var(--paneel-2); padding: 1px 5px; border-radius: 5px; font-size: 0.85em; }.rgd-root .motie-lijst { display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px; }.rgd-root .motion-card {
  background: var(--paneel); border: 1px solid var(--rand);
  border-radius: var(--radius); overflow: hidden;
}.rgd-root .motion-head {
  display: flex; justify-content: space-between; gap: 14px;
  padding: 14px 18px; cursor: pointer; align-items: flex-start;
}.rgd-root .motion-head:hover { background: var(--paneel-2); }.rgd-root .motion-head:focus-visible { outline: 2px solid var(--groen); outline-offset: -2px; }.rgd-root .motion-title strong { font-size: 1.02rem; }.rgd-root .motion-meta { display: block; color: var(--zacht); font-size: 0.82rem; margin-top: 3px; }.rgd-root .motion-side { display: flex; gap: 8px; align-items: center; flex-shrink: 0; }.rgd-root .chev { color: var(--zacht); }.rgd-root .richting { font-size: 0.82rem; color: var(--zacht); white-space: nowrap; }.rgd-root .badge {
  font-size: 0.75rem; padding: 3px 9px; border-radius: 999px;
  background: var(--paneel-2); border: 1px solid var(--rand); color: var(--zacht);
  white-space: nowrap;
}.rgd-root .badge.goed { color: #7fe0a3; border-color: #2c5c41; background: #14301f; }.rgd-root .badge.slecht { color: #ff9a9d; border-color: #6b2b2e; background: #331417; }.rgd-root .badge.info { color: #9cc7ff; border-color: #274a6b; background: #14243a; }.rgd-root .motion-bar { padding: 0 18px; }.rgd-root .motion-detail { display: none; padding: 4px 18px 16px; border-top: 1px dashed var(--rand); }.rgd-root .motion-card.open .motion-detail { display: block; }.rgd-root .no-votes { color: var(--zacht); font-size: 0.85rem; padding: 10px 0; }.rgd-root .notitie { color: var(--tekst); font-size: 0.92rem; }.rgd-root .chart-svg { width: 100%; height: auto; display: block; }.rgd-root .chart-legend { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 8px; }.rgd-root .legend-item { font-size: 0.82rem; color: var(--zacht); display: inline-flex; align-items: center; gap: 6px; }.rgd-root .dot { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }.rgd-root .axis-text { fill: var(--zacht); font-size: 11px; }.rgd-root .bar-label { fill: #41544a; font-size: 10px; font-weight: 600; }.rgd-root .bar-label.missing-label { fill: #94a3b8; font-style: italic; font-weight: 400; }.rgd-root .vote-grid { display: flex; flex-direction: column; gap: 6px; margin: 10px 0; }.rgd-root .vote-row {
  display: grid; grid-template-columns: 14px minmax(150px, 220px) 90px 1fr;
  gap: 10px; align-items: center; font-size: 0.86rem;
  background: var(--paneel-2); border-radius: 8px; padding: 6px 10px;
}.rgd-root .vote-row.dim { opacity: 0.55; }.rgd-root .pnaam em { color: var(--zacht); font-style: normal; font-size: 0.78rem; }.rgd-root .align { display: flex; flex-wrap: wrap; gap: 6px; }.rgd-root .chip {
  font-size: 0.72rem; padding: 2px 8px; border-radius: 999px;
  background: var(--paneel); border: 1px solid var(--rand); color: var(--zacht);
}.rgd-root .chip.voor { color: #7fe0a3; border-color: #2c5c41; }.rgd-root .chip.tegen { color: #ff9a9d; border-color: #6b2b2e; }.rgd-root .chip.onth { color: var(--zacht); }.rgd-root .chip.match { color: #7fe0a3; border-color: #2c5c41; }.rgd-root .chip.mismatch { color: #ff9a9d; border-color: #6b2b2e; }.rgd-root .chip.impact-ontwikkelaar { color: var(--oranje); border-color: #6b4a1f; }.rgd-root .chip.impact-extra_gebouwen { color: var(--blauw); border-color: #274a6b; }.rgd-root .chip.impact-groen_impact { color: var(--groen); border-color: #2c5c41; }.rgd-root .motion-foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 0.82rem; }.rgd-root .motion-foot a { color: var(--blauw); }.rgd-root table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }.rgd-root th, .rgd-root td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--rand); }.rgd-root th { color: var(--zacht); font-weight: 600; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.4px; }.rgd-root .heatmap td.heat { text-align: center; font-variant-numeric: tabular-nums; font-weight: 600; }.rgd-root .heat.h-goed { background: #14301f; color: #7fe0a3; }.rgd-root .heat.h-mid { background: #2c2a14; color: var(--geel); }.rgd-root .heat.h-slecht { background: #331417; color: #ff9a9d; }.rgd-root .heat.none { color: var(--zacht); }.rgd-root .heat-party { white-space: nowrap; }.rgd-root .heat-n { color: var(--zacht); font-size: 0.8rem; white-space: nowrap; }.rgd-root .personen td { vertical-align: top; }.rgd-root .personen .bron-klein { display: block; max-width: 340px; }.rgd-root .bomenteller {
  display: flex; flex-wrap: wrap; gap: 30px; align-items: center;
  background: linear-gradient(150deg, #14301f, var(--paneel) 60%);
}.rgd-root .teller-groot {
  font-size: clamp(2.6rem, 7vw, 4.6rem); font-weight: 800; color: var(--groen);
  font-variant-numeric: tabular-nums; line-height: 1;
}.rgd-root .teller-label { color: var(--tekst); font-size: 1.05rem; margin-top: 6px; }.rgd-root .teller-sub { display: flex; gap: 26px; flex-wrap: wrap; }.rgd-root .teller-sub > div { display: flex; flex-direction: column; }.rgd-root .teller-klein { font-size: 1.6rem; font-weight: 700; font-variant-numeric: tabular-nums; }.rgd-root .teller-klein.groen { color: var(--groen); }.rgd-root .teller-klein.rood { color: var(--rood); }.rgd-root .teller-klein.blauw { color: var(--blauw); }.rgd-root .teller-sublabel { color: var(--zacht); font-size: 0.8rem; max-width: 170px; }.rgd-root .bronnen-box { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }.rgd-root .bron-rij { background: var(--paneel-2); border-radius: 8px; padding: 8px 12px; font-size: 0.85rem; }.rgd-root .gauge-box { display: flex; justify-content: center; }.rgd-root .gauge-value { fill: var(--tekst); font-size: 26px; font-weight: 700; }.rgd-root .gauge-sub { fill: var(--zacht); font-size: 11px; }.rgd-root .uitspraken-lijst { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; }.rgd-root .uitspraak-card {
  background: var(--paneel); border: 1px solid var(--rand);
  border-radius: var(--radius); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 8px;
}.rgd-root .uitspraak-card header { display: flex; justify-content: space-between; gap: 10px; }.rgd-root .instantie { font-size: 0.78rem; color: var(--blauw); font-weight: 600; }.rgd-root .datum { color: var(--zacht); font-size: 0.8rem; }.rgd-root .uitspraak-card h3 { margin: 0; font-size: 1rem; }.rgd-root .zaak { font-size: 0.78rem; color: var(--zacht); font-family: ui-monospace, Consolas, monospace; }.rgd-root .uitspraak-card p { margin: 0; font-size: 0.88rem; color: var(--tekst); }.rgd-root .impact { display: flex; flex-wrap: wrap; gap: 6px; }.rgd-root .voordeel { font-size: 0.85rem; color: var(--oranje); border-left: 3px solid var(--oranje); padding-left: 10px; }.rgd-root .uitspraak-card footer { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; flex-wrap: wrap; margin-top: auto; }.rgd-root .uitspraak-card footer a { color: var(--blauw); font-size: 0.85rem; }.rgd-root .kaarten-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 900px) {.rgd-root .kaarten-grid { grid-template-columns: 1fr; } }.rgd-root .kaart-card { background: var(--paneel-2); border: 1px solid var(--rand); border-radius: var(--radius); padding: 14px; }.rgd-root .kaart-card h3 { margin: 0 0 6px; font-size: 1rem; }.rgd-root .kaart-card p { color: var(--zacht); font-size: 0.86rem; margin: 0 0 10px; }.rgd-root .iframe-wrap { position: relative; width: 100%; height: 420px; border-radius: 8px; overflow: hidden; border: 1px solid var(--rand); background: #0a0f0c; }.rgd-root .iframe-wrap iframe { width: 100%; height: 100%; border: 0; }.rgd-root .open-volledig { display: inline-block; margin-top: 8px; color: var(--blauw); font-size: 0.88rem; }.rgd-root .links-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }.rgd-root .link-card {
  display: flex; flex-direction: column; gap: 4px;
  background: var(--paneel-2); border: 1px solid var(--rand);
  border-radius: 10px; padding: 12px 14px; text-decoration: none; color: var(--tekst);
}.rgd-root .link-card:hover { border-color: var(--groen); }.rgd-root .link-card span { color: var(--zacht); font-size: 0.84rem; }.rgd-root .link-card em { color: var(--zacht); font-size: 0.75rem; font-style: normal; }.rgd-root .bronnen-lijst { columns: 2; font-size: 0.84rem; color: var(--zacht); padding-left: 18px; }
@media (max-width: 800px) {.rgd-root .bronnen-lijst { columns: 1; } }.rgd-root .bronnen-lijst li { margin-bottom: 6px; }.rgd-root .ov-lijst { display: flex; flex-direction: column; gap: 10px; }.rgd-root .ov-rij { display: flex; justify-content: space-between; align-items: center; font-size: 0.92rem; }.rgd-root .ov-rij .pct { color: var(--groen); font-weight: 700; font-variant-numeric: tabular-nums; }.rgd-root .hbar { display: flex; align-items: center; gap: 8px; }.rgd-root .hbar-track { flex: 1; height: 10px; background: var(--paneel-2); border-radius: 999px; overflow: hidden; }.rgd-root .hbar-fill { height: 100%; width: 0; border-radius: 999px; transition: width 0.8s ease; }.rgd-root .hbar-val { font-size: 0.8rem; color: var(--zacht); min-width: 38px; text-align: right; }.rgd-root .site-footer {
  border-top: 1px solid var(--rand); padding: 16px 0 26px;
  color: var(--zacht); font-size: 0.82rem;
}.rgd-root .site-footer .wrap { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }

@media (max-width: 640px) {.rgd-root .vote-row { grid-template-columns: 14px 1fr; grid-auto-rows: auto; }.rgd-root .motion-head { flex-direction: column; }.rgd-root .site-header h1 { font-size: 1.4rem; }
}
.rgd-root .arcgis-bars { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }.rgd-root .arcgis-bar-kop { font-size: 0.8rem; color: var(--zacht); margin-bottom: 2px; }.rgd-root .arcgis-bar-rij { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; }.rgd-root .arcgis-bar-jaar { width: 38px; text-align: right; color: var(--zacht); }.rgd-root .arcgis-bar-track { flex: 1; height: 12px; background: #1c2a23; border-radius: 3px; overflow: hidden; }.rgd-root .arcgis-bar-fill { display: block; height: 100%; background: #4da3ff; border-radius: 3px; }.rgd-root .arcgis-bar-waarde { width: 56px; font-weight: 600; }
`;
export default CSS;
