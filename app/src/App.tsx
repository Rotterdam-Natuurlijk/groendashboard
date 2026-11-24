import { useState } from "react";
import { IconArrowTrendUp, IconClock, IconEye, IconGavel, IconLeaf, IconUsers2 } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClickTooltip } from "@/components/common";
import { ZoekBalk } from "@/components/search/ZoekBalk";
import OverzichtTab from "@/tabs/OverzichtTab";
import BomenTab from "@/tabs/BomenTab";
import ParkhavenTab from "@/tabs/ParkhavenTab";
import CompensatieTab from "@/tabs/CompensatieTab";
import StemgedragTab from "@/tabs/StemgedragTab";
import JuridischTab from "@/tabs/JuridischTab";
import OverTab from "@/tabs/OverTab";
import type { ZoekFocus, ZoekResultaat } from "@/types";
import { BOMENSPOTTER, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, THEME, ZOEK_SOORT_INFO } from "@/model/config";
import { nf, Raads } from "@/model/raads";
import { LEDEN } from "@/model/leden";
import { VOORSTELLEN } from "@/model/voorstellen";
import {
  BOMEN_TOTAAL_INCL_BOS, GEM_KROON_PER_BOOM, INWONERS, KROON_BRON,
  KROON_M2_PER_INWONER, KROON_OPP_HA, KROON_OPP_M2, KROON_PCT_GEMEENTE,
  WIJK_INFO, WIJK_INWONERS,
} from "@/model/stedelijk";
import { UITSPRAKEN } from "@/model/meldingen";

/* ==========================================================================
   APP-SHELL — header, zoekbalk, tabnavigatie, KPI's, footer, embed-dialog.
   Alle inhoudelijke tabs staan in src/tabs/, data-logica in src/model/,
   herbruikbare UI in src/components/. Dit bestand bevat alleen de samenstelling.
   ========================================================================== */
