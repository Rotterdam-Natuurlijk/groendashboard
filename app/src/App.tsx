import { useState } from "react";
import { IconClock, IconEye, IconLeaf } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BomenTab from "@/tabs/BomenTab";
import ParkhavenTab from "@/tabs/ParkhavenTab";
import CompensatieTab from "@/tabs/CompensatieTab";
import NhvTab from "@/tabs/NhvTab";
import { BOMENSPOTTER, LAATST_BIJGEWERKT, NHV_BRON, NHV_KAARTVIEWER, THEME } from "@/model/config";
import { nf } from "@/model/raads";
import {
  BOMEN_TOTAAL_INCL_BOS, GEM_KROON_PER_BOOM, INWONERS, KROON_BRON, KROON_OPP_HA, KROON_OPP_M2, KROON_PCT_GEMEENTE, WIJK_INWONERS,
} from "@/model/stedelijk";
import { MELDINGEN } from "@/model/meldingen";

/* ==========================================================================
   APP-SHELL — header, tabnavigatie, KPI's, footer, embed-dialog.
   Alle inhoudelijke tabs staan in src/tabs/, data-logica in src/model/,
   herbruikbare UI in src/components/. Dit bestand bevat alleen de samenstelling.
   ========================================================================== */
export default function App() {
  const [embedOpen, setEmbedOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("bomen");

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
              <IconLeaf className="h-5 w-5 text-emerald-700" />
              <span>{nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen in beheer · {MELDINGEN.length} bomenspotter-meldingen</span>
            </div>
          </div>
        </header>

        {/* TABS */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-emerald-200 bg-emerald-50 p-1.5 shadow-sm">
            <TabsTrigger value="bomen" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Bomen &amp; Groen</TabsTrigger>
            <TabsTrigger value="parkhaven" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Parkhaven</TabsTrigger>
            <TabsTrigger value="compensatie" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">Compensatie</TabsTrigger>
            <TabsTrigger value="nhv" className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-emerald-100 data-[state=active]:bg-emerald-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=inactive]:text-emerald-900/70">NHV</TabsTrigger>
                      </TabsList>
          {/* KPI'S: alleen op Bomen & Groen */}
          

          <TabsContent value="bomen"><BomenTab focus={null} onFocusHandled={() => {}} onOpenParkhaven={() => setActiveTab("parkhaven")} /></TabsContent>
          <TabsContent value="parkhaven"><ParkhavenTab /></TabsContent>
          <TabsContent value="compensatie"><CompensatieTab /></TabsContent>
          <TabsContent value="nhv"><NhvTab onOpenParkhaven={() => setActiveTab("parkhaven")} /></TabsContent>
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
