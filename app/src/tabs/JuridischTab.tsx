import { useEffect, useState } from "react";
import { IconCheck, IconXmark, IconMinus, IconClock, IconEye, IconGavel } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { KaartTip } from "@/components/kaart/MeldingenKaart";
import type { Uitkomst, Uitspraak, ZoekFocus } from "@/types";
import { UITKOMST_FILTERS } from "@/model/config";
import { UITSPRAKEN } from "@/model/meldingen";

/* ==========================================================================
   TAB: JURIDISCHE UITSPRAKEN
   ========================================================================== */
const CATEGORIE_LABELS: { key: keyof Uitspraak; label: string }[] = [
  { key: "gebouwenToename", label: "Toename gebouwen" },
  { key: "behoudGroen", label: "Behoud van groen" },
  { key: "toevoegingGroen", label: "Toevoeging van groen" },
];
const UITKOMST_KORT: Record<Uitkomst, string> = {
  wel: "in het gelijk",
  deels: "deels in het gelijk",
  niet: "niet in het gelijk",
  nvt: "geen partij",
};

function UitkomstBadge({ uitkomst }: { uitkomst: Uitkomst }) {
  if (uitkomst === "wel") return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> in het gelijk</Badge>;
  if (uitkomst === "deels") return <Badge className="bg-amber-100 text-amber-800"><IconMinus className="mr-1 h-3 w-3" /> gedeeltelijk in het gelijk</Badge>;
  if (uitkomst === "niet") return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> niet in het gelijk</Badge>;
  return <Badge className="bg-slate-100 text-slate-600"><IconMinus className="mr-1 h-3 w-3" /> geen partij in de zaak</Badge>;
}

