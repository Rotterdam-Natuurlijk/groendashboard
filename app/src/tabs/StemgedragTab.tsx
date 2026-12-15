import { useEffect, useMemo, useState } from "react";
import { IconCheck, IconXmark, IconMinus, IconClock, IconEye } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClickTooltip, NhBadge, StemIcon } from "@/components/common";
import type { Lid, Stem, Voorstel, ZoekFocus } from "@/types";
import { RAADSPERIODES } from "@/model/config";
import { Raads } from "@/model/raads";
import { LEDEN, partijOp, lidHadPartij } from "@/model/leden";
import { VOORSTELLEN, rnRelevant } from "@/model/voorstellen";
import { PARTIJKLEUR } from "@/model/meldingen";
import { RAADS_GELADEN } from "@/model/leden";
import VoorstelUitgebreid from "./VoorstelUitgebreid";
import LidProfiel from "./LidProfiel";

/* ==========================================================================
   TAB: STEMGEDRAG — voorstellen, moties en stemmen uit de gemeenteraad
   ========================================================================== */
export default function StemgedragTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
  const { voteOf, stemmenTelling, raadsperiodeVan, fmtDatum } = Raads;
  const onderwerpen = ["Rotterdam Natuurlijk!", ...Array.from(new Set(VOORSTELLEN.map((v) => v.onderwerp))).sort()];
  const partijen = Object.keys(PARTIJKLEUR);
  const jaren = Array.from(new Set(VOORSTELLEN.map((v) => v.datum.slice(0, 4)))).sort().reverse();
  const [fOnderwerp, setFOnderwerp] = useState("alle");
  const [fPartij, setFPartij] = useState("alle");
  const [fLid, setFLid] = useState("alle");
  const [fStem, setFStem] = useState("alle");
  const [fNhv, setFNhv] = useState("alle");
  const [fJaar, setFJaar] = useState("alle");
  const [fPeriode, setFPeriode] = useState<string[]>([]);
  const [fVan, setFVan] = useState("");
  const [fTot, setFTot] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [openLid, setOpenLid] = useState<Lid | null>(null);
  const [limiet, setLimiet] = useState(60);

  /* Bij het aanpassen van filters terug naar de eerste pagina */
  useEffect(() => { setLimiet(60); }, [fOnderwerp, fPartij, fLid, fStem, fNhv, fJaar, fPeriode, fVan, fTot]);

  /* Zoekresultaat uit de globale zoekbalk openen (filter reset, detail tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "lid") {
      const lid = LEDEN.find((l) => l.id === focus.id);
      if (lid) setOpenLid(lid);
      onFocusHandled();
    } else if (focus.soort === "voorstel") {
      setFOnderwerp("alle");
      setFPartij("alle");
      setFLid("alle");
      setFStem("alle");
      setFNhv("alle");
      setFJaar("alle");
      setFPeriode([]);
      setFVan("");
      setFTot("");
      setOpenId(focus.id);
      onFocusHandled();
    }
  }, [focus]);

  const gefilterd = useMemo(() => {
    return [...VOORSTELLEN]
      .sort((a, b) => (a.datum < b.datum ? 1 : -1))
      .filter((v) => {
        if (fOnderwerp !== "alle" && (fOnderwerp === "Rotterdam Natuurlijk!" ? !rnRelevant(v) : v.onderwerp !== fOnderwerp)) return false;
        if (fNhv !== "alle" && v.nhv.status !== fNhv) return false;
        if (fPeriode.length > 0 && !fPeriode.includes(raadsperiodeVan(v.datum))) return false;
        if (fJaar !== "alle" && !v.datum.startsWith(fJaar)) return false;
        if (fVan && v.datum < fVan) return false;
        if (fTot && v.datum > fTot) return false;
        if (fLid !== "alle") {
          const lid = LEDEN.find((l) => l.id === fLid);
          if (!lid || voteOf(lid, v) !== (fStem === "alle" ? voteOf(lid, v) : fStem)) return false;
        } else if (fPartij !== "alle") {
          const stem = fStem === "alle" ? null : (fStem as Stem);
          const partijStemt = LEDEN.filter((l) => partijOp(l, v.datum) === fPartij).some((l) => voteOf(l, v) !== "afwezig" && (stem === null || voteOf(l, v) === stem));
          if (!partijStemt) return false;
        }
        return true;
      });
  }, [fOnderwerp, fPartij, fLid, fStem, fNhv, fJaar, fPeriode, fVan, fTot]);

  /* Partijanalyse: hoe vaak stemde een partij tegen groen-positieve en voor
     groen-negatieve voorstellen, en hoe fractieleden in lijn stemmen */
  const analyse = useMemo(() => {
    if (fPartij === "alle") return null;
    const partij = fPartij;
    const metStem = VOORSTELLEN.filter((v) => v.stemverdelingBekend && v.partijStandpunt[partij]);
    const tegenGroenPositief = metStem.filter((v) => v.partijStandpunt[partij] === "tegen" && v.nhv.status === "conform");
    const voorGroenNegatief = metStem.filter((v) => v.partijStandpunt[partij] === "voor" && v.nhv.status === "strijdig");
    const fractie = LEDEN.filter((l) => lidHadPartij(l, partij) && l.rol === "raadslid");
    let inLijn = 0, totaal = 0;
    fractie.forEach((l) => {
      VOORSTELLEN.forEach((v) => {
        const s = voteOf(l, v);
        if (s === "afwezig") return;
        const ps = v.stemmen ? v.partijStandpunt[partijOp(l, v.datum)] : l.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(l, v.datum)];
        if (ps && ps !== "afwezig") { totaal++; if (s === ps) inLijn++; }
      });
    });
    return { partij, metStem, tegenGroenPositief, voorGroenNegatief, fractie, inLijn, totaal };
  }, [fPartij]);

  /* Stemgedrag per partij over het filterresultaat, met de mate waarin
     fractieleden in lijn stemmen met het partijstandpunt (fractielijn) */
  const partijStemmen = useMemo(() => {
    const metStem = gefilterd.filter((v) => v.stemmen);
    return partijen.map((p) => {
      const fractie = LEDEN.filter((l) => lidHadPartij(l, p) && l.rol === "raadslid");
      let voor = 0, tegen = 0, inLijn = 0, totaal = 0;
      metStem.forEach((v) => {
        if (v.partijStandpunt[p] === "voor") voor++;
        else if (v.partijStandpunt[p] === "tegen") tegen++;
        fractie.forEach((l) => {
          const s = voteOf(l, v);
          const ps = v.partijStandpunt[p];
          if (s !== "afwezig" && ps && ps !== "afwezig") { totaal++; if (s === ps) inLijn++; }
        });
      });
      return { partij: p, voor, tegen, inLijn, totaal, pct: totaal > 0 ? Math.round((100 * inLijn) / totaal) : null };
    }).filter((x) => x.voor + x.tegen > 0).sort((a, b) => b.tegen - a.tegen || b.voor - a.voor);
  }, [gefilterd, partijen]);

  const filterChips: { label: string; waarde: string; set: (v: string) => void; opties: string[] }[] = [
    { label: "Onderwerp", waarde: fOnderwerp, set: setFOnderwerp, opties: ["alle", ...onderwerpen] },
    { label: "Partij", waarde: fPartij, set: setFPartij, opties: ["alle", ...partijen] },
    { label: "Stem", waarde: fStem, set: setFStem, opties: ["alle", "voor", "tegen", "onthouding"] },
    { label: "NHV", waarde: fNhv, set: setFNhv, opties: ["alle", "conform", "strijdig", "neutraal"] },
    { label: "Jaar", waarde: fJaar, set: setFJaar, opties: ["alle", ...jaren] },
  ];

  return (
    <div className="space-y-5">
      {/* FILTERS */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {filterChips.map((f) => (
            <div key={f.label}>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">{f.label}</label>
              <Select value={f.waarde} onValueChange={f.set}>
                <SelectTrigger className="bg-white" aria-label={f.label}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {f.opties.map((o) => (
                    <SelectItem key={o} value={o}>{o === "alle" ? "Alle" : o.charAt(0).toUpperCase() + o.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Raadsperiode</label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Raadsperiodes filteren">
              <button
                type="button"
                onClick={() => setFPeriode([])}
                aria-pressed={fPeriode.length === 0}
                className={"rounded-md border px-2.5 py-1.5 text-xs font-semibold " + (fPeriode.length === 0 ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700")}
              >
                Alle periodes
              </button>
              {RAADSPERIODES.map((p) => {
                const aan = fPeriode.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFPeriode((oud) => (oud.includes(p) ? oud.filter((x) => x !== p) : [...oud, p]))}
                    aria-pressed={aan}
                    className={"rounded-md border px-2.5 py-1.5 text-xs font-semibold " + (aan ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700")}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
            {fPeriode.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">{fPeriode.length} raadsperiode{fPeriode.length === 1 ? "" : "s"} geselecteerd</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Raadslid / wethouder</label>
            <Select value={fLid} onValueChange={setFLid}>
              <SelectTrigger className="bg-white" aria-label="Raadslid of wethouder">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="alle">Alle</SelectItem>
                {LEDEN.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.naam} ({l.partij})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="filter-van" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Van datum</label>
            <Input id="filter-van" type="date" className="bg-white" value={fVan} onChange={(e) => setFVan(e.target.value)} />
          </div>
          <div>
            <label htmlFor="filter-tot" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Tot datum</label>
            <Input id="filter-tot" type="date" className="bg-white" value={fTot} onChange={(e) => setFTot(e.target.value)} />
          </div>
          {fOnderwerp === "Rotterdam Natuurlijk!" && (
            <p className="sm:col-span-2 lg:col-span-4 text-xs text-slate-500">
              Alleen voorstellen die te maken hebben met de doelstellingen en statuten van Stichting Rotterdam Natuurlijk!: ruimte voor water en natuur, openbaar groen, bomen en parken, volkstuinen, recreatie en luchtkwaliteit (bron: rotterdamnatuurlijk.nl/doel-van-de-stichting). {VOORSTELLEN.filter(rnRelevant).length} van de {VOORSTELLEN.length} voorstellen vallen onder dit onderwerp.
            </p>
          )}
        </CardContent>
      </Card>

      {/* STEMMEN OVERZICHT: stemgedrag per partij */}
        <Card className="p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <div className="text-sm font-bold text-slate-800">Hoe stemden de partijen?</div>
            <div className="text-xs font-medium text-slate-500">{partijStemmen.length} {partijStemmen.length === 1 ? "partij" : "partijen"} met stempositie</div>
          </div>
          <p className="mt-1 text-xs text-slate-500">Groen is vóór, rood is tegen.</p>
          <div className="mt-3 space-y-2">
            {partijStemmen.map((x) => (
              <div key={x.partij} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PARTIJKLEUR[x.partij] }} aria-hidden />
                <span className="w-32 shrink-0 truncate text-xs font-semibold text-slate-800">{x.partij}</span>
                <div className="flex h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200" role="meter" aria-label={`${x.partij}: ${x.voor} keer voor, ${x.tegen} keer tegen gestemd.`}>
                  <div className="h-2.5 bg-emerald-600" style={{ width: `${x.voor + x.tegen > 0 ? (100 * x.voor) / (x.voor + x.tegen) : 0}%` }} />
                  <div className="h-2.5 bg-red-500" style={{ width: `${x.voor + x.tegen > 0 ? (100 * x.tegen) / (x.voor + x.tegen) : 0}%` }} />
                </div>
                <span className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{x.voor} voor · {x.tegen} tegen</span>
              </div>
            ))}
          </div>
        </Card>

      {/* PARTIJANALYSE: zichtbaar zodra op een partij is gefilterd */}
      {analyse && (
        <Card className="p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[analyse.partij] }} />
              Partijanalyse: {analyse.partij}
            </div>
            <div className="text-xs font-medium text-slate-500">
              {analyse.metStem.length} {analyse.metStem.length === 1 ? "voorstel" : "voorstellen"} met gepubliceerde stemverdeling
            </div>
          </div>
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Tegen gestemd op groen-positieve voorstellen</p>
                  <p>Voorstellen die positief zijn voor groen, bomen en de doelen van de Natuurherstelverordening (NHV: conform), maar waar {analyse.partij} tegen stemde.</p>
                  {analyse.tegenGroenPositief.length === 0 ? (
                    <p className="text-slate-500">Geen van de voorstellen met bekende stemverdeling.</p>
                  ) : (
                    analyse.tegenGroenPositief.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span> <span className="text-slate-500">({v.datum})</span></p>
                    ))
                  )}
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Tegen op groen-positieve voorstellen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{analyse.tegenGroenPositief.length}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">voorstellen die conform groen, bomen en NHV zijn</div>
                <button
                  className="mt-2 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  onClick={() => { setFStem("tegen"); setFNhv("conform"); }}
                >
                  <IconEye className="h-3.5 w-3.5" /> Bekijk voorstellen
                </button>
              </div>
            </ClickTooltip>
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Voor gestemd op groen-negatieve voorstellen</p>
                  <p>Voorstellen die een negatief effect hebben op groen, bomen en de NHV-doelen (NHV: strijdig) en die bouwen en stedelijke gebiedsontwikkeling bevorderen, maar waar {analyse.partij} voor stemde.</p>
                  {analyse.voorGroenNegatief.length === 0 ? (
                    <p className="text-slate-500">Geen van de voorstellen met bekende stemverdeling.</p>
                  ) : (
                    analyse.voorGroenNegatief.map((v) => (
                      <p key={v.id} className="text-slate-700"><span className="font-semibold">{v.titel}</span> <span className="text-slate-500">({v.datum})</span></p>
                    ))
                  )}
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Voor op groen-negatieve voorstellen</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-red-600">{analyse.voorGroenNegatief.length}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">strijdig met groen, bomen en NHV, wel bouw en verdichting</div>
                <button
                  className="mt-2 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  onClick={() => { setFStem("voor"); setFNhv("strijdig"); }}
                >
                  <IconEye className="h-3.5 w-3.5" /> Bekijk voorstellen
                </button>
              </div>
            </ClickTooltip>
            <ClickTooltip
              placement="bottom"
              inhoud={
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">Gestemd volgens het partijstandpunt</p>
                  {analyse.totaal === 0 ? (
                    <p className="text-slate-500">Van deze partij zijn in dit dashboard nog geen individuele stemmen gepubliceerd in het officiële raadsverslag.</p>
                  ) : (
                    <p>{analyse.inLijn} van {analyse.totaal} bekende stemmen van de raadsfractie waren in lijn met het officiële partijstandpunt.</p>
                  )}
                  <p className="text-slate-500">Per stem is dit ook zichtbaar in de details van elk voorstel, in de kolom partijlijn.</p>
                </div>
              }
            >
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">In lijn met het partijstandpunt</div>
                <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-800">
                  {analyse.totaal === 0 ? <span className="text-slate-400">n.v.t.</span> : `${analyse.inLijn}/${analyse.totaal}`}
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  {analyse.totaal === 0
                    ? "nog geen individuele stemmen bekend"
                    : `${Math.round((analyse.inLijn / analyse.totaal) * 100)}% van de bekende fractiestemmen`}
                </div>
              </div>
            </ClickTooltip>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-slate-500">{gefilterd.length} {gefilterd.length === 1 ? "voorstel" : "voorstellen"} · klik op een kaart voor een toelichting, of op Details voor alle stemmen en standpunten</p>
        {(fOnderwerp !== "alle" || fPartij !== "alle" || fLid !== "alle" || fStem !== "alle" || fNhv !== "alle" || fJaar !== "alle" || fVan !== "" || fTot !== "") && (
          <button
            className="rounded-md px-3 py-1.5 text-sm font-medium text-emerald-700 underline-offset-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            onClick={() => { setFOnderwerp("alle"); setFPartij("alle"); setFLid("alle"); setFStem("alle"); setFNhv("alle"); setFJaar("alle"); setFVan(""); setFTot(""); }}
          >
            Filters wissen
          </button>
        )}
      </div>
      <p className="px-1 text-xs text-slate-400">Bron stemgedrag: OpenBesluitvorming (openbare iBabs-gegevens) · alle moties sinds 18 maart 2026 plus groenmoties sinds 2022 · dagelijks ververst om 08:00 · laatst geladen: {RAADS_GELADEN}</p>

      {/* VOORSTELLEN */}
      <div className="grid gap-4 lg:grid-cols-2">
        {gefilterd.slice(0, limiet).map((v) => {
          const t = stemmenTelling(v);
          const totaal = t.voor + t.tegen + t.onthouding + t.afwezig;
          const open = openId === v.id;
          return (
            <ClickTooltip
              key={v.id}
              placement="top"
              className={open ? "lg:col-span-2" : ""}
              inhoud={
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-slate-800">{v.titel}</p>
                  {v.stemverdelingBekend ? (
                    <p>Uitslag: <strong>{t.voor} voor</strong> · {t.tegen} tegen · {t.onthouding} onthouding → <strong>{t.aangenomen === null ? "uitslag volgt" : t.aangenomen ? "aangenomen" : "verworpen"}</strong>.</p>
                  ) : (
                    <p>Uitslag: <strong>{v.uitslag}</strong> — stemverdeling volgt na publicatie raadsverslag.</p>
                  )}
                  {v.rn ? (
                    <p>Rotterdam Natuurlijk!: <StemIcon stem={v.rn} withLabel /></p>
                  ) : (
                    <p>Standpunt Rotterdam Natuurlijk!: nog niet gepubliceerd</p>
                  )}
                  <p>NHV: {v.nhv.status} — {v.nhv.bepaling}.</p>
                  <button
                    className="mt-1 inline-flex items-center gap-1.5 rounded-md font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={(e) => { e.stopPropagation(); setOpenId(v.id); }}
                  >
                    <IconEye className="h-3.5 w-3.5" /> Alle details openen
                  </button>
                </div>
              }
            >
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="pb-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{v.onderwerp}</Badge>
                  <NhBadge status={v.nhv.status} />
                  {t.aangenomen === null ? (
                    <Badge className="bg-slate-100 text-slate-700">Uitslag volgt</Badge>
                  ) : (
                    <Badge className={t.aangenomen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}>
                      {t.aangenomen ? "Aangenomen" : "Verworpen"}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-base leading-snug">{v.titel}</CardTitle>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <IconClock className="h-3.5 w-3.5" /> {fmtDatum(v.datum)} · Vergadering gemeenteraad
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {v.stemverdelingBekend ? (
                  <div className="flex h-6 w-full overflow-hidden rounded-full" role="img" aria-label={`${t.voor} voor, ${t.tegen} tegen, ${t.onthouding} onthouding`}>
                    <div className="flex items-center justify-center bg-emerald-500 text-[11px] font-bold text-white" style={{ width: `${(t.voor / totaal) * 100}%` }}>{t.voor}</div>
                    <div className="flex items-center justify-center bg-red-500 text-[11px] font-bold text-white" style={{ width: `${(t.tegen / totaal) * 100}%` }}>{t.tegen}</div>
                    <div className="flex items-center justify-center bg-amber-400 text-[11px] font-bold text-slate-900" style={{ width: `${(t.onthouding / totaal) * 100}%` }}>{t.onthouding}</div>
                    <div className="bg-slate-300" style={{ width: `${(t.afwezig / totaal) * 100}%` }} />
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">Uitslag: <strong>{v.uitslag}</strong> — stemverdeling per partij volgt na publicatie van het officiële raadsverslag.</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  {v.stemverdelingBekend && (
                    <div className="flex gap-3">
                      <span className="inline-flex items-center gap-1"><IconCheck className="h-3.5 w-3.5 text-emerald-600" /> {t.voor} voor</span>
                      <span className="inline-flex items-center gap-1"><IconXmark className="h-3.5 w-3.5 text-red-600" /> {t.tegen} tegen</span>
                      <span className="inline-flex items-center gap-1"><IconMinus className="h-3.5 w-3.5 text-amber-600" /> {t.onthouding} onthouding</span>
                    </div>
                  )}
                  <button
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700 underline-offset-2 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : v.id); }}
                    aria-expanded={open}
                  >
                    <IconEye className="h-4 w-4" /> {open ? "Inklappen" : "Details"}
                  </button>
                </div>
                {open && (
                  <div
                    className="mt-4 space-y-5 border-t border-slate-100 pt-4"
                    style={{ animation: "dashOpen 0.3s ease-out" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <VoorstelUitgebreid v={v} onOpenLid={(l) => setOpenLid(l)} />
                  </div>
                )}
              </CardContent>
            </Card>
            </ClickTooltip>
          );
        })}
      </div>
      {gefilterd.length > limiet && (
        <div className="flex justify-center">
          <button
            className="rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            onClick={() => setLimiet((x) => x + 60)}
          >
            Toon meer ({gefilterd.length - limiet} van {gefilterd.length} voorstellen nog niet zichtbaar)
          </button>
        </div>
      )}
      {gefilterd.length === 0 && (
        <Card><CardContent className="py-10 text-center text-slate-500">Geen voorstellen gevonden met deze filters.</CardContent></Card>
      )}

      {/* DETAIL: LID */}
      <Dialog open={openLid !== null} onOpenChange={(o) => !o && setOpenLid(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          {openLid && <LidProfiel lid={openLid} onOpenVoorstel={(v) => { setOpenLid(null); setFOnderwerp("alle"); setFPartij("alle"); setFLid("alle"); setFStem("alle"); setFNhv("alle"); setFJaar("alle"); setFVan(""); setFTot(""); setOpenId(v.id); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
