import { IconLeaf, IconClock, IconCheck, IconEye } from "@/lib/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LAATST_BIJGEWERKT } from "@/model/config";

/* ==========================================================================
   TAB: OVER HET DASHBOARD
   ========================================================================== */
export default function OverTab({ onEmbed }: { onEmbed: () => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconLeaf className="h-5 w-5 text-emerald-700" /> Doel van dit dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <p>Dit dashboard laat zien hoe de Rotterdamse gemeenteraad en het college van burgemeester en wethouders stemmen over voorstellen met invloed op groen, bomen en ruimtelijke ontwikkeling, en of dat stemgedrag overeenkomt met de partijstandpunten, de standpunten van Stichting Rotterdam Natuurlijk! en de doelen van de Natuurherstelverordening (NHV).</p>
          <p className="text-slate-600">Het dashboard is bedoeld voor burgers: het hoofdniveau is visueel en scanbaar; details zijn opvraagbaar via klik.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconClock className="h-5 w-5 text-emerald-700" /> Data &amp; actualisering</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
            <span className="font-semibold">Laatst bijgewerkt: {LAATST_BIJGEWERKT}.</span> De data ververst dagelijks om 08:00 uur (Nederlandse tijd).
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-slate-600">
            <li>Focus: de laatste twee raadsperioden (2022–2026 en 2026–2030). Alle raadsvoorstellen worden opgenomen, niet alleen groengerelateerde; filter op onderwerp en raadsperiode kan in het dashboard.</li>
            <li>Stemgedrag: alle moties en amendementen sinds 18 maart 2026 en groengerelateerde moties sinds 2022, automatisch geladen uit OpenBesluitvorming (openbare iBabs-gegevens van de gemeente Rotterdam; individuele stemmen gepubliceerd sinds 25 januari 2022).</li>
            <li>Elk voorstel vermeldt zijn bron en datum. Wethouders hebben in de raad geen stemrecht; hun eerdere stemmen als raadslid zijn wél opgenomen.</li>
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconCheck className="h-5 w-5 text-emerald-700" /> Toegankelijkheid</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Kleuren voor/tegen/onthouding zijn altijd gecombineerd met iconen en labels.</li>
            <li>Volledige toetsenbordnavigatie: wijken op de kaart, filters en dialogen bedien je met Tab, Enter en Escape.</li>
            <li>Zinvolle aria-labels op kaarten, grafieken en knoppen; kleurcontrast volgens WCAG-richtlijnen.</li>
            <li>Responsive: werkt op mobiel en desktop.</li>
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconEye className="h-5 w-5 text-emerald-700" /> Op je eigen website plaatsen</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <p>Het dashboard is een zelfstandig component: inbedbaar als iframe of React-component, met configureerbare kleuren en afmetingen.</p>
          <button
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
            onClick={onEmbed}
          >
            <IconEye className="h-3.5 w-3.5" /> Embed-instructies bekijken
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