export default function App() {
  const strijdigeAangenomen = VOORSTELLEN.filter((v) => Raads.stemmenTelling(v).aangenomen === true && v.nhv.status === "strijdig");
  const aangenomenStrijdig = strijdigeAangenomen.length;
  const [embedOpen, setEmbedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overzicht");
  const [zoekFocus, setZoekFocus] = useState<ZoekFocus | null>(null);
  const [wijkSelectie, setWijkSelectie] = useState("01");

  /* Geselecteerde wijk voor de wijk-KPI (boomkroon en bomen per wijkbewoner) */
  const wijkInfo = WIJK_INFO[wijkSelectie] ?? WIJK_INFO["01"];
  const wijkInwoners = WIJK_INWONERS[wijkSelectie] ?? 0;
  const wijkKroonM2 = wijkInfo.ha * 10000;
  const wijkKroonNum = wijkInwoners > 0 ? wijkKroonM2 / wijkInwoners : 0;
  const wijkKroonPerInwoner = wijkKroonNum > 0 ? wijkKroonNum.toFixed(1).replace(".", ",") : null;
  const wijkBomenPerInwoner = wijkKroonNum > 0 ? (wijkKroonNum / GEM_KROON_PER_BOOM).toFixed(2).replace(".", ",") : null;
  const wijkTegenGem = wijkKroonNum >= KROON_OPP_M2 / INWONERS;

  /* Vanuit de zoekbalk naar het juiste tabblad + detail springen */
  const handleZoekResultaat = (r: ZoekResultaat) => {
    setActiveTab(ZOEK_SOORT_INFO[r.soort].tab);
    setZoekFocus({ soort: r.soort, id: r.id });
  };

  return (
    <div className="min-h-screen p-4 text-slate-900 sm:p-6" style={{ backgroundColor: THEME.bg }}>
      <style>{`@keyframes dashOpen { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }`}</style>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* HEADER */}
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> Groen, bomen &amp; ruimte</Badge>
              <Badge variant="outline" className="text-emerald-700">Laatste twee raadsperioden · 2022–2030 · echte brondata</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              <span style={{ color: THEME.primair }}>Stemgedrag</span> en Groen Dashboard Rotterdam
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <IconClock className="h-3.5 w-3.5" /> Laatst bijgewerkt: {LAATST_BIJGEWERKT} · dagelijkse update om 08:00
            </p>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <IconUsers2 className="h-5 w-5 text-emerald-700" />
              <span>{LEDEN.length} raadsleden &amp; wethouders (2022 tot nu) · {VOORSTELLEN.length} voorstellen · {UITSPRAKEN.length} uitspraken</span>
            </div>
            <ZoekBalk onResultaat={handleZoekResultaat} />
          </div>
        </header>

        {/* TABS */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-emerald-200 bg-emerald-50 p-1.5 shadow-sm">
            <TabsTrigger value="overzicht" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Overzicht</TabsTrigger>
            <TabsTrigger value="bomen" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Bomen &amp; Groen</TabsTrigger>
            <TabsTrigger value="parkhaven" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Parkhaven</TabsTrigger>
            <TabsTrigger value="compensatie" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Compensatie</TabsTrigger>
            <TabsTrigger value="stemgedrag" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Stemgedrag</TabsTrigger>
            <TabsTrigger value="juridisch" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Juridische uitspraken</TabsTrigger>
            <TabsTrigger value="over" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Over het dashboard</TabsTrigger>
          </TabsList>
          {/* KPI'S: alleen op Overzicht en Bomen & Groen; niet op Stemgedrag en Juridische uitspraken */}
          {(activeTab === "overzicht" || activeTab === "bomen") && (
          <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Netto boomkroonoppervlakte</p>
                  <p>De NHV meet stedelijk groen als boomkroonbedekking: tot 2030 geen nettoverlies in stedelijk gebied, vanaf 2031 elke zes jaar een toenemende trend. Dit is de totale boomkroonoppervlakte van Rotterdam.</p>
                  <p className="text-slate-500">Bron: Klimaateffectatlas — Bomen per buurt (actualiteit april 2025) · zie tabblad Bomen &amp; Groen.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Netto boomkroonoppervlakte</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} ha</div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600"><IconArrowTrendUp className="h-3.5 w-3.5" /> {KROON_PCT_GEMEENTE}% van het gemeentegebied · NHV-art. 8</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte per Rotterdammer</p>
                  <p>De NHV meet stedelijk groen als boomkroonbedekking. Gemiddeld is dat {KROON_M2_PER_INWONER} m² boomkroon per Rotterdammer: {nf.format(KROON_OPP_M2)} m² boomkroon gedeeld door {nf.format(INWONERS)} inwoners.</p>
                  <p>Omgerekend staat dit voor gemiddeld {(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per Rotterdammer: ±{nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen (incl. bosplantsoen), met gemiddeld ±{GEM_KROON_PER_BOOM} m² kroon per boom.</p>
                  <p className="text-slate-500">Bron: Klimaateffectatlas — Bomen per buurt (april 2025), bomenbalans 2025, inwoneraantal 1 januari 2025 · zie tabblad Bomen &amp; Groen.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Boomkroon per Rotterdammer</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-700">{KROON_M2_PER_INWONER} <span className="text-xl font-semibold text-slate-400">m²</span></div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600"><IconLeaf className="h-3.5 w-3.5" /> ±{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per inwoner</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Aangenomen en NHV-strijdige voorstellen</p>
                  {strijdigeAangenomen.length === 0 ? (
                    <p>Momenteel geen aangenomen voorstellen die strijdig zijn met de Natuurherstelverordening.</p>
                  ) : (
                    strijdigeAangenomen.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span>{" "}<span className="text-slate-500">({v.datum} · {v.uitslag})</span></p>
                    ))
                  )}
                  <p className="text-slate-500">Per voorstel: de specifieke NHV-bepaling met bron op het tabblad Stemgedrag.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">NHV-strijdige plannen aangenomen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{aangenomenStrijdig}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">van {VOORSTELLEN.length} voorstellen</div>
              </Card>
            </ClickTooltip>
            <ClickTooltip
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Uitspraken met ontwikkelaars in het gelijk</p>
                  {UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").map((u) => (
                    <p key={u.id} className="text-slate-700"><span className="font-semibold">{u.titel}</span>{" "}<span className="text-slate-500">({u.instantie} · {u.datum})</span></p>
                  ))}
                  <p className="text-slate-500">Volledig overzicht en filters: tabblad Juridische uitspraken · bronnen: Raad van State, rechtspraak.nl, EHRM.</p>
                </div>
              }
            >
              <Card className="p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Ontwikkelaars in het gelijk</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">
                  {UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").length}/{UITSPRAKEN.length}
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><IconGavel className="h-3.5 w-3.5" /> uitspraken</div>
              </Card>
            </ClickTooltip>
          </div>

          {/* WIJK-KPI: boomkroon en bomen per wijkbewoner */}
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Kroon en bomen in jouw wijk</div>
                <p className="mt-0.5 text-xs text-slate-500">Kies je wijk en zie de gemiddelde boomkroonoppervlakte en het geschatte bomenaantal per wijkbewoner.</p>
              </div>
              <div className="w-full sm:w-64">
                <label htmlFor="wijk-kpi-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Kies je wijk</label>
                <select
                  id="wijk-kpi-select"
                  value={wijkSelectie}
                  onChange={(e) => setWijkSelectie(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {Object.keys(WIJK_INFO).sort((a, b) => WIJK_INFO[a].naam.localeCompare(WIJK_INFO[b].naam, "nl")).map((key) => (
                    <option key={key} value={key}>{WIJK_INFO[key].naam}</option>
                  ))}
                </select>
              </div>
            </div>
            {wijkInwoners > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-3xl font-extrabold tabular-nums text-emerald-700">{wijkKroonPerInwoner} <span className="text-lg font-semibold text-slate-400">m²</span></div>
                  <div className="mt-1 text-xs font-medium text-slate-500">boomkroon per wijkbewoner · {nf.format(wijkInfo.ha)} ha kroon ÷ {nf.format(wijkInwoners)} inwoners</div>
                  <div className={"mt-0.5 text-xs font-medium " + (wijkTegenGem ? "text-emerald-600" : "text-red-600")}>
                    {wijkTegenGem ? "boven" : "onder"} het Rotterdamse gemiddelde van {KROON_M2_PER_INWONER} m²
                  </div>
                </div>
                <ClickTooltip
                  inhoud={
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">Bomen per wijkbewoner (schatting)</p>
                      <p>De bomenbalans publiceert geen bomenaantallen per wijk. Dit getal is daarom een schatting: de boomkroonoppervlakte van de wijk gedeeld door de gemiddelde kroonoppervlakte per boom in Rotterdam (±{GEM_KROON_PER_BOOM} m², bomenbalans 2025).</p>
                      <p className="text-slate-500">Kroonoppervlakte: Klimaateffectatlas (april 2025) · inwoners: OIS/wijkprofiel Rotterdam (1 januari 2025).</p>
                    </div>
                  }
                >
                  <div className="cursor-help">
                    <div className="text-3xl font-extrabold tabular-nums text-emerald-700">{wijkBomenPerInwoner} <span className="text-lg font-semibold text-slate-400">bomen</span></div>
                    <div className="mt-1 text-xs font-medium text-slate-500">geschatte bomen per wijkbewoner · ±{GEM_KROON_PER_BOOM} m² kroon per boom</div>
                  </div>
                </ClickTooltip>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">Haven- en bedrijventerreinen is vrijwel onbewoond: per bewoner is geen betekenisvol gemiddelde. De wijk telt wel {nf.format(WIJK_INFO.HAV.ha)} ha boomkroon ({String(WIJK_INFO.HAV.pct).replace(".", ",")}% bedekking).</p>
            )}
            <p className="mt-2 text-xs text-slate-400">Bronnen: kroonoppervlakte Klimaateffectatlas — Bomen per buurt (april 2025) · inwoners per wijk OIS/wijkprofiel Rotterdam (1 januari 2025) · bomenaantal per wijk is een schatting via de gemiddelde kroonoppervlakte per boom (bomenbalans 2025).</p>
          </Card>
          </>
          )}

          <TabsContent value="overzicht"><OverzichtTab onOpenVoorstel={(id) => { setActiveTab("stemgedrag"); setZoekFocus({ soort: "voorstel", id }); }} /></TabsContent>
          <TabsContent value="bomen"><BomenTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} onOpenParkhaven={() => setActiveTab("parkhaven")} /></TabsContent>
          <TabsContent value="parkhaven"><ParkhavenTab /></TabsContent>
          <TabsContent value="compensatie"><CompensatieTab /></TabsContent>
          <TabsContent value="stemgedrag"><StemgedragTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} /></TabsContent>
          <TabsContent value="juridisch"><JuridischTab focus={zoekFocus} onFocusHandled={() => setZoekFocus(null)} /></TabsContent>
          <TabsContent value="over"><OverTab onEmbed={() => setEmbedOpen(true)} /></TabsContent>
        </Tabs>

        {/* FOOTER */}
        <footer className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span className="font-semibold text-slate-600">Bronnen:</span>
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Natuurherstelverordening — Cobra Groeninzicht</a>
            <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Kaartviewer NHV (Cobra360)</a>
            <a href="https://gemeenteraad.rotterdam.nl/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Raadsinformatiesysteem gemeente Rotterdam</a>
            <a href="https://persberichtenrotterdam.nl/persbericht-categorie/gemeenteraad/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Persberichten gemeenteraad</a>
            <a href="https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/81a7e53e-072d-461e-98c0-c6dae0140864" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Bomenbalans gemeente Rotterdam</a>
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Klimaateffectatlas — boomkroonbedekking</a>
            <a href="https://zoek.officielebekendmakingen.nl" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Officiële bekendmakingen (kapvergunningen, gemeenteblad)</a>
            <a href="https://www.rotterdam.nl/bomen" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Kaart kapvergunningen — gemeente Rotterdam</a>
            <a href="https://rotterdamnatuurlijk.nl/project/rotterdam-kapt/" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Rotterdam Natuurlijk! — verzameling kapvergunningen</a>
            <a href="https://uitspraken.nl" target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">uitspraken.nl</a>
            <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">Bomenspotter (citizen science)</a>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
              onClick={() => setEmbedOpen(true)}
            >
              <IconEye className="h-3.5 w-3.5" /> Embedden &amp; integreren
            </button>
            <span>Data: echte raadsbesluiten, bomenbalans- en rechtspraakcijfers; stemverdelingen worden aangevuld na elke publicatie van het raadsverslag. Dagelijkse verversing om 08:00 vanuit JSON/CSV-bronbestanden.</span>
          </div>
        </footer>

        {/* EMBED DIALOG */}
        <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-left text-xl">Dashboard embedden op je website</DialogTitle>
                <p className="text-left text-sm text-slate-600">Zelfstandig React-component of iframe-integratie, met configureerbare kleuren en afmetingen.</p>
              </DialogHeader>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Optie 1: iframe</div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">{`<iframe
  src="https://jouw-domein.nl/dashboard?kleurPrimair=%2315803d&hoogte=720"
  style="width:100%;height:720px;border:0"
  title="Stemgedrag- en Groen Dashboard Rotterdam"
  loading="lazy"
></iframe>`}</pre>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Optie 2: React-component</div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">{`import RotterdamGroenDashboard from "./RotterdamGroenDashboard";

<RotterdamGroenDashboard hoogte={720} />`}</pre>
                <p className="mt-1.5 text-xs text-slate-500">Kleuren stel je in via de THEME-configuratie bovenin het component (primair, voor, tegen, onthouding) of via de query-parameters in de iframe-URL (hex-url-gecodeerd, bijv. %2315803d voor #15803d). Het volledige componentbestand (RotterdamGroenDashboard.tsx) is beschikbaar als download bij dit dashboard.</p>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Eisen die het component meeneemt</div>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                  <li><strong>Responsive:</strong> werkt op mobiel en desktop; breedte volgt de container, hoogte via parameter (minimaal 640px aanbevolen).</li>
                  <li><strong>Toegankelijk:</strong> kleuren altijd gecombineerd met iconen, toetsenbordnavigatie en aria-labels.</li>
                  <li><strong>Data:</strong> losse JSON/CSV-bestanden per onderwerp (stemmen, standpunten, bomen, uitspraken); dagelijkse verversing om 08:00, met tijdstempel "laatst bijgewerkt" in het dashboard.</li>
                  <li><strong>Bronvermelding:</strong> elk datapunt verwijst naar bron en datum.</li>
                </ul>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