export default function JuridischTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
  const [fInstantie, setFInstantie] = useState("alle");
  const [fCategorie, setFCategorie] = useState<string[]>([]);
  const [openUitspraak, setOpenUitspraak] = useState<Uitspraak | null>(null);
  /* Hover/focus-tooltip op de balksegmenten van de tellerkaarten */
  const [barTip, setBarTip] = useState<{ key: "uitkomstBurgers" | "uitkomstOntwikkelaar"; id: string; x: number; y: number } | null>(null);

  /* Zoekresultaat uit de globale zoekbalk openen (detailvenster tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "uitspraak") {
      const u = UITSPRAKEN.find((x) => x.id === focus.id);
      if (u) setOpenUitspraak(u);
      onFocusHandled();
    }
  }, [focus]);

  const gefilterd = UITSPRAKEN
    .filter((u) => fInstantie === "alle" || u.instantie === fInstantie)
    .filter((u) =>
      fCategorie.every((c) =>
        c === "burgersGelijk"
          ? u.uitkomstBurgers === "wel" || u.uitkomstBurgers === "deels"
          : c === "ontwikkelaarGelijk"
          ? u.uitkomstOntwikkelaar === "wel" || u.uitkomstOntwikkelaar === "deels"
          : u[c as keyof Uitspraak] === true
      )
    )
    .sort((a, b) => (a.datum.split("-").reverse().join("") < b.datum.split("-").reverse().join("") ? 1 : -1));

  const toggleCategorie = (c: string) =>
    setFCategorie((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  const instanties: Uitspraak["instantie"][] = ["Raad van State", "Rechtbank", "Hoge Raad", "EHRM"];

  return (
    <div className="space-y-5">
      {/* Tellers: in het gelijk of niet, per partijgroep */}
      <div className="grid gap-4 lg:grid-cols-2">
        {([["uitkomstBurgers", "Burgers, stichtingen & verenigingen"], ["uitkomstOntwikkelaar", "Projectontwikkelaars"]] as const).map(([key, titel]) => {
          const partij = UITSPRAKEN.filter((u) => u[key] !== "nvt");
          const wel = partij.filter((u) => u[key] === "wel").length;
          const deels = partij.filter((u) => u[key] === "deels").length;
          const niet = partij.filter((u) => u[key] === "niet").length;
          const volgorde: Record<Uitkomst, number> = { wel: 0, deels: 1, niet: 2, nvt: 3 };
          const perZaak = [...partij].sort((a, b) =>
            volgorde[a[key]] - volgorde[b[key]] ||
            (a.datum.split("-").reverse().join("") < b.datum.split("-").reverse().join("") ? 1 : -1)
          );
          return (
            <Card key={key} className="p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <div className="text-sm font-bold text-slate-800">{titel}</div>
                <div className="text-xs font-medium text-slate-500">{partij.length} zaken als partij</div>
              </div>
              <div
                className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-200"
                role="group"
                aria-label={`${titel}: per segment één zaak; hover of focus toont de zaak en de uitkomst.`}
              >
                {perZaak.map((u) => (
                  <div
                    key={u.id}
                    role="img"
                    tabIndex={0}
                    aria-label={`${u.titel}: ${UITKOMST_KORT[u[key]]}.`}
                    onMouseEnter={(e) => setBarTip({ key, id: u.id, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setBarTip({ key, id: u.id, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setBarTip(null)}
                    onFocus={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setBarTip({ key, id: u.id, x: r.left, y: r.top });
                    }}
                    onBlur={() => setBarTip(null)}
                    onClick={() => setOpenUitspraak(u)}
                    className={`h-3 ${u[key] === "wel" ? "bg-emerald-600" : u[key] === "deels" ? "bg-amber-500" : "bg-red-500"}`}
                    style={{ width: `${100 / Math.max(perZaak.length, 1)}%`, cursor: "pointer", borderRight: "1px solid rgba(255,255,255,0.55)" }}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-3 w-3" /> {wel} in het gelijk</span>
                <span className="inline-flex items-center gap-1 text-amber-800"><IconMinus className="h-3 w-3" /> {deels} gedeeltelijk</span>
                <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-3 w-3" /> {niet} niet in het gelijk</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Lopende procedure van Stichting Rotterdam Natuurlijk! (nog geen gepubliceerde uitspraak) */}
      <Card className="border border-amber-300 bg-amber-50 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-800"><IconClock className="h-4 w-4" /> Lopende procedure: beroep tegen de kapvergunning Parkhaven 19</div>
        <p className="mt-2 text-sm leading-relaxed text-amber-900">
          Stichting Rotterdam Natuurlijk! voert bezwaar en beroep tegen de kapvergunning voor 159 bomen en 550 m² bosplantsoen bij Parkhaven 19. Op 7 oktober 2026 stopte de kap halverwege omdat het bezwaar nog liep; op 16 oktober 2026 verklaarde het college het bezwaar ongegrond en wees de voorzieningenrechter het verzoek om schorsing mondeling af. Begin november 2026 is de kap desondanks grotendeels uitgevoerd. De stichting heeft hoger beroep ingesteld bij de Raad van State en opnieuw een voorlopige voorziening aangevraagd; zodra daarvan uitspraken verschijnen, worden die hier als zaken opgenomen.
          <span className="mt-2 block text-xs font-medium text-amber-800">Status 19 november 2026, nog geen gepubliceerde uitspraak. Bron: OPEN Rotterdam en rotterdamnatuurlijk.nl.</span>
        </p>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-2">
          {["alle", ...instanties].map((i) => (
            <button
              key={i}
              onClick={() => setFInstantie(i)}
              aria-pressed={fInstantie === i}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                fInstantie === i ? "bg-emerald-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {i === "alle" ? "Alle instanties" : i}
            </button>
          ))}
        </div>
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <div className="flex flex-wrap gap-2">
          {[...UITKOMST_FILTERS, ...CATEGORIE_LABELS].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => toggleCategorie(key)}
              aria-pressed={fCategorie.includes(key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                fCategorie.includes(key) ? "bg-slate-800 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {fCategorie.includes(key) && <IconCheck className="h-3 w-3" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Lijst */}
      <div className="grid gap-4 lg:grid-cols-2">
        {gefilterd.map((u) => (
          <Card key={u.id} className="transition-shadow hover:shadow-md">
            <CardContent className="pt-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge className="bg-slate-800 text-white">{u.instantie}</Badge>
                <span className="text-xs text-slate-500">{u.datum}</span>
              </div>
              <h3 className="mb-1 text-base font-semibold leading-snug text-slate-900">{u.titel}</h3>
              <p className="mb-3 line-clamp-2 text-sm text-slate-600">{u.samenvatting}</p>
              <div className="flex flex-wrap gap-1.5">
                {u.uitkomstBurgers !== "nvt" && <Badge variant="outline" className="text-[11px]">Burgers: {UITKOMST_KORT[u.uitkomstBurgers]}</Badge>}
                {u.uitkomstOntwikkelaar !== "nvt" && <Badge variant="outline" className="text-[11px]">Ontwikkelaar: {UITKOMST_KORT[u.uitkomstOntwikkelaar]}</Badge>}
                {CATEGORIE_LABELS.filter(({ key }) => u[key] === true).map(({ key, label }) => (
                  <Badge key={key} variant="outline" className="text-[11px]">{label}</Badge>
                ))}
              </div>
              <button
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                onClick={() => setOpenUitspraak(u)}
              >
                <IconEye className="h-4 w-4" /> Volledige uitspraak
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
      {gefilterd.length === 0 && (
        <Card><CardContent className="py-10 text-center text-slate-500">Geen uitspraken gevonden met deze filters.</CardContent></Card>
      )}

      <Dialog open={openUitspraak !== null} onOpenChange={(o) => !o && setOpenUitspraak(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          {openUitspraak && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge className="bg-slate-800 text-white">{openUitspraak.instantie}</Badge>
                  <span className="text-xs text-slate-500">{openUitspraak.datum}</span>
                  <Badge variant="outline">{openUitspraak.zaaknummer}</Badge>
                </div>
                <DialogTitle className="text-left text-xl leading-snug">{openUitspraak.titel}</DialogTitle>
              </DialogHeader>
              <p className="text-sm leading-relaxed text-slate-700">{openUitspraak.samenvatting}</p>
              <div>
                <h4 className="mb-2 text-sm font-bold text-slate-700">Uitkomst per categorie</h4>
                <ul className="space-y-2">
                  <li className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className="text-slate-700">Burgers, stichtingen & verenigingen</span>
                    <UitkomstBadge uitkomst={openUitspraak.uitkomstBurgers} />
                  </li>
                  <li className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className="text-slate-700">Projectontwikkelaars</span>
                    <UitkomstBadge uitkomst={openUitspraak.uitkomstOntwikkelaar} />
                  </li>
                  {CATEGORIE_LABELS.map(({ key, label }) => {
                    const val = openUitspraak[key];
                    return (
                      <li key={key} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                        <span className="text-slate-700">{label}</span>
                        {val === true
                          ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><IconCheck className="h-4 w-4" /> Ja</span>
                          : <span className="inline-flex items-center gap-1 font-semibold text-slate-500"><IconXmark className="h-4 w-4" /> Nee</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <a
                href={openUitspraak.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-900"
              >
                <IconGavel className="h-4 w-4" /> Bekijk bron en volledige tekst
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Hover/focus-tooltip bij de balksegmenten van de tellerkaarten */}
      {barTip && (() => {
        const u = UITSPRAKEN.find((x) => x.id === barTip.id);
        if (!u) return null;
        const kort = UITKOMST_KORT[u[barTip.key]];
        const kleur = u[barTip.key] === "wel" ? "text-emerald-700" : u[barTip.key] === "deels" ? "text-amber-800" : "text-red-700";
        return (
          <KaartTip x={barTip.x} y={barTip.y}>
            <p className="font-bold text-slate-800">{u.titel}</p>
            <p className="mt-1">{u.instantie} · {u.datum}</p>
            <p className="mt-1">{u.zaaknummer}</p>
            <p className="mt-1">
              {barTip.key === "uitkomstBurgers" ? "Burgers, stichtingen & verenigingen" : "Projectontwikkelaars"}:{" "}
              <span className={`font-bold ${kleur}`}>{kort}</span>
            </p>
            <p className="mt-1 text-slate-500">Klik voor de volledige samenvatting.</p>
          </KaartTip>
        );
      })()}
    </div>
  );
}
