
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  IconCheck,
  IconXmark,
  IconMinus,
  IconLeaf,
  IconGavel,
  IconMapPin,
  IconApartmentBuilding,
  IconUsers2,
  IconClock,
  IconArrowTrendUp,
  IconArrowTrendDown,
  IconChart,
  IconEye,
  IconMagnifier,
} from "nucleo-sharp";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";

/* ==========================================================================
   CONFIG — kleuren en afmetingen configureerbaar voor embedding
   ========================================================================== */
/* Kleurenschema: primair groen green-700, tekst slate, achtergrond #f8faf7,
   tegen red-600; configureerbaar voor embedding. */
const THEME = {
  primair: "#15803d",
  primairZacht: "#dcfce7",
  voor: "#16a34a",
  tegen: "#dc2626",
  onthouding: "#d97706",
  afwezig: "#94a3b8",
  bg: "#f8faf7",
};

const LAATST_BIJGEWERKT = "16 november 2026, 08:00 uur";

/* ==========================================================================
   ECHTE DATA. Stemgedrag: OpenBesluitvorming (Woozi, openbare iBabs-data van
   de gemeente Rotterdam). Raadsperioden 2022-2026 en 2026-2030 (verkiezing
   18 maart 2026, 45 zetels). Zetels en coalitie-aanduiding:
   uitslagen.stembureausinrotterdam.nl en RIS. Coalitie sinds juli 2026:
   PRO, D66, VVD, CDA, Volt.
   ========================================================================== */
const PARTIJKLEUR: Record<string, string> = {
  PRO: "#cc3344",
  "Leefbaar Rotterdam": "#e0a200",
  D66: "#0e90b0",
  VVD: "#16437c",
  DENK: "#00a3a3",
  FVD: "#8f1d21",
  CDA: "#349b4b",
  "Partij voor de Dieren": "#2f7d32",
  Volt: "#6f42c1",
  "50PLUS": "#b04a8f",
  ChristenUnie: "#0a7d41",
  SP: "#e2001a",
  BIJ1: "#d9a400",
  GroenLinks: "#46ac2e",
  PvdA: "#c8102e",
  "Groep De Jong": "#8a6d3b",
  "Groep Van der Velden": "#9467bd",
  "Groep Verkoelen": "#17a2b8",
};

const ZETELS: Record<string, number> = {
  PRO: 11,
  "Leefbaar Rotterdam": 11,
  D66: 5,
  VVD: 5,
  DENK: 4,
  FVD: 2,
  CDA: 1,
  "Partij voor de Dieren": 1,
  Volt: 1,
  "50PLUS": 1,
  ChristenUnie: 1,
  SP: 1,
  BIJ1: 1,
};

const COALITIE = ["PRO", "D66", "VVD", "CDA", "Volt"];

const NHV_BRON =
  "https://cobra-groeninzicht.nl/producten/natuurherstelverordening/";
const NHV_KAARTVIEWER = "https://kaartviewers.cobra360.nl/natuurherstelverordening/";
const BOMENSPOTTER = "https://bomenspotter.nl/"; // officiële bomenkaart van de gemeente Rotterdam; login nodig voor meldingen

type Stem = "voor" | "tegen" | "onthouding" | "afwezig";

interface Lid {
  id: string;
  naam: string;
  partij: string;
  rol: "raadslid" | "wethouder";
  portefeuille?: string;
  van?: string;
  tot?: string;
  zetels?: number;
  coalitie?: boolean;
  partijHistorie?: [string, string][];
}

interface Voorstel {
  id: string;
  titel: string;
  datum: string;
  onderwerp: string;
  indieners?: string;
  uitslag: string;
  stemverdelingBekend: boolean;
  partijStandpunt: Record<string, Stem>;
  stemmen?: Record<string, Stem>;
  college?: { standpunt: Stem; toelichting: string };
  rn?: "voor" | "tegen";
  rnMotivatie?: string;
  nhv: {
    status: "conform" | "strijdig" | "neutraal";
    bepaling: string;
    toelichting: string;
  };
  bron: string;
  bronLabel: string;
}

/* ECHTE RAADSDATA. Bron: OpenBesluitvorming / Woozi (publieke iBabs-data,
   hergebruik onder CC0). Bevat alle moties en amendementen sinds 18 maart
   2026 (raadsperiode 2026-2030) en groengerelateerde moties met individuele
   stemmen uit 2022-2026; Rotterdam publiceert individuele stemmen sinds
   25 januari 2022. Opslag per motie: fractiemeerderheid per partij plus
   afwijkingen en afwezigen per raadslid; het dashboard reconstrueert
   hieruit elke individuele stem exact. Partijlabels zijn per lid
   genormaliseerd over de gehele periode. Leden die midden in de
   raadsperiode van partij wisselden dragen een partijHistorie, zodat
   hun stemmen bij de fractie van dát moment horen.
   Laatst geladen: RAADS_GELADEN. */
const RAADS_GELADEN = "19 november 2026";
const RAADS_P=["50PLUS", "BIJ1", "CDA", "ChristenUnie", "D66", "DENK", "FVD", "GroenLinks", "Groep De Jong", "Groep Van der Velden", "Groep Verkoelen", "Leefbaar Rotterdam", "PRO", "Partij voor de Dieren", "PvdA", "SP", "VVD", "Volt"];
const RAADS_L=[["René Segers-Hoogendoorn","CDA","w","2022-03-16","2026-06-25","Zorg, Welzijn en Sociale Basis",1,1],["Chantal Zeegers","D66","w","2026-03-18","2026-06-25","Bouwen en Mobiliteit",1,5],["Joan Nunnely","D66","w","2022-03-16","2026-06-25","Cultuur, Samenleven en taal",1,5],["Astrid Kockelkoren","PRO","w","2022-03-16","2026-06-25","Wonen, NPRZ en dakloosheid",1,11],["Jeroen Postma","PRO","w","2026-03-18","2026-06-25","Jeugdzorg, Onderwijs en Sport",1,11],["Sabine Biesheuvel","PRO","w",null,null,"Klimaat, Circulair en Buitenruimte",1,11],["Diederik van Dommelen","VVD","w","2022-03-16","2026-06-25","Financiën, Organisatie en Grote Projecten",1,5],["Tim Versnel","VVD","w","2026-03-18","2026-06-25","Haven, Economie en Kleine Kernen",1,5],["Luuc Dekkers","Volt","w","2022-03-16","2026-06-25","Digitalisering, Dienstverlening en Europa",1,1],["Sjef Siemons","50PLUS","r","2026-03-18","2026-10-01",null,0,1],["Amara van der Elst","BIJ1","r","2022-03-16","2023-12-21",null,0,2],["M.M. Vlasblom","BIJ1","r","2022-03-16","2024-04-04",null,0,2],["M.S.S. de Jong","BIJ1","r","2022-03-16","2023-06-22",null,0,2],["Marchiano van Campenhout","BIJ1","r","2022-03-16","2025-10-02",null,0,2],["Precious Sadhoe","BIJ1","r","2022-03-16","2026-02-26",null,0,2],["Tikhoe Isaack","BIJ1","r","2026-03-18","2026-11-12",null,0,1],["Ellen Verouden","CDA","r","2026-03-18","2026-11-12",null,1,1],["Gerben van Dijk","ChristenUnie","r","2026-03-18","2026-11-12",null,0,1],["Tjalling Vonk","ChristenUnie","r","2022-03-16","2026-02-26",null,0,1],["Agnes Maassen","D66","r","2022-03-16","2026-11-12",null,1,5],["Eyasu Balcha","D66","r","2022-03-16","2026-02-26",null,1,5],["Fatih Elbay","D66","r","2022-03-16","2025-07-17",null,1,5],["Ingrid van Wifferen","D66","r","2022-03-16","2026-02-26",null,1,5],["Loes Rojer","D66","r","2026-03-18","2026-11-12",null,1,5],["Nicky Kattenbroek","D66","r","2026-03-18","2026-11-12",null,1,5],["Pelle Meurink","D66","r","2026-03-18","2026-10-15",null,1,5],["Tim de Haan","D66","r","2022-03-16","2026-11-12",null,1,5],["Willem van Lanschot","D66","r","2026-03-18","2026-11-12",null,1,5],["Burak Doğan","DENK","r","2026-03-18","2026-11-12",null,0,4],["Elika Rehim Zadeh","DENK","r","2022-03-16","2026-02-26",null,0,4],["Faouzi Achbar","DENK","r","2026-03-18","2026-11-12",null,0,4],["Meriem Laamairi","DENK","r","2026-03-18","2026-11-12",null,0,4],["N.D.Z.R. Mohamed-Hoesein","DENK","r","2022-03-16","2023-07-07",null,0,4],["Naoufal Akhatab","DENK","r","2022-03-16","2026-02-26",null,0,4],["Rashied Dahoe","DENK","r","2022-03-16","2026-02-26",null,0,4],["Serkan Soytekin","DENK","r","2022-03-16","2026-11-12",null,0,4],["T. Kuzu","DENK","r","2022-03-16","2022-12-02",null,0,4],["Ardi Oostdijk","FVD","r","2022-03-16","2026-02-26",null,0,1],["Daan Hamhuis","FVD","r","2026-03-18","2026-11-12",null,0,2],["Nic Redelinghuys","FVD","r","2026-03-18","2026-11-12",null,0,2],["Judith Bokhove","GroenLinks","r","2022-03-16","2025-06-05",null,0,2],["Larissa Vlieger","GroenLinks","r","2022-03-16","2026-02-26",null,0,2],["Michantely de Jong","Groep De Jong","r","2022-03-16","2026-02-26",null,0,1],["Ruud van der Velden","Groep Van der Velden","r","2022-03-16","2026-02-26",null,0,2,"2022-03-16:Partij voor de Dieren|2026-02-25:Groep Van der Velden"],["Sabrina van de Peppel","Groep Van der Velden","r","2022-03-16","2026-02-26",null,0,2,"2022-03-16:Partij voor de Dieren|2026-02-25:Groep Van der Velden"],["Ellen Verkoelen","Groep Verkoelen","r","2022-03-16","2026-02-26",null,0,1,"2022-03-16:50PLUS|2026-02-25:Groep Verkoelen"],["Bart van Drunen","Leefbaar Rotterdam","r","2022-03-16","2024-06-13",null,1,10],["Benvenido van Schaik","Leefbaar Rotterdam","r","2022-03-16","2026-02-26",null,1,10],["Caroline Aafjes-van Aalst","Leefbaar Rotterdam","r","2022-03-16","2026-02-26",null,1,10],["David Monge Vega","Leefbaar Rotterdam","r","2026-03-18","2026-11-12",null,0,11],["Geert Koster","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Gerben Vreugdenhil","Leefbaar Rotterdam","r","2022-03-16","2026-02-26",null,1,10],["Ilse van der Meer","Leefbaar Rotterdam","r","2026-03-18","2026-11-12",null,0,11],["Iman Pieter van Duin","Leefbaar Rotterdam","r","2026-03-18","2026-11-12",null,0,11],["Ingrid Coenradie","Leefbaar Rotterdam","r","2022-03-16","2024-06-13",null,1,10],["Joey de Waard","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Manon van Dijk","Leefbaar Rotterdam","r","2026-03-18","2026-11-12",null,0,11],["Manuel Crielaard","Leefbaar Rotterdam","r","2022-03-16","2026-02-26",null,1,10],["Marcel Verhoef","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Ronald Buijt","Leefbaar Rotterdam","r","2026-03-18","2026-11-12",null,0,11],["Sebastiaan Bonte","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Simon Ceulemans","Leefbaar Rotterdam","r","2022-03-16","2025-12-04",null,1,10],["Thomas Roskam","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Vanessa Bruin","Leefbaar Rotterdam","r","2022-03-16","2026-11-12",null,1,11],["Amy de Bruijn","PRO","r","2022-03-16","2026-10-01",null,0,11],["Jelle Jaspar","PRO","r","2026-03-18","2026-11-12",null,1,11],["Josephine Baán","PRO","r","2026-03-18","2026-11-12",null,1,11],["Kevin van Eikeren","PRO","r","2026-03-18","2026-11-12",null,1,11],["Marvin Biljoen","PRO","r","2022-03-16","2026-11-12",null,0,11],["Mina Morkoç","PRO","r","2022-03-16","2026-11-12",null,0,11],["Nadir Baali","PRO","r","2026-03-18","2026-11-12",null,1,11],["Pieter Boshuizen","PRO","r","2026-03-18","2026-11-12",null,1,11],["Quen van Meer","PRO","r","2026-03-18","2026-11-12",null,1,11],["Sarah Reitema","PRO","r","2022-03-16","2026-11-12",null,0,11],["Stephan Leewis","PRO","r","2022-03-16","2026-11-12",null,0,11],["Ömer Kaya","PRO","r","2026-03-18","2026-11-12",null,1,11],["Pinar Coşkun","Partij voor de Dieren","r","2026-03-18","2026-11-12",null,0,1],["Co Engberts","PvdA","r","2022-03-16","2025-05-15",null,0,3],["Dennis Tak","PvdA","r","2022-03-16","2025-07-17",null,0,3],["Duygu Yildirim","PvdA","r","2022-03-16","2026-02-26",null,0,3],["Merel Vogelaar","PvdA","r","2022-03-16","2025-10-02",null,0,3],["N. Balwantsingh","PvdA","r","2022-03-16","2022-12-16",null,0,3],["Richard Moti","PvdA","r","2022-03-16","2023-12-21",null,0,3],["Steven Lammering Varela","PvdA","r","2022-03-16","2026-02-26",null,0,3],["Emin Başoğlu","SP","r","2026-03-18","2026-11-12",null,0,1],["Theo Coşkun","SP","r","2022-03-16","2026-02-26",null,0,1],["Bradley van der Hoeven","VVD","r","2026-03-18","2026-11-12",null,1,5],["Caroline Engels","VVD","r","2026-03-18","2026-11-12",null,1,5],["Dieke van Groningen","VVD","r","2022-03-16","2026-02-26",null,1,6],["Erik Verweij","VVD","r","2022-03-16","2026-11-12",null,1,5],["Joey Engelen","VVD","r","2026-03-18","2026-11-12",null,1,5],["Jordi Vicario","VVD","r","2022-03-16","2025-12-18",null,1,6],["Marike Abrahamse","VVD","r","2022-03-16","2026-11-12",null,1,5],["Pascal Lansink-Bastemeijer","VVD","r","2022-03-16","2024-06-13",null,1,6],["Simon Becker","VVD","r","2022-03-16","2026-02-26",null,1,6],["Hilgo Wempe","Volt","r","2026-03-18","2026-11-12",null,1,1],["Imane Elfilali","Volt","r","2022-03-16","2025-02-20",null,0,2],["Tim Kind","Volt","r","2022-03-16","2026-01-29",null,0,2]];
const RAADS_M=[["De Rottemeren is natuur","220623","G","vvvvvvvv---vvvvvvv","8x10x13x14x20x22x29x33x34x40x50x51x54x57x60x64x74x78x79x80x82x83x91x97x"],["Gelijk speelveld voor alle bomen","220623","O","vvtttttv---tvvvvtv","8x10x13x14x20x22x29x33x34x40x50x51x54x57x60x64x74x78x79x80x82x83x91x97x"],["Maximale inzet om groen te realiseren!","220623","G","vtvvvvvv---vvttvvv","73t8x10x13x14x20x22x29x33x34x40x50x51x54x57x60x64x74x78x79x80x82x83x91x97x"],["Netto vergroening van de buitenruimte","220623","G","vvvvvvvv---vvvtvvv","73t8x10x13x14x20x22x29x33x34x40x50x51x54x57x60x64x74x78x79x80x82x83x91x97x"],["Biodiversiteitsplan voor de Rottemeren","220629","G","vvvvtttv---tvvtvtt","73t8x10x13x14x20x22x29x33x34x40x50x51x54x57x60x64x74x78x79x80x82x83x91x97x"],["Compensatie groen in de Esch","221020","G","vt-vvvvv---vvvvtvv","8x10x13x14x20x32x33x34x36x48x50x51x57x64x74x78x79x80x81x83x91x96x"],["Burgerwetenschap voor meer kennis over biodiversiteit","221110","G","tvvvtttv---tvvvvtv","8x10x12x13x14x20x33x34x48x50x51x57x64x74x78x79x80x83x91x"],["Een inclusieve gemeente is natuurinclusief","221110","G","vvvvvvtv---tvvvvvv","8x10x12x13x14x20x33x34x48x50x51x57x64x74x78x79x80x83x91x"],["Meer informatieborden over biodiversiteit in Rotterdam","221110","G","vvvvvvvv---vvvvvvv","8x10x12x13x14x20x33x34x48x50x51x57x64x74x78x79x80x83x91x"],["Taakstelling voor bomenplant","221110","O","vvvvvvvv---vvvvvvv","8x10x12x13x14x20x33x34x48x50x51x57x64x74x78x79x80x83x91x"],["Vergroen de Holland - Amerika kade!","221202","G","v-vvtttv---tvvvvtv","8x20x33x34x41x48x50x51x54x57x62x64x74x78x79x80x82x83x91x93x"],["Zo groen als maar kan","221202","G","t-vvtttv---tvvvvtv","8x20x33x34x41x48x50x51x54x57x62x64x74x78x79x80x82x83x91x93x"],["Bescherm de Strekkade als drager hoofdgroenstructuur","221216","G","vvvvtttv---tvvvvtv","8x10x12x13x14x20x26x34x50x51x57x64x69x74x78x79x80x83x91x92x"],["Groene barrière voor meer woongenot","221216","G","vvvvvvvv---vvvvvvv","8x10x12x13x14x20x26x34x50x51x57x64x69x74x78x79x80x83x91x92x"],["Een parkhaven waar iedereen kan parkeren","230202","G","vttvvvvv---vvtvttv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["Groen voor alle Rotterdammers","230202","G","tvttttvv---tvvvvtv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["Groene Parkhavenkade","230202","G","vvvvvvvv---vvvvvvv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["Hou je aan je groene afspraken","230202","G","vvvvvvvv---vvvvvvv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["Met een biertje bij het water, geef biodiversiteit geen kater!","230202","G","tvtvtttv---tvvvvtv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["Parkhaven parkeren: eerlijk is eerlijk","230202","G","vtvvttvv---tvtvvtv","8x10x12x13x14x20x34x47x50x51x57x58x64x68x74x78x79x80x83x89x91x92x97x"],["De Nieuwe Binnenweg gers groener","230413","G","tv-tvv-t---vtvtvvv","8x10x11x13x14x20x34x50x51x54x57x64x74x78x80x83x91x"],["Transparant en volledig onderzoek lijn 25 over de Groene Hilledijk","230413","G","vv-vtt-v---tvvvvtv","63v8x10x11x13x14x20x34x50x51x54x57x64x74x78x80x83x91x"],["Voor een leefbaar Groene Hilledijk voor bewoners en ondernemers","230413","G","vv-vvv-v---vvvvvvv","8x10x11x13x14x20x34x50x51x54x57x64x74x78x80x83x91x"],["Benut kade-randen met groen voor minder afval","230602","G","t--vtttv---tvvvvtt","6x8x20x34x50x51x57x63x64x74x77x78x80x83x88x91x"],["Groene wijkinitiatieven als bestemmingsreserve","230620","G","vvvvtttv---tvvvvtv","8x10x11x13x14x20x34x35x40x43x50x51x57x63x64x74x78x80x83x91x"],["Maak ruimte voor groen, spel, sport en ontspanning!","230622","G","vvvvvvvv---vvvvvvv","8x10x11x13x14x20x34x50x51x57x61x64x74x78x80x83x91x"],["Met spoed een groennorm bij de nieuwbouw van woningen","230622","G","vvvvtttv---tvvtvtv","73t8x10x11x13x14x20x34x50x51x57x61x64x74x78x80x83x91x"],["Voedselbos in de Merwehaven","230622","G","vvvvtttv---tvvvvtv","8x10x11x13x14x20x34x50x51x57x61x64x74x78x80x83x91x"],["Bomen voor een babyboom","230706","G","v-vvvvvv---vvvvvvv","8x20x29x34x35x50x51x57x64x74x78x80x83x91x"],["Investeer in onze speeltuinen en pleinprogrammering","230706","G","v-tvtttv---tvvvvtv","8x20x29x34x35x50x51x57x64x74x78x80x83x91x"],["Verdubbel budget groenblauwe schoolpleinen","230706","G","v-vvtttv---tvvvvtv","8x20x29x34x35x50x51x57x64x74x78x80x83x91x"],["Zo zeker als de Groenbank","230706","G","v-vvvvtv---tvvtvvv","73t8x20x29x34x35x50x51x57x64x74x78x80x83x91x"],["Er ligt groen geld","230707","G","t-vvtttv---tvvvvtv","8x20x29x34x35x50x51x57x64x74x78x80x83x91x"],["Een groen dak op zorgcomplex Meerweide","230928","G","vvvvvvvv---vvvvvtv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Neem een groennorm mee in de gebiedsontwikkeling Oostflank","230928","G","vvvvvttv---tvvvvvv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Vermijd oeveraanpassing, vermijd schade aan de natuur in de Eschpolder","230928","G","vvvvvvtv---tvvvvvv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Viva la volkstuin","230928","G","vvvvvvvv---vvvvvvv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Volkstuin City","230928","G","vvvvvvvv---vvvvvvv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Natuurinclusief vastgoed","230929","G","vvvvvvvv---vvvvvvv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Ruimte voor behoud volkstuinen, golfbaan mee inschuifpuzzel","230929","G","vvvvtttv---tvvvvtv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Sturen op behoud natuur in de Esch en volledige compensatie","230929","G","vvvvtttv---tvvvvtv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Volkstuinders blijven volkstuinders","230929","G","vvtvtttv---tvvvvtv","8x11x13x14x20x34x50x51x57x64x73x74x78x80x83x88x91x"],["Biodiversiteitsmaatregelen bij kadermuren","231012","G","vv-vvvvv---tvvvvvv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Maak ecologisch maaien de norm waar dit kan","231012","G","vv-vvvtv---tvvvvvv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Natuurverordening","231012","G","vv-vtttv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Studenten betrekken bij biodiversiteit","231012","G","vv-vvvtv---tvvvvvv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Biodiversiteit integraal in grondbeleid","231013","G","vv-vtttv---tvvtvtv","73t8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Communicatie met bewoners in groenprojecten","231013","G","vv-vtttv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Klimaatverandering ontwricht de natuur","231013","G","tv-ttttv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Natuur meten in De Esch","231013","G","vv-vtttv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Natuur waarderen zoals natuur zelf wil zijn","231013","G","vv-vtttv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Natuurvriendelijke groene rode loper","231013","G","tv-vttvv---tvvvvtv","8x11x13x14x20x29x50x51x55x57x64x68x74x78x80x83x88x91x"],["Gebruik gemeentelijke belastingen slim en groen","231109","G","tvvvtttt---tt-tvtv","43t44v8x11x13x14x20x21x41x50x51x55x57x64x74x78x80x83x91x"],["Groene ammoniak voor een groene toekomst","231109","G","tvvvtttv---tvvvvtv","8x11x13x14x20x21x41x50x51x55x57x64x74x78x80x83x91x"],["Alles van natuurwaarde ( De Esch ) is weerloos","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Bestaanszekerheid voor de volkstuinen","231221","G","vv-ttttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Bouwen op Groen? Nee niet doen!","231221","G","vv-ttttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["De volkstuin is een bijzonder onderdeel van stadsnatuur","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["De volkstuin is stadslandbouw","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Een Gers Groene Corridor in Kralingen","231221","G","vv-vvvvv---vvvvvvv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Groen voor groen","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Ik heb een tuintje in mijn organisatie","231221","G","vv-vvvvv---vvvvvvv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Ruimte voor volkstuinen en sport gelijk wegen","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Stop ecocide in De Esch met echte compensatie van natuurwaarden","231221","G","vv-vtttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Wachtlijst-tuinieren: alvast een zaadje planten","231221","G","vv-vvvtv---tvvvvvv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Zekerheid voor Volkstuinders!","231221","G","vv-ttttv---tvvvvtv","2x8x11x13x14x20x41x48x50x51x57x58x63x64x69x74x78x79x80x83x88x91x92x97x"],["Geen trap voor mij, via een natuurvriendelijke oever kan ik er beter bij","240314","G","tvvvtttv---tvvvvtv","8x14x20x50x51x57x64x74x80x83x91x92x97x"],["Co-creatie voor Lloydpark","240404","G","vvvvtttv---tvvvvtv","8x14x20x50x51x57x62x64x69x74x80x83x91x"],["Een container hier en een boompje daar, de wijkraden krijgen het voor elkaar","240404","G","vvvvvvvv---vvvvvtv","8x14x20x50x51x57x62x64x69x74x80x83x91x"],["Er komt een Lloydpark","240404","G","tvtttttt---ttvtvtv","8x14x20x50x51x57x62x64x69x74x80x83x91x"],["Meer groen als uitgangspunt voor Schiehaven-Noord","240404","G","vvvvtttv---tvvvvtv","8x14x20x50x51x57x62x64x69x74x80x83x91x"],["Zorg voor groene pleinen en parkjes in Masterplan Schiehaven-Noord","240404","G","vvvvvvvv---vvvvvvv","8x14x20x50x51x57x62x64x69x74x80x83x91x"],["Pleidooi voor natuur als natuur","240530","G","vvvvvvtvv--tvvvvvv","8x14x20x41x48x50x51x57x60x64x74x79x80x83x91x"],["Stadswarmte zonder zorgen, voor een groen en beter morgen","240530","G","tvvvvvtvv--tvvvvtv","8x14x20x41x48x50x51x57x60x64x74x79x80x83x91x"],["Niet bezuinigen op groen","240613","G","vvvvtttvv--tvvvvtv","8x14x20x29x50x51x57x64x74x79x80x83x91x"],["Compensatie van openbaar groen in Carnisse","240711","G","vvvvvvvvv--vvvvvvv","8x14x20x40x48x51x64x74x80x83x"],["Kostendekking in 2030 geeft de volkstuinders ruimte","240711","G","vvtvtttvv--tvvvvtv","8x14x20x40x48x51x64x74x80x83x"],["Menselijke Maat voor volkstuinen","240711","G","vvvvtttvv--tvvvvtv","8x14x20x40x48x51x64x74x80x83x"],["Red de Voedseltuin!","240711","G","vvvvtttvv--tvvvvtv","8x14x20x40x48x51x64x74x80x83x"],["Voedselbos op het Ommoordse veld","240711","G","vvvvvvvvv--vvvvvvv","8x14x20x40x48x51x64x74x80x83x"],["Voorkom sluipverkeer op de Groenezoom!","240912","G","vvvvvvtvv--vvvvvvv","8x14x20x21x40x50x51x61x64x74x79x80x83x96x"],["Grensoverschrijdende biodiversiteit","241003","G","tvvvtttvv--tvvvvtv","8x14x20x33x44x51x64x74x79x83x"],["Groen is er ook voor de biodiversiteit","241003","G","tvvvvvtvv--tvvvvvv","8x14x20x33x44x51x64x74x79x83x"],["Hoeveel mag de Museumtuin kosten?","241003","G","tvvvvvtvv--tvvvvvv","8x14x20x33x44x51x64x74x79x83x"],["Naambordjes voor vooroorlogse bomen","241003","O","vvvvtttvv--tvvvvtv","8x14x20x33x44x51x64x74x79x83x"],["Stimuleren van natuurlijke paden ( olifanten ) met duurzame materialen","241003","G","vvvvvvvvv--vvvvvvv","8x14x20x33x44x51x64x74x79x83x"],["De BIZ wil wel, maar mag niet vergroenen","241017","G","vvvvvvvvv--vvvvvvv","8x14x20x51x64x74x79x83x"],["Oost-West, Tweebos Best","241017","G","vvvvvvtvv--vvvvvvv","8x14x20x51x64x74x79x83x"],["Dierenleedvrij natuureducatie","241112","G","tvttttttv--ttvtttt","8x14x20x51x58x64x74x78x79x83x"],["Dierenleedvrije natuureducatie","241112","G","tvttttttv--ttvtttt","8x14x20x51x58x64x74x78x79x83x"],["Groene connectie op Zuid","241128","G","vv-vvvvvv--vvvvvvv","8x14x20x47x51x64x69x74x79x83x92x"],["Groene corridor in West","241128","G","vv-vvvvvv--vvvvvvv","8x14x20x47x51x64x69x74x79x83x92x"],["Groen aan de Maas","250220","G","vvvvttvv---tvvvvtv","8x14x20x33x51x64x74x79x80x83x89x"],["Natuur is geen loze belofte","250409","G","vvvvvv-v---vvvvvvv","14x20x48x51x64x74x79x83x"],["Schiehaven Noord: steen is geen groen","250410","G","vvvvvv-v---vvvvvvv","14x20x48x51x64x74x79x83x"],["Jaarlijkse herdenking aankomst Molukse KNIL-militairen op de Lloydkade","250515","O","vvvvvvvvv--vvvvvvv","14x20x51x64x74x80x83x91x"],["Bodem eerst: fundament voor stadsnatuur","250605","G","tvvvtttvv--tvvvvtv","6x14x20x41x48x51x64x74x83x97x"],["Een container hier en een boompje daar, de wijkraden krijgen het dit keer wel voor elkaar!","250605","G","vvvvvvvvv--vvvvvvv","6x14x20x41x48x51x64x74x83x97x"],["GFE-containers: Groen, Futureproof, Efficiënt","250605","G","vvvvvvtvv--tvvvvvv","6x14x20x41x48x51x64x74x83x97x"],["Modulaire bomen tegen hittestress","250605","O","vvvvttvvv--tvvvvtv","6x14x20x41x48x51x64x74x83x97x"],["Niet snoeien in het bomenaantal","250605","G","vvvvtttvv--tvvvvtv","6x14x20x41x48x51x64x74x83x97x"],["Geen kerncentrales zonder beloofde natuurcompensatie","250626","G","tttvtttv---tvvvttv","14x20x21x29x51x64x69x79x83x94x"],["Rotterdams biodiversiteits keurmerk","250715","G","tvvvtttvv--tvvvvtv","14x20x51x64x79x83x94x"],["Beslisboom ja of nee? vraag het ervaringsdeskundigen","250717","G","vvttttvvv--tvvvvtv","14x20x51x64x79x83x94x"],["Geen gratis parkeren maar in groen investeren","250717","G","vtttttttv--ttvtttv","14x20x51x64x79x83x94x"],["NAVO-gelden voor bloeiende maakindustrie","250717","G","vtvvvvvtt--vttvtvv","19t73v14x20x51x64x79x83x94x"],["Tegenbegroting: speeltuinverenigingen weer open","250717","G","vvtvtttvv--tvvvvtv","14x20x51x64x79x83x94x"],["Natuurwaarde volks- en nutstuinen","250911","G","vvtvttt----tvtvttt","2x14x29x51x79x83x88x"],["Taal als hefboom","250911","G","vvvvvvv----vvvvvvv","2x14x29x51x79x83x88x"],["Meer dan 5% ambitie voor biodiversiteit","251002","G","tv-vtttvt--tvtvvtv","14x22x51x62x68x79x83x88x91x97x"],["Prikkel de verbeelding voor een groen Merwehaven","251002","G","vv-vvvvvv--vvvvvvv","14x22x51x62x68x79x83x88x91x97x"],["Suze Groenewegweg","251002","G","vt-vvvvvv--vvvvvvv","14x22x51x62x68x79x83x88x91x97x"],["Met een tonnetjes erbij, maken we speeltuinen blij","251111","G","v-vvvvvvv--vvvvvvv","51x92x"],["Flexibele vergroening met mobiele bossen","251113","G","v-vvtttvv--tvvvvtv","51x92x"],["Geen speeltuin zonder toezicht","251113","G","v-vvtttvv--tvvvvtv","51x92x"],["Goede informatievoorzieningen voor speeltuinen","251113","G","v-vvttvvv--tvvvvtv","51x92x"],["Iedereen speelt mee - inclusieve speeltuinen in Rotterdam","251113","G","v-vvvvvvv--vvvvvvv","51x92x"],["Met een tonnetje erbij, maken we speeltuinen blij","251113","G","v-vvvvvvv--vvvvvvv","51x92x"],["Met een tonnetjes erbij, maken we speeltuinen blij","251113","G","v-vvvvvvv--vvvvvvv","51x92x"],["Bredere boomspiegels","251204","G","t-vvttvvv--tvvvvtv","48x51x64x74x88x91x"],["Groene buurtinitiatieven structureel ondersteunen","251204","G","v-vvvvvvv--vvvvvvv","48x51x64x74x88x91x"],["Openbaar groen voor alle Rotterdammers","251204","G","t-vvtttvv--tvvvvtv","48x51x64x74x88x91x"],["Ecologisch herstel voor het havengebied","251218","G","v-vvvvvvv--vvvvvvv","44x83x89x94x"],["Natuur kan niet nog eens zo lang wachten","251218","G","v-vvvvvvv--vvvvvvv","44x83x89x94x"],["Stop hardrijden Oranjeboomstraat","260129","G","vvvvvv-vv--vvvv-vv","47x79x89x"],["Van asfalt naar groene oase 2.0","260129","G","vvvvtt-vv--tvvv-tv","47x79x89x"],["Niet snoeien, maar bloeien","260225","G","-vvvvvvvvvvvv-vvvv","50x64x"],["Groene corridor en natuurcompensatie in de Esch","260226","G","-vvvvvvvvvvvv-vvvv","50x64x"],["Laat de geveltuinen bloeien","260226","G","-vvvvvvvvvvvv-vvvv","50x64x"],["Niet snoeien, maar bloeien","260226","G","-vvvvvvvvvvvv-vvvv","50x64x"],["Dierenwelzijn en samenleven","260401","G","tvttttt----ttv-vtt","16x24x25x27x70x71x72x86x90x95x"],["Benoeming informateur","260408","O","vvvvvvv----vvv-vvv","16x24x25x27x70x71x72x86x90x95x"],["Blijvende aandacht voor de opkomst","260408","O","vvvvvvv----vvv-vvv","16x24x25x27x70x71x72x86x90x95x"],["Geen woorden maar daken","260408","O","vvvvvvv----tvv-vvv","16x24x25x27x70x71x72x86x90x95x"],["Attractiepark uit de rails, een nieuwe kans voor zuid","260416","G","vvvvvvv----vvv-vvv","1x16x24x25x27x70x71x72x86x90x95x"],["Een zetje in de goede richting!","260416","O","tvvtttt----ttv-vtv","16x24x25x27x30x70x71x72x86x90x95x"],["Eerlijke verdeling van lasten rondom havenbereikbaarheid","260416","H","vtvvvvv----vvt-tvv","16x24x25x27x70x71x72x86x90x95x"],["Handen af van onze chauffeurs","260416","O","vvvvvvv----vvv-vvv","16x24x25x27x70x71x72x86x90x95x"],["Hou samen de Rotterdamse Haven na 2035 bereikbaar","260416","H","vtvvvvv----vvt-vvv","16x24x25x27x70x71x72x86x90x95x"],["Regeren is vooruitzien","260416","O","------------------",""],["Rotterdam spreekt zich uit","260416","O","tvtvvtt----tvv-vtv","16x24x25x27x70x71x72x86x90x95x"],["Bescherm onze lokale ondernemers in Carnisse","260521","H","vvvvvvv----vvv-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Busje 35 komt zo","260521","O","vtvvvvv----vvv-tvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Carnisse kan de bus niet missen","260521","O","vvvvttt----ttv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Communicatie over alternatief vervoer","260521","O","vtvvvvv----vvv-tvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["De groenten uit Rietveld","260521","G","tvvvttt----tvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Gewoon de bus behouden voor dorpskern Heijplaat","260521","W","vvvvttv----tvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Heijplaat als casus voor balans tussen efficiëntie en dienstbaarheid in het OV","260521","O","vvvvttt----tvv-ttv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Hondenveldje voor Hordijkerveld","260521","O","vvvvvvv----vvv-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Houd het Oude Dorp bereikbaar","260521","O","vtvvvvv----vvv-tvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Kwartiertje voor je biertje","260521","O","------------------",""],["Laat Rotterdam samen juichen","260521","O","vvvvvvv----vvt-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Laat bewoners ook bijtanken door weekendsluiting RTHA","260521","O","tvtvttt----tvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Meer studentenhuizen graag!","260521","O","vvvvvvv----vvv-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Normen voor klimaat, gezondheid en piekgeluid","260521","K","vtvvvtt----tvt-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Ommoord is geen proeftuin","260521","G","tvvvttt----ttv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Onafhankelijk onderzoek ov er toekomst RTHA terrein","260521","O","tvtvttt----tvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Onderzoek de toekomst van RTHA","260521","O","tvtvttt----tvv-vtv","2v16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Onderzoek mogelijkheden voor schoner openbaar vervoer","260521","O","vvvvvvv----vvv-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Rotterdam Zuid - meer woningen zonder verdringing","260521","W","vvvvvvv----vvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Samen tuinieren in 110-morgen","260521","G","vvvvttt----tvv-vtv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Slopen met zorg voor alle bewoners","260521","Z","vvvvvvv----vvv-vvv","16x24x25x27x28x39x62x67x70x71x72x86x90x95x"],["Taylor Swift in Business Class","260521","O","------------------",""],["Rotterdam vooruit; voorstel benoeming informateurs","260528","O","ttvvvtt----tvt-tvv","16x24x25x27x28x50x58x62x64x65x67x70x71x72x74x86x90x95x"],["Alle aanbevelingen Rekenkamer volledig uitvoeren","260611","O","vvvvvvv----vtv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Betrokkenheid gemeenteraad bij crisisbesluitvorming","260611","O","vvvvvvv----vvv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Corporaties structureel aan tafel in de stadiondriehoek","260611","O","vvvvvvv----vvv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["De bal bij de buurt","260611","O","ttttttv----ttt-ttt","16x24x25x26x27x64x70x71x72x86x90x95x"],["De steenmarter woont ook graag in Sportdorp","260611","W","vvtvttv----tvv-vtv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Een toekomstbestendig Sportdorp","260611","Z","vtvvvvt----vvt-ttv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Een veilige thuishaven in de stadiondriehoek","260611","H","vtvvvvv----vvt-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Geen woorden, maar banen voor Hillesluis en Feijenoord","260611","O","tvvvvvv----vvv-vtv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Keti Koti Vergadervrij","260611","O","tvvvvvt----tvv-vtv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Laten we de gok niet wagen","260611","O","tvvvttt----tvv-vtt","30v16x24x25x26x27x64x70x71x72x86x90x95x"],["Maximale inzet voor een minimale wereld","260611","O","vvvvvvv----vvv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Meer studentenhuizen graag deel 2","260611","O","vvvvvvv----vvv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Meer woningen in Zevenkamp","260611","W","vvvvvvv----vvv-vvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Oude bomen met zijden handschoenen verplanten","260611","O","------------------",""],["Plak een concreet aantal aan de ambitie","260611","O","ttvtvvv----vvv-ttt","16x24x25x26x27x64x70x71x72x86x90x95x"],["Schansweg ook ecologische hoofdweg","260611","G","vvvvvvv----vvv-vtv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Sluit de Meent om 7 uur","260611","O","------------------",""],["Sportdorp Wil zorgvuldig om wooncrisis aan te pakken","260611","W","vtvvvvv----vvt-tvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Sportdorp slopen is bezopen!","260611","Z","tvttttv----ttv-vtt","16x24x25x26x27x64x70x71x72x86x90x95x"],["Sportdorp: eerst bouwen, dan slopen","260611","R","vtvvvvt----vvt-tvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Veranker de Rotterdamse culturele identiteit in de Stadiondriehoek","260611","O","vvvtvvv----vvv-vtv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Zuid en Sportdorp krachtig uit de startblokken","260611","Z","vtvvvvv----vvt-tvv","16x24x25x26x27x64x70x71x72x86x90x95x"],["Alvast een gelukkig nieuwjaar!","260625","O","------------------",""],["Alvast een keuze een gelukkig nieuwjaar!","260625","O","tttvttv----ttt-vtt","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Beter door Rotterdam","260625","O","vvvvvvv----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Duurzaamheidsverslag, ook door concern Rotterdam","260625","O","vvttttt----tvv-vtv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Energie besparen, sport versterken","260625","K","vvvvvvt----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Geef scholen een plek in de Rotterdamse aanpak van suïcidepreventie","260625","O","vvvvvvv----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Geen studievertraging door stagediscriminatie","260625","O","------------------",""],["Gezondheid van Rotterdammers eerst. Geen Windturbines bij woonwijken!","260625","W","vttttvv----vtt-vtt","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Hoeveel kost dat gratis miljoen?","260625","F","ttvvvvv----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Houd de huisarts in Feijenoord / Entrepotgebied","260625","O","vtvvvvv----vvv-tvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Meer inzicht in psychische oorzaken van onderwijsuitval","260625","Z","vvtvttv----ttv-vtt","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Omwonenden Tramhuis volwaardig aan tafel","260625","V","vvvvvvv----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Ook de Molukse vlag hoort thuis aan de Boompjes","260625","G","tvvvvvv----vvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Taxicontroles hebben geen topprioriteit","260625","O","vvtttvt----ttt-vtt","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Tramhuis in ere herstellen","260625","V","vtvvvvv----vvv-tvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Veilig en inclusief naar 2035","260625","O","tvvvvvt----tvv-vvv","16x24x25x27x53x56x66x69x70x71x72x75x86x89x90x95x"],["Aanpak van lekken naar de media","260716","O","vvtttvv----vt--ttt","24x71x89x"],["Begrip valt niet te delegeren","260716","O","vttttvv----vt--ttt","24x71x89x"],["Benoem de genocide door Israël","260716","O","tvtttvt----tt--vtt","24x71x89x"],["Betrouwbare overheid biedt ruimte aan ondernemerschap op Zuid","260716","H","vttvtvv----vt--ttt","24x71x89x"],["Bezuinig niet op docenten!","260716","F","vvtvtvv----vt--vtt","24x71x89x"],["Breng de Voedselbank Rotterdam dichterbij","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["Dashboard integriteit van meten naar sturen","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["De toekomst echt aan tafel","260716","O","tvtvtvt----vt--vtt","24x71x89x"],["Deadline voor het 100-dagenplan woningbouw","260716","R","vvtttvv----vt--vtt","24x71x89x"],["Echt betaalbaar OV voor Rotterdammers","260716","O","vvtttvv----vt--vtt","24x71x89x"],["Een evenwichtigere samenstelling van de Cultuurhaven","260716","Z","vtvvvtv----vt--tvv","24x71x89x"],["Een realistisch beeld van netcongestie in de Spaanse polder","260716","O","vtvvvvv----vv--vvv","24x71x89x"],["Eer de Blauwe Haaien ( Tubaroes Azuis )","260716","O","tvvvvvt----tv--vvv","24x71x89x"],["Geef migrantengemeenschappen ruimte in Rotterdam","260716","O","tvtvtvt----tt--vtt","24x71x89x"],["Geen AZC in Lombardijen","260716","O","vttttvv----vt--ttt","24x71x89x"],["Geen Rotterdammer van het kastje naar de muur","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["Geen preventiebeleid zonder preventiebudget","260716","F","vvtttvv----vt--vtt","24x71x89x"],["Geen publiek geld, zonder publieke voorwaarden","260716","F","vvtvtvt----tt--vtt","24x71x89x"],["Geen stadsburg tussen de Esch en IJsselmonde","260716","O","tvttttv----tt--vtt","24x71x89x"],["Gratis OV voor ouderen met een smalle beurs","260716","Z","------------------",""],["Gratis naamswijziging voor geadopteerde kinderen","260716","Z","tvtvtvt----vt--vtt","24x71x89x"],["Greater alternatieven","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["Houd Rotterdam Fit'R","260716","O","vvtttvt----tt--vtt","24x71x89x"],["Hup hup circulair","260716","O","tvvvvvv----tv--vvv","24x71x89x"],["Kleine makers, grote waarde","260716","O","vvvvvvv----tv--vtv","24x71x89x"],["Laat bomen bomen zijn","260716","O","vvttttv----tt--ttt","24x71x89x"],["Laat de nachtcultuur met rust","260716","Z","tttvtvt----tt--ttt","24x71x89x"],["Luister naar Rotterdammers van kleur","260716","O","------------------",""],["Maak etnisch profileren zichtbaar","260716","O","tvtttvt----tt--vtt","24x71x89x"],["Maatwerk is niet altijd great","260716","H","vvvvvvv----vv--vvv","24x71x89x"],["Meer MBO-ers in de polder","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["Meer doen dan alleen bouwen","260716","R","------------------",""],["Meer studentenhuizen graag! Deel 3","260716","O","tvvvvvv----vv--vvv","24x71x89x"],["Meet you at the Dance Parade","260716","O","vvvtvvv----vv--vvv","24x71x89x"],["Niet alleen met Kerst","260716","O","tvtttvt----tt--vtt","24x71x89x"],["Noem het beestje bij de naam","260716","O","tvtvtvt----vt--vtt","24x71x89x"],["Onderwijs begint bij onderwijzers","260716","Z","vvvvvvv----vv--vvv","24x71x89x"],["Ook met geldzorgen heb je je diploma verdiend","260716","Z","tvvvvvt----vv--vvv","24x71x89x"],["Publieke belangen zijn great","260716","O","vvvvvvv----vv--vvv","24x71x89x"],["Red de UvV","260716","O","vvtvtvv----vt--vtt","24x71x89x"],["Rotterdam spreekt zich over genocide in Gaza","260716","O","tvttvvt----tv--vtv","24x71x89x"],["Ruim baan voor nachtrust en schone lucht","260716","O","tvtvttt----tt--vtt","24x71x89x"],["Seksuele gezondheidszorg is een recht","260716","Z","tvvtvvt----tv--vvv","24x71x89x"],["Senioren OV behouden","260716","O","vvtttvv----vt--vtt","24x71x89x"],["Slacht de kip met gouden eieren niet","260716","O","tttvtvv----vt--vtt","24x71x89x"],["Solidariteit kent geen grenzen","260716","O","tvtttvt----tt--vtt","24x71x89x"],["Spreek je uit over Gaza, het mag, het moet","260716","O","tvvvvvv----tv--vtv","24x71x89x"],["Steek een stok voor de wapenstok","260716","O","tvtvtvt----tt--vtt","24x71x89x"],["Stop de oorlog tegen de automobilist","260716","V","vttttvv----vt--ttt","24x71x89x"],["Stop hitteongelijkheid","260716","O","tvtvtvt----tt--vtt","24x71x89x"],["Stoppen bij aanzuigende werking","260716","H","vtttttv----vt--ttt","24x71x89x"],["Teken plant based treaty","260716","O","tvtttvt----tt--vtt","24x71x89x"],["Tijd voor Rotterdamse Route naar herstel","260716","O","tvtvtvt----tt--vtt","24x71x89x"],["Vaart maken? Ja, met een autovrije zondag","260716","V","vttvttt----tt--vtt","24x71x89x"],["Vrijwillig is niet vrijblijvend: verantwoording over functioneren is vereist","260716","O","ttvvvvv----vt--vvv","24x71x89x"],["Zonder draagvlak geen AZC","260716","O","vtttttv----vt--ttt","24x71x89x"],["Actievere handhaving voor naastplaatsingen","260910","O","vtttttv----vtt-ttt","24x25x58x62x67x71x74x"],["Bel de frettenbrigade","260910","O","------------------",""],["Bescherm kinderrechten nu","260910","Z","vvvvvvt----tvv-vvv","24x25x58x62x67x71x74x"],["Breid de piloot voor statiegeldbakken uit","260910","F","------------------",""],["Breid wijkontwikkeling+ uit","260910","O","tvtttvv----vtv-vtt","24x25x58x62x67x71x74x"],["Breng afval in beeld met scanauto's","260910","V","vttttvv----vtt-ttt","24x25x58x62x67x71x74x"],["Containeradoptanten als wijkexperts","260910","O","tvtttvv----ttv-vtt","24x25x58x62x67x71x74x"],["De Tweebosprijs redt mens, dier en boom","260910","G","vvttttv----ttv-vtt","24x25x58x62x67x71x74x"],["De beste containeradoptant van Rotterdam","260910","O","tvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["De gemeente doet zelf wat ze van anderen vraagt","260910","O","------------------",""],["Duidelijkheid over wat gezond is","260910","Z","tvvvvvv----tvt-vvv","24x25x58x62x67x71x74x"],["Een taalbarrière mag nooit levens kosten","260910","O","vvtttvt----ttv-vtt","24x25x58x62x67x71x74x"],["Een voedsel voor alle Rotterdammers","260910","O","tvtttvv----ttv-vtt","24x25x58x62x67x71x74x"],["Geen schimmelwoningen voor gemeentelijk huisvesting","260910","W","vvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Geen stempel op onze wijken","260910","O","vvtttvv----ttv-ttt","24x25x58x62x67x71x74x"],["Geen woorden maar schone straten","260910","O","vvtttvv----ttt-vtt","24x25x58x62x67x71x74x"],["Geld voor senioren OV","260910","F","vvtttvv----vtv-vtt","24x25x58x62x67x71x74x"],["Gratis reizen voor ouderen in de daluren","260910","Z","vvtvtvv----vtv-vtt","24x25x58x62x67x71x74x"],["Haal kennis op bij Zero Waste Europe","260910","O","vvvvtvt----tvv-vvv","24x25x58x62x67x71x74x"],["Hogere afvalstoffenheffing? Dan ook investeren in een schone stad!","260910","O","vvtttvv----vtt-vtt","24x25x58x62x67x71x74x"],["Iedere container een adoptant","260910","O","tvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Investeer liever in onze ouderen","260910","Z","vvtttvv----vtv-vtt","24x25x58x62x67x71x74x"],["Kinderen en jongeren beschermen tegen een ongezonde omgeving","260910","Z","------------------",""],["Kinderen leren koken","260910","Z","------------------",""],["Klik! Ja staat erop","260910","O","ttttttv----vtt-ttt","24x25x58x62x67x71x74x"],["Lobby mee! Wij zeggen Nee tegen statiegeld","260910","F","vttttvv----vtt-ttt","31t24x25x58x62x67x71x74x"],["Lokale crisislijn voor huisdieren van slachtoffers van geweld","260910","G","vvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["M4H aanpak afvaldumping","260910","O","ttvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Maak menswaardige opvang de norm","260910","O","vvtvvvt----tvv-vtv","24x25x58x62x67x71x74x"],["Meetbaar target voor een schone stad","260910","O","vvtttvv----vtt-vtt","24x25x58x62x67x71x74x"],["Monitor uitvoeringsstrategie en -agenda omgevingsvisie","260910","R","------------------",""],["Motie van afkeuring","260910","O","vvtttvv----vtv-vtt","24x25x58x62x67x71x74x"],["Ook duurzame reclame","260910","O","tvvvvvt----tvv-vvv","24x25x58x62x67x71x74x"],["Ouderen moeten mobiel blijven","260910","Z","vvtttvv----vtt-vtt","24x25x58x62x67x71x74x"],["Ouderen moeten mobiel blijven II","260910","Z","vvtttvv----vtt-vtt","24x25x58x62x67x71x74x"],["Pak femicide en vrouwenhaat aan bij de wortel","260910","O","vvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Planeetproof lunchen","260910","O","vvttttt----ttv-vtt","24x25x58x62x67x71x74x"],["Prioriteer bij uitplaatsing van de Silja","260910","O","tvvvvvt----tvv-vvv","24x25x58x62x67x71x74x"],["Probleemcontainers in beeld","260910","O","vvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Schoon en goed onderhouden openbare ruimte in alle wijken","260910","O","vvtvtvv----vtv-vtt","24x64x"],["Singapore aan de maas","260910","O","ttttttv----vtt-tvt","24x25x58x62x67x71x74x"],["Sluit de Silja in 2027","260910","O","tvtttvt----ttv-vtv","24x25x58x62x67x71x74x"],["Smakelijk eten, smakelijk drinken","260910","O","vvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Spoedberaad voor eens schone stad","260910","O","vvtttvv----vtt-ttt","24x25x58x62x67x71x74x"],["Stoffenmarkten diervriendelijk en schoon","260910","G","tvtvtvt----ttv-vtt","24x25x58x62x67x71x74x"],["Stop geweld tegen vrouwen","260910","O","vvtvtvt----ttv-vtt","24x25x58x62x67x71x74x"],["Tot hier en niet verder: geen nieuwe bewoners op de Silja","260910","O","tvtttvt----ttv-vtt","24x25x58x62x67x71x74x"],["Verantwoorden voor de vuiligheid","260910","O","vvtttvv----ttt-ttt","24x25x58x62x67x71x74x"],["Versterk de sociale basis","260910","O","------------------",""],["Vrijgekomen budget van kinder OV voor senioren OV","260910","Z","vvtttvv----vtv-vtt","24x25x58x62x67x71x74x"],["Wil je een afvalbak adopteren?","260910","O","tvvvvvv----vvv-vvv","24x25x58x62x67x71x74x"],["Zekerheid over diervriendelijke opvang","260910","G","vvtvtvv----vtv-vtt","24x25x58x62x67x71x74x"],["1 zone voor Hoogvliet","261001","O","vvtvtvv----vtt-vtt","24x64x"],["2e vergunning? Niet zo duur!","261001","O","tvtttvv----vtt-vtt","24x64x"],["Adviescommissie Koloniaal en Slavernijverleden","261001","O","tvtttvt----ttv-vtt","24x64x"],["Alle kosten in beeld voor keuze oeververbinding","261001","O","vvvvvvv----tvv-vvv","24x64x"],["Auto per persoon","261001","V","vvtttvv----vtt-ttt","24x64x"],["Bedrijventerrein is geen woonwijk","261001","W","vvvvvvv----vvv-tvv","24x64x"],["Beloon de Rotterdammer","261001","O","vvvvvvt----tvv-vtv","24x64x"],["Bescherm cultuurhistorie in De Esch","261001","Z","vvvvvvv----vvt-tvv","24x64x"],["Blauwe zone effectief","261001","O","vttvtvv----vtt-vtt","24x64x"],["Bring back draagvlak onderzoek","261001","O","vvtttvv----vtt-vtt","24x64x"],["Communiceer helder en eenduidig over parkeerbeleid","261001","G","vvvvvvv----vvv-tvv","24x64x"],["Daders van homointimidatie in kaart","261001","O","vtttttv----vtt-ttt","24x64x"],["De deur dicht voor discriminatie","261001","O","vvtttvt----ttv-vtt","24x64x"],["De tram dichtbij","261001","V","vvtvtvt----ttv-vtt","24x64x"],["Dit was de koudste zomer ooit, maar we willen de hotste evenementen","261001","O","vvttvvv----vvv-vtv","24x64x"],["Doorbouw alleen gebruiken voor sociale huurwoningen","261001","R","vvtttvt----vtv-vtt","24x64x"],["Een Rotterdams actieplan tegen anti-Zwart racisme","261001","O","vvvvvvt----tvv-vtv","24x64x"],["Een Rotterdamse funderingsdoorpakker!","261001","O","vvtvtvv----vtv-ttt","24x64x"],["Een halte bij het Sandelingplein als economische impuls voor Boulevard Zuid","261001","O","vvvvvvv----vvv-vvv","24x64x"],["Een sterke fundering voor klimaatverandering","261001","K","vvtvtvt----vtv-vtt","24x64x"],["Eerlijk en duidelijk over discriminatie door de politie","261001","O","------------------",""],["Eerst rekenen dan oversteken","261001","O","tvttttt----ttv-vtt","24x64x"],["Eerste uur gratis parkeren in Rotterdam","261001","G","vvtttvv----vtt-vtt","24x64x"],["Eigen terrein, geen vrijplaats","261001","O","vtvvvvt----vvv-tvv","24x64x"],["Erken Hoogvliet als kleine kern","261001","O","vvtvtvv----vtt-vtt","24x64x"],["Felroze lichtblauw","261001","O","ttvvvtt----tvv-vvv","24x64x"],["Festivals verdienen ook zorgvuldigheid","261001","Z","vvvvvvv----vvv-vvv","24x64x"],["Financiële risico's voor Rotterdam","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Funderingslabel naar voren!","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Garantie voor de kleine kernen","261001","O","tvtttvv----vtt-vtt","24x64x"],["Geen aflaat bij wangedrag maar aanpakken","261001","O","vvvvvvv----vvv-vvv","24x64x"],["Geen gemeentelijke samenwerking met discriminerende bedrijven","261001","H","vvtttvt----ttv-vtt","24x64x"],["Geen parkeerdruk, geen betaald parkeren","261001","G","vvtttvv----vtt-vtt","24x64x"],["Geen rem op ondernemerschap","261001","H","vvtttvv----vtt-vtt","24x64x"],["Geen ruimte voor racisme","261001","O","vvtttvt----ttv-vtt","24x64x"],["Geen verrassingen bij tegenvallende kosten","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Geloof onder druk","261001","O","tvvvvvv----vvv-vvv","24x64x"],["Geloofgemeenschappen weer terug in huizen van de wijk","261001","O","vvtvtvv----ttv-vtt","24x64x"],["Gewoon een auto voor de deur: eerste bewonersvergunning gratis","261001","W","vvtttvv----vtt-vtt","24x64x"],["Gratis reizen voor ouderen in de daluren","261001","Z","vvtvtvv----vtv-vtt","24x64x"],["Het convenant kent geen streng deurbeleid","261001","O","tvtttvt----ttv-vtt","24x64x"],["Homohaat = opvoedcursus","261001","O","vtvvvtt----vvt-tvv","19x24x64x"],["Hoogvliet ook een kleine kern","261001","O","vvtvtvv----vtt-vtt","24x64x"],["Houd de Paal nat! (Het Schiereiland)","261001","O","vvtvtvv----vtv-ttt","24x64x"],["Houd parkeren sociaal","261001","G","vvtvtvv----vtv-vtt","24x64x"],["Huurders uit de vuurlinie bij proactief procedeerfonds","261001","W","tvvvvvv----vvv-vtv","24x64x"],["Huurders verdienen onze steun","261001","W","vvtvvvv----vvv-vtv","24x64x"],["Intersectionele discriminatie aanpakken","261001","O","vvvvvvt----tvv-vvv","24x64x"],["Inzet loksollicitaties en mystery guests","261001","O","tvvvvvt----vvv-vtt","24x64x"],["Kijk ook naar de bankrekening van het pand","261001","O","vtvvtvv----vvv-tvv","24x64x"],["Kleine kern Kralingseveer","261001","O","vvtvtvv----vtt-vtt","24x64x"],["Laagdrempelige communicatie in gebieden met beperkte taalvaardigheid","261001","O","vvtvtvt----ttv-vtt","24x64x"],["Logische en ruimere parkeerzones","261001","G","vvtttvv----vtt-vtt","24x64x"],["Maak vaart met lobby voor betaalbare studentenhuizen","261001","O","------------------",""],["Maak vaart met meer rolstoelgeschikte woningen!","261001","W","vvvvvvv----vvv-vvv","24x64x"],["Maatwerk bij betaald parkeren","261001","G","vtvvvvv----vvv-tvv","24x64x"],["Maatwerk dat werkt","261001","H","vvvvvvv----vvv-vvv","24x64x"],["Maatwerk zonder verkeersdrempel","261001","V","vvvvvvv----vvv-vvv","24x64x"],["Mobiliteit voor iedere Rotterdammer","261001","V","vvtvtvv----vtt-vtt","24x64x"],["Monitor homotolerantie","261001","O","vtttttv----vtt-tvt","24x64x"],["Motie van wantrouwen","261001","O","vttttvv----vtt-vtt","24x64x"],["Niet afwachten: nu duidelijkheid over financiering Stadsbrug","261001","O","tvtttvv----vtv-vtt","24x64x"],["Niet over transpersonen, zonder transpersonen","261001","O","vvvvvtt----tvv-vvv","24x64x"],["Onze dorpen verdienen maatwerk met opkoopbescherming","261001","H","vttvttv----vtt-vtt","24x64x"],["Over prestatieafspraken: neem de Rotterdamse referentiewaarden mee!","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Over prestatieafspraken: van afspraak naar resultaat","261001","O","vvtvtvv----vtv-vvv","24x64x"],["Over prestatieafspraken: van klachten naar controle","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Pilot: funderingslabel in Rotterdam!","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Pride is ook cultuur!","261001","Z","vvvtvtt----vvv-vvv","24x64x"],["RacismeRegister","261001","O","vvtttvt----ttv-vtt","24x64x"],["Ruimte voor festivals","261001","O","------------------",""],["Samen bouwen aan een stevige buurt","261001","R","vvtvtvv----vtv-vtt","24x64x"],["Samen bouwen aan het volkshuisvestingsprogramma","261001","R","------------------",""],["Schoon en goed onderhouden openbare ruimte in alle wijken","261001","O","vvtvtvv----vtv-vtt","24x25x58x62x67x71x74x"],["Stadsbrede vergunning maatschappelijke organisaties","261001","O","vvtvtvv----ttt-vtt","24x64x"],["Stadsdieren wonen graag in Rotterdam","261001","G","vvtttvv----ttv-vtt","24x64x"],["Stadsgesprekken inclusiever","261001","O","vvvvvvt----tvv-vvv","24x64x"],["Stop & Pray","261001","O","vvtvtvv----ttv-vtt","24x64x"],["Stop & werk","261001","H","vvtttvv----vtt-vtt","24x64x"],["Stop betaald parkeren!","261001","G","vvtttvv----vtt-vtt","24x64x"],["Stop de voorang aan statushouders op de woningmarkt","261001","W","vtttttv----vtt-ttt","24x64x"],["Stop het gentrificeren van Rotterdam","261001","O","tvtttvt----ttv-vtt","24x64x"],["Uitbreiding goed huren en verhuren straatacties","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Verhoog het vergunningenaanbod en werk de wachtlijsten weg","261001","V","vvtttvv----vtt-vtt","24x64x"],["Verschaf duidelijkheid over oujderenhuisvesting!","261001","O","vvtvtvv----vtv-vtt","24x64x"],["Versterk voorlichting op scholen","261001","O","vvttvtt----vvv-vvv","24x64x"],["Vijf extra woonwagenstandplaatsen voor Bijenpark","261001","G","vvtttvv----vtv-vtt","24x64x"],["Voorkom parkeerarmoede","261001","G","vvvvvvv----vvv-vvv","24x64x"],["Werken moet bereikbaar blijven","261001","H","vvtvtvv----vtt-vtt","24x64x"],["Wie de huurwetten omzeilt, komt op de lijst","261001","W","vvvvvvv----vvv-vtv","24x64x"],["Wie discrimineert, moet leren","261001","O","vvtttvt----ttv-vtt","24x64x"],["Wie discrimineert, werkt niet voor Rotterdam","261001","H","vvvvvvt----tvv-vvv","24x64x"],["Wie voor Rotterdam werkt, moet discriminatie herkennen","261001","H","tvvvvvt----tvv-vvv","24x64x"],["Wijkgebonden discriminatie, wijkgebonden oplossing","261001","O","vvvvvvt----tvv-vvv","24x64x"],["Woningbouw en vertraging stadsbrug","261001","R","tvvvvvv----vvv-vvv","24x64x"],["Woontypologieen in beeld bij woonbeleid","261001","W","vvvvvvv----vvv-vtv","24x64x"],["Zekerheid over diervriendelijke opvang","261001","G","vvtvtvv----vtv-vtt","24x64x"],["(INGETROKKEN) 7.1 Motie 01 Beoordeel je leidinggevende","261015","O","------------------",""],["(INGETROKKEN) 7.1 Motie 02 Melders niet bestraffen","261015","O","------------------",""],["(INGETROKKEN) 7.1 Motie 04 Op weg naar herstel","261015","V","------------------",""],["1 aanspreekpunt voor ongedocumenteerde Rotterdammers","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Benoem de genocide door Israël, poging 2","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Beoordeel je leidinggevende","261015","O","------------------",""],["Bereikbaar en toegankelijk Wijkcentrum Het Lage Land","261015","O","-ttttvv----vtt-ttt","24x58x64x"],["Betaalbare energie is de basis","261015","K","-vtttvv----vtt-vtt","24x58x64x"],["Borging van zorg en begeleiding bij de permanente winteropvang","261015","Z","-vtttvv----vtv-vtt","24x58x64x"],["Brede samenwerking voor hulpverlening en dagbesteding","261015","H","-vvvvvt----tvv-vvv","24x58x64x"],["De Duurzame Warmte Delta","261015","K","-vvvvvt----tvv-vtv","24x58x64x"],["De Europese vlag in de Rotterdamse raadszaal","261015","O","-tvtvtt----tvt-tvv","24x58x64x"],["De Europese vlag in de Rotterdamse raadzaal","261015","O","-tvtvtt----tvt-tvv","24x58x64x"],["De dokter is voor iedereen","261015","O","-vvvvvt----tvv-vvv","24x58x64x"],["De haven geen crisis verwijderd van stilstand","261015","H","-vvvvvv----vvv-vvv","24x58x64x"],["Disclose! Divest! We will not stop, we will not rest","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Disclose! Divest! We will not stop, we will not rest!","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Documentatie, humane behandeling en remigratie","261015","O","-tttttv----ttt-ttt","24x58x64x"],["Duidelijkheid over de laadpaalplicht","261015","O","-vvvvvv----vvv-vvv","24x58x64x"],["Een Rotterdams stadpaspoort: basisrechten voor ongedocumenteerde Rotterdammers","261015","O","-vvvvvt----tvv-vtv","24x58x64x"],["Een Rotterdams stadspaspoort basisrechten: voor ongedocumenteerde Rotterdammers","261015","O","-vvvvvt----tvv-vtv","24x58x64x"],["Een digitale voorsprong moet je behouden","261015","O","-vvvvvt----vvt-tvv","24x58x64x"],["Een menukaart voor woningbouw in elke wijk","261015","R","-vvvvvv----vvv-vtv","24x58x64x"],["Een team, een loket","261015","O","-vtvtvv----vtv-ttt","24x58x64x"],["Een volgende (pantoffel)stap in je eigen wijk","261015","O","-vvvvvv----vvv-vtv","24x58x64x"],["Energietransitie voor iedere Rotterdammer","261015","K","-vvvtvt----vvv-vtv","24x58x64x"],["Europese lessen voor de Rotterdamse winteropvang","261015","O","-vvvvvt----tvv-vvv","24x58x64x"],["Financiële noodhulp voor Gaza","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Gas erop tegen netcongestie","261015","O","-ttttvv----vtt-ttt","24x58x64x"],["Geef de wijkraad een stem in de toekomst van Boulevard Zuid","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Geef natuurherstel een plek in de verduurzaming van de haven","261015","G","-vtttvt----vtv-vtt","24x58x64x"],["Geen VIP-behandeling voor verdedigers van lsraëls bezetting en geweld in Gaza","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Geen Vipbehandeling voor verdedigers van Israëls bezetting en geweld in Gaza","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Geen containerfile op de Maasvlakte","261015","O","-vvvvvv----vvv-vvv","24x58x64x"],["Geen gemeentelijke steun voor handel uit Israëls illegale nederzettingen","261015","O","-vtttvv----ttv-vtt","24x58x64x92x"],["Geen gemeentelijke steun voor handel uit lsraëls illegale nederzettingen","261015","O","-vtttvv----ttv-vtt","24x58x64x92x"],["Geen loket zonder vervolg","261015","O","-vvvvvt----tvv-vtv","24x58x64x"],["Geen mandaat, remigratie beter dan de straat","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Geen plafond zonder perspectief","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Geen wapenbeurs in Rotterdam","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Geen wapenbeurs in Rotterdam!","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Graag of niet","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Help de haven van Gaza","261015","H","-vtttvv----ttv-vtt","24x58x64x"],["Het klimaatbeleid is uit balans","261015","K","-ttttvv----vtt-ttt","24x58x64x"],["Hoge betaalbaarheid in Het Lage Land","261015","O","-vvvvvv----vvv-vtv","24x58x64x"],["Hoge betaalbaarheid in het lage land","261015","O","-vvvvvv----vvv-vtv","24x58x64x"],["Interculturele Communicatie is the key","261015","O","-vtvtvt----ttv-vtt","24x58x64x"],["Interculturele communicatie is the key","261015","O","-vtvtvt----ttv-vtt","24x58x64x"],["Laat met NAZA zien wat er in Gaza gebeurt","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Maak ook een parkeerplan voor Het Lage Land","261015","G","-tvvtvv----vtt-tvt","24x58x64x"],["Maak plaats, maak plaats, we hebben ongelofelijke haast: deel je huis","261015","O","-vvvvvt----vvv-vtv","24x58x64x"],["Maak plaats, maak plaats, we hebben ongelofelijke haast; deel je huis","261015","O","-vvvvvt----vvv-vtv","24x58x64x"],["Mag je als ongedocumenteerde ook veilig thuis zijn?","261015","O","-vvvvvt----tvv-vvv","24x58x64x"],["Meet de aanzuigende werking","261015","H","-ttttvv----vtt-ttt","24x58x64x"],["Melders niet bestraffen","261015","O","------------------",""],["Naar de Raad!","261015","O","-vtvtvv----vtv-vtt","24x58x64x"],["Neem de voedselstrategie op in het Klimaatactieplan","261015","K","-vtvvvt----tvv-vtv","24x58x64x"],["Niet alleen wonen, ook werken","261015","H","-tvvvvv----vvt-vvv","24x58x64x"],["Onafhankelijk onderzoek bestuurlijke verantwoordelijkheid THPM","261015","O","-vtvttv----vtt-vtt","24x58x64x"],["Onderzoek naar compensatie voor schade door de Suurhoffbrug","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Ongedocumenteerde Rotterdammers in beeld","261015","O","-vvvvvt----tvv-vtv","24x58x64x"],["Ontmoetingspel voor jongeren in Het Lage Land","261015","O","-vtvtvt----vtv-vtt","24x58x64x"],["Ontmoetingsplek voor jongeren in Het Lage Land","261015","O","-vtvtvt----vtv-vtt","24x58x64x"],["Oost - West - Thuis (land van herkomst) - Best","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Oost- West- Thuis (land van herkomst)- Best","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Op weg naar herstel","261015","V","------------------",""],["Participatie Beneluxplein","261015","O","-vvvvvv----tvv-vvv","24x58x64x"],["Rotterdam als gaststad voor de Raad van de Europese Unie","261015","O","-tvvvvt----tvt-tvv","24x58x64x92x"],["Rotterdam doet mee met de rechtszaak voor het beschermen van ongedocumenteerde","261015","O","-vtvtvt----ttv-vtt","24x58x64x"],["Rotterdam doet mee met de rechtszaak voor het beschermen van ongedocumenteerden","261015","O","-vtvtvt----ttv-vtt","24x58x64x"],["Rotterdam helpt Gaza weer opbouwen","261015","R","-vtttvt----ttv-vtt","24x58x64x"],["Rotterdam herdenkt de Nakba","261015","O","-vtttvt----ttv-vtt","24x58x64x"],["Rotterdammer niet de dupe","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Rotterdamse dak- en thuislozen niet verder in het nauw","261015","O","-vvvvvt----tvv-vvv","24x58x64x"],["Rotterdamse dak-en thuislozen niet verder in het nauw","261015","O","-vvvvvt----tvv-vvv","24x58x64x"],["Rotterdamse gemeenschappen betrekken bij ongewenst buitenlandse inmenging","261015","O","-vvvvtv----vvv-vvv","24x58x64x"],["Rotterdamse gemeenschappen betrekken bij ongewenste buitenlandse inmening","261015","O","-vvvvtv----vvv-vvv","24x58x64x"],["Rotterdamse volkshuisvesting per gebied zoals het hoort","261015","O","-tvvvvv----vvv-ttv","24x58x64x"],["Rotterdamse zorg over grenzen heen","261015","Z","-vvvvvt----tvv-vtv","24x58x64x"],["Ruimte voor warmtegemeenschappen in het Rotterdamse warmteprogramma","261015","K","-vvvvvt----tvv-vvv","24x58x64x"],["Samen maken we zorgverleners de weg wijs","261015","V","-vvvvvt----tvv-vvv","24x58x64x"],["Samen sterk, ook over grenzen heen","261015","O","-vvvvtv----vvv-vvv","24x58x64x"],["Standaard parkeervergunning bij optopwoningen","261015","G","-vtttvv----vtt-ttt","24x58x64x"],["Stop Winter Wonderland - geen permanente winteropvang","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Stop Winter Wonderland- géén permanente winteropvang","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Tijd voor de trein","261015","O","-vtvttv----ttv-vtt","24x58x64x"],["Van Brussel naar de Maas: inzicht in EU-subsidies","261015","O","-vvvvvv----vvv-vvv","24x58x64x"],["Verdichten met hulp van onze Digital Twin","261015","R","-vvvvvv----vvv-vvv","24x58x64x"],["Verslavingszorg in winteropvang","261015","Z","-vvvvvv----vvv-vvv","24x58x64x"],["Versterk de positie van staatloze mensen, erken Palestina","261015","O","-vttvvt----tvv-vtv","24x58x64x"],["Versterking ontwikkeling energiegemeenschappen","261015","K","-vvvvvt----tvv-vvv","24x58x64x"],["Vreemdeling, maak je bekend","261015","O","-tttttv----vtt-ttt","24x58x64x"],["Waarborg de bescherming van onze medewerkers","261015","H","-vvvvvv----vvv-vvv","24x58x64x"],["Waarde(n) vol partnerschap","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Waarde(n)vol partnerschap","261015","O","-vtttvv----ttv-vtt","24x58x64x"],["Zorg voor ongedocumenteerde","261015","Z","-vtttvt----ttv-vtt","24x58x64x"],["Één team, één loket","261015","O","-vtvtvv----vtv-ttt","24x58x64x"],["Moties c7b37179-f32c-475a-ad12-27a8505c32dd","261026","O","----v-------v-----","23x24x25x26x27x64x65x66x67x68x69x70x71x72x73x74x"],["(On)Veilige straten eerst","261110","O","-tvvvtv----vvv-vvv","25x64x"],["(On)Veilige straten eerst!","261110","O","-tvvvtv----vvv-vvv","25x64x"],["6. Amendement A Geen blanco cheques","261110","O","-vtvtvv----vtt-vtt","25x64x"],["6. Amendement B1 Sterke schouders? Eerlijke lasten!","261110","O","-vtttvv----vtv-vtt","25x64x"],["6. Amendement C1 Asielzoekers ondersteunen in plaats van criminaliseren!","261110","O","-vvvvvt----tvv-vtv","25x64x"],["6. Amendement D Doe maar 150","261110","O","-vtttvv----vtv-vtt","25x64x"],["6. Amendement E Investeer in onze ouderen met gratis OV","261110","Z","-vtttvv----vtt-vtt","25x64x"],["6. Amendement F Red de Energiebank","261110","K","------------------",""],["6. Amendement G Zorg is een basisrecht: ook voor ongedocumenteerde mensen","261110","Z","-vtttvt----ttv-vtt","25x64x"],["6. Amendement H Kwijtschelding afvalstoffenheffing","261110","O","-vtttvv----ttv-vtt","25x64x"],["Abortuszorg voor elke Rotterdammer","261110","Z","-vtttvt----ttv-vtt","25x64x"],["Actieplan inburgering","261110","O","-tvvvvv----vvt-tvv","25x64x"],["Behoud de zorgrestaurant!","261110","Z","-vtttvv----vtv-vtt","25x64x"],["Behoud de zorgrestaurants!","261110","Z","-vtttvv----vtv-vtt","25x64x"],["Behoud gratis OV ouderen 1","261110","Z","-vtttvv----vtv-vtt","25x64x"],["Behoud gratis OV ouderen 2","261110","Z","------------------",""],["Behouden anti- drugscampagne","261110","O","-ttvtvv----vtt-ttt","25x64x"],["Behouden anti-drugscampagne","261110","O","-ttvtvv----vtt-ttt","25x64x"],["Behouden handgeld stadsmariniers","261110","F","-ttvtvv----vtv-ttt","25x64x"],["Bereik armoederegelingen vergroten via geloofsgemeenschappen","261110","Z","-vvvvvv----tvv-vvv","25x64x"],["Bescherm bestaand groen en volwassen bomen","261110","G","-vvvvvv----tvv-vvv","25x64x"],["Bescherm onze kinderen tegen criminele ronselaars","261110","Z","-vtttvv----ttv-vtt","25x64x"],["Bescherm onze kinderen tegen criminele ronselaars!","261110","O","-vtttvv----ttv-vtt","25x64x"],["Bestrijd eenzaamheid, geef ouderen meer bezoekruimte","261110","Z","-vtttvv----vtv-vtt","25x64x"],["Bezuinig niet op een schone straat","261110","F","-vtttvv----vtt-vtt","25x64x"],["Bezuinigen op stadsmariniers is bezuinigen op veiligheid","261110","F","-ttvtvv----vtv-ttt","25x64x"],["Bezuinigingen op stadsmariniers is bezuinigingen op veiligheid","261110","O","-ttvtvv----vtv-ttt","25x64x"],["Bied jongeren gelijke kansen","261110","O","-vvvvvt----tvv-vvv","25x64x"],["Bouwen in onze wijk? Dan iedereen rijk!","261110","R","-vvvvvv----vvv-vvv","25x64x"],["Breng het goedkopere RET-jaarabonnement terug!","261110","O","-vtttvt----vtv-vtt","25x64x"],["Communiceer met maatschappelijke initiatieven","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Dierenwelzijn begint bij een dierenarts voor iedereen","261110","G","-vvtvvt----vvv-vvv","25x64x"],["Doe maar 150","261110","O","-vtttvv----vtv-vtt","25x64x"],["Doorbouwfonds alleen gebruiken voor sociale huurwoningen","261110","R","-vtttvt----ttt-vtt","60v25x64x"],["Echt betaalbaar OV voor Rotterdammers","261110","O","-vtttvt----ttv-vtt","25x64x"],["Een basistarief voor een doorgaande reis","261110","O","-vtvtvv----vtv-ttt","25x64x"],["Eén basistarief voor één doorgaande reis","261110","F","-vtvtvv----vtv-ttt","25x64x"],["Geef Rotterdam in de toekomst ook investeringskracht","261110","O","-tvvvvv----vvt-tvv","25x64x"],["Geef betaalbare woningbouw voorrang bij vertraging","261110","R","-vtttvv----vtv-vtt","25x64x"],["Geef duidelijkheid over de toekomst van de West-Kruiskade","261110","O","-vtvtvv----vtv-vtt","25x64x"],["Geef sekswerkers zonder vast adres een briefadres","261110","H","-vvvvtv----tvv-vvv","25x64x"],["Geen appels met peren","261110","O","-vtvtvv----vtv-vtt","25x64x"],["Geen geldzorgen, maar kansen voor mbo'ers!","261110","Z","-vtttvt----ttv-vtt","25x64x"],["Geen geldzorgen, maar kansen voor mbo-ers!","261110","Z","-vtttvt----ttv-vtt","25x64x"],["Geen plannen over de wijk zonder de wijk","261110","K","-vvvvvv----vvv-vtv","25x64x"],["Geen tweede postkantoor","261110","O","-vtttvv----vtv-vtt","25x64x"],["Gemeentelijke panden voor Wonen Eerst","261110","O","-vtttvt----ttv-vtt","25x64x"],["Gevolgen ambtelijke reorganisatie inzichtelijk","261110","O","-vvvvvv----tvv-vvv","25x64x"],["Goud voor Oud","261110","O","-vvvtvv----vvv-vvv","25x64x"],["Gratis openbaar vervoer voor ouderen met een laag inkomen","261110","Z","-vtttvv----vtt-vtt","25x64x"],["Haal het maximale uit DIG","261110","O","-vvvvvt----tvv-vvv","25x64x"],["Help Rotterdammers de winter door","261110","O","-vtttvv----vtv-vtt","25x64x"],["Help dakloze geloofsgemeenschappen een dak te vinden","261110","O","-vvvvvv----tvv-vvv","25x64x"],["Het paard bepaalt zijn eigen vaart","261110","O","-vttttt----ttv-vtt","25x64x"],["Het stadhuis is van iedere Rotterdammer","261110","O","-vtttvt----ttv-vtt","25x64x"],["Hoeveel is substantieel?","261110","O","-vtvtvt----vtv-vtt","25x64x"],["Hulp terwijl je wacht","261110","O","-ttttvv----ttt-ttt","25x64x"],["INGETROKKEN 6. Amendement F Red de Energiebank","261110","K","------------------",""],["INGETROKKEN 6. Motie 08 Rotterdams geld, Rotterdams rendement","261110","F","------------------",""],["INGETROKKEN 6. Motie 12A Behoud gratis OV ouderen 2","261110","Z","------------------",""],["INGETROKKEN 6. Motie 53 Seksuele gezondheid mag niet wachten","261110","Z","------------------",""],["INGETROKKEN 6. Motie 64 Stop met Freddy","261110","O","------------------",""],["INGETROKKEN 6. Motie 97 Maak vroegsignalering persoonlijk","261110","O","------------------",""],["Iconische wijk met iconisch OV","261110","O","-tvvvvv----vvv-tvv","25x64x"],["Investeer gemeentebreed in een sterke sociale basis","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Investeer in onze ouderen met gratis OV","261110","Z","-vtttvv----vtt-vtt","25x64x"],["Inzet uitzonderingsmogelijkheid Energiewet bij netcongestie","261110","K","-ttttvv----vtt-ttt","25x64x"],["Je moet het op zijn minst proberen","261110","O","-vtttvv----vtv-vtt","25x64x"],["Kleine festivals, grote betekenis","261110","O","-vtvtvv----ttv-vtt","25x64x"],["Kom niet aan de politie!","261110","O","-tvvvvv----vvv-vvv","19x25x64x"],["Kruisplein op de schop? Even de rem erop!","261110","O","-vtvtvv----vtt-vtt","25x64x"],["Kwijtschelding afvalstoffenheffing","261110","O","-vtttvv----ttv-vtt","25x64x"],["Laat begeleiding van nieuwe leraren niet verdwijnen","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Laat de zij- instroom niet opdrogen","261110","O","-vtvtvv----vtv-vtt","25x64x"],["Laat gebedshuizen niet in de kou staan","261110","O","-vtvtvt----ttv-vtt","25x64x"],["Laat inkomensondersteunende maatregelen meestijgen met de prijzen!","261110","O","-vtttvv----ttv-vtt","25x64x"],["Laat kunstenaars niet in de kou zitten","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Lachgas is geen kinderspel","261110","Z","-ttttvv----vtv-vtt","25x64x"],["Maak budget voor dierenwelzijn zichtbaar in de dierenwelzijnsnota","261110","G","-vvtvvv----vvv-vvv","25x64x"],["Maak de gevolgen van ambtelijke reorganisatie inzichtelijk","261110","O","-vvvvvv----tvv-vvv","25x64x"],["Maak diversiteit en inclusie de norm","261110","O","-vtttvt----ttv-vtt","25x64x"],["Maak ruimte voor maatschappelijke parkeertarieven","261110","G","-vtvtvv----vtv-vtt","25x64x"],["Maak vroegsignalering persoonlijk","261110","O","------------------",""],["Media van en voor alle Rotterdammers","261110","O","-vtttvt----ttv-vtt","25x64x"],["Meet wat de verkeersmaatregelen in de praktijk opleveren","261110","V","-vvvvvv----vvv-vtv","25x64x"],["Meetbaar sneller vergunnen","261110","O","-ttttvv----vtt-ttt","25x64x"],["Met nieuwe energie aan tafel (deel 2): en rap een beetje!","261110","K","-ttttvv----vtv-ttt","25x64x"],["Minder regels, meer ruimte voor ondernemers","261110","H","-vtttvv----vtt-vtt","25x64x"],["Onderhoud waar het hardst nodig is","261110","O","-vtttvv----vtv-vtt","25x64x"],["Onderhoud waar het het hardst nodig is","261110","O","-vtttvv----vtv-vtt","25x64x"],["Ondermijningsmiddelen inzetten waar preventie begint","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Onderzoek P+R voorzieningen","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Onderzoek P+R- voorzieningen","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Onderzoek naar gratis openbaar vervoer voor alle Rotterdammers","261110","O","-vtttvv----ttv-vtt","25x64x"],["Onderzoek woningbouw mogelijkheden aan de randen van Rotterdam","261110","R","-vtttvv----vtt-vtt","25x64x"],["Onderzoek woningbouwmogelijkheden aan de randen van Rotterdam","261110","R","-vtttvv----vtt-vtt","25x64x"],["One Big Beautiful Bicycle Bill","261110","O","-vvvvtt----tvv-tvv","25x64x"],["Op naar de nul!","261110","O","-ttttvv----vtt-ttt","25x64x"],["Pak foute incassobureaus aan!","261110","O","-vtttvv----vtv-vtt","25x64x"],["Pilot voor aanjagers van voorzorgcirkels","261110","Z","-vvvvvv----vvv-vvv","25x64x"],["Publiek geld, concreet resultaat en grip voor Rotterdam","261110","F","-ttvtvv----vtt-vtt","25x64x"],["Red de Energiebank","261110","K","------------------",""],["Relatietherapie werkt","261110","H","-vtvtvv----ttt-vtt","25x64x"],["Rotterdam als European Capital of Democracy","261110","O","-tvtvvt----tvv-vvv","25x64x"],["Rotterdam geen wegwerp- stad","261110","V","-vvvvvt----tvv-vvv","25x64x"],["Rotterdam geen wegwerp-stad","261110","V","-vvvvvt----tvv-vvv","25x64x"],["Rotterdam herdenkt de Nakba, poging 2","261110","O","-vtttvt----ttv-vtt","25x64x"],["Rotterdams geld, Rotterdams rendement","261110","F","------------------",""],["Ruimte voor groen, oog voor veiligheid","261110","G","-vvvvvt----vvv-vvv","25x64x"],["Schaf de behandelkosten voor nadeelcompensatie af","261110","O","-vtvtvv----vtv-vtt","25x64x"],["Schipper mag ik overvaren, ja of nee?","261110","O","-vtttvv----vtv-vtt","25x64x"],["Schoon voor je geld","261110","F","-vtttvv----vtt-vtt","25x64x"],["Seksuele gezondheid mag niet wachten","261110","K","------------------",""],["Sluit aan bij Den Haag voor gratis OV voor minima","261110","O","-vtttvv----ttv-vtt","25x64x"],["Sneller van leeg pand naar levendige straat","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Starten en scalen naar een groene toekomst","261110","G","-tvvvvt----tvv-tvv","25x64x"],["Steun buurten en wijken om hun sociale basis te organiseren","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Stop met Freddy","261110","O","------------------",""],["Structurele aanpak grootschalige afvaldumpingen","261110","O","-ttttvv----vtv-vtt","25x64x"],["Studentenpsychologen in het MBO","261110","O","-vvvvvv----vvv-vvv","25x64x"],["Transparante netto kosten- batenanalyse migratie en opvang","261110","O","-tttttv----vtt-ttt","25x64x"],["Transparante netto kosten-batenanalyse migratie en opvang","261110","O","-tttttv----vtt-ttt","25x64x"],["Van lijntje naar liquidatie","261110","O","-vtvtvv----vtt-vtt","25x64x"],["Van signalen naar inzicht","261110","O","-vvvvvv----tvv-vvv","25x64x"],["Veilig naar de sportclub, gewoon zoals het hoort","261110","W","-vvvvvv----vvv-vvv","25x64x"],["Vergroot de bekendheid van huurrechten via wijkcampagnes","261110","W","-vtvtvv----vtv-vtt","25x64x"],["Verrijk de cirkel om het kind met kennis","261110","Z","-vvvvvv----vvv-vvv","25x64x"],["Versnelling van de CO2- reductie","261110","K","-vtttvt----ttv-vtt","25x64x"],["Versnelling van de CO2-reductie","261110","K","-vtttvt----ttv-vtt","25x64x"],["Versterk de ondersteuning van Rotterdammers met funderingsproblemen","261110","O","-vtttvv----vtt-vtt","25x64x"],["Voedselvisie niet alleen op papier","261110","O","-vvvvvt----tvv-vvv","25x64x"],["Volg het Jeugdoffensief","261110","Z","-vvvvvv----vvv-vvv","25x64x"],["Voor kunst en kerk","261110","O","-vvvvvv----tvv-vvv","25x64x"],["Weg met de kliklijn, vertrouwen in elkaar!","261110","V","-vtttvt----ttv-vtt","25x64x"],["Werk begint in de wijk!","261110","H","-vvvvvv----vvv-vvv","25x64x"],["Wie je bent, mag niets kosten","261110","O","-vtttvt----ttv-vtt","25x64x"],["Wijken verdienen dezelfde prioriteit","261110","O","-vtttvv----vtv-vtt","25x64x"],["Zicht op een veilige weg naar huis","261110","V","-vvvvvv----vvv-vvv","25x64x"],["Zorg is een basisrecht: ook voor ongedocumenteerde mensen","261110","Z","-vtttvt----ttv-vtt","25x64x"],["Abortuszorg waarborgen voor ongedocumenteerde mensen","261112","Z","-vtttvt----ttv-vtt","25x64x"],["Bezuinig niet op docenten op Zuid!","261112","F","-vtvtvv----vtv-vtt","25x64x"],["Burgerberaad NPRZ over Wonen!","261112","O","-vtttvv----ttv-vtt","25x64x"],["De Meent in stappen autoluw","261112","V","-vvvvtt----tvv-vvv","25x64x"],["De segmen-tering naar de nering zetten!","261112","O","-vtttvv----ttv-vtt","25x64x"],["Een breder fietspad op de Middellandstraat","261112","V","-vvvvtv----tvv-vvv","25x64x"],["Eerst de proef evalueren, dan besluiten over de blauwe lijnen","261112","O","-vvtvtv----tvv-vvv","25x64x"],["Geef duidelijkheid over de toekomst van de West-Kruiskade","261112","O","-vtvtvv----vtv-vtt","25x64x"],["Geen plannen over de wijk zonder de wijk","261112","O","-vvvvvv----vvv-vtv","25x64x"],["Geen tweede postkantoor","261112","O","-vtttvv----vtv-vtt","25x64x"],["Het paard bepaalt zijn eigen vaart","261112","O","-vttttt----ttv-vtt","25x64x"],["Iconische wijk met iconisch OV","261112","O","-tvvvvv----vvv-tvv","25x64x"],["Informele organisaties volwaardig partner","261112","O","-vvvvvv----vvv-vvv","25x64x"],["Kruisplein op de schop? Even de rem erop!","261112","O","-vtvtvv----vtt-vtt","25x64x"],["Meet wat de verkeersmaatregelen in de praktijk opleveren","261112","V","-vvvvvv----vvv-vtv","25x64x"],["Met nieuwe energie aan tafel (deel2): en rap een beetje!","261112","K","-ttttvv----vtv-ttt","25x64x"],["Naar een NPRZ 2.0: Samen met Zuid brengen we Zuid vooruit","261112","O","-tvvvvv----tvv-tvv","25x64x"],["Pijnverzachter 1","261112","O","-vtttvv----ttv-vtt","25x64x"],["Pijnverzachter 2","261112","O","-vtttvv----ttv-vtt","25x64x"],["Schaf de behandelkosten voor nadeelcompensatie af","261112","O","-vtvtvv----vtv-vtt","25x64x"],["Schipper mag ik overvaren, ja of nee","261112","O","-vtttvv----vtv-vtt","25x64x"],["Stop energiearmoede","261112","K","-vvvvvv----vvv-vtv","25x64x"],["Treurnis","261112","O","-vtttvv----vtt-vtt","25x64x"],["Wie komt naar Zuid?","261112","O","-tttttv----vtt-ttt","25x64x"]];
const RAADS_T={"16":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking","toel":"Behoud en versterking van de groene Parkhavenkade past bij de NHV-eis dat natuur langs de Maasoever niet verder afneemt; direct relevant voor de kap bij de Parkkade."},"69":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toel":"De aanleg van een nieuw park vergroot het stedelijk ecosysteem, conform het NHV-hersteldoel voor steden."},"99":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking","toel":"Meer bomen tegen hittestress vergroot de boomkroonbedekking en verkoeling, conform de NHV-doelen."},"100":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking","toel":"Behoud van het bomenaantal sluit direct aan op de NHV-eis dat de boomkroonbedekking in de stad niet verder afneemt."},"119":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking","toel":"Bredere boomspiegels geven bomen meer wortelruimte en een betere overlevingskans, conform de NHV-doelen voor gezonde stadsbomen."},"128":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toel":"Geveltuinen vergroenen de straat op kleine schaal en voeden bestuivers, in lijn met het NHV-hersteldoel voor stedelijke ecosystemen."},"129":{"rn":"voor","rnm":"Meer bloei en minder maaien versterken de stadsnatuur, bijen en bestuivers, in lijn met de doelen van Stichting Rotterdam Natuurlijk!","nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toel":"De NHV gebiedt dat natuur in steden niet verder afneemt en de boomkroonbedekking tot 2030 niet kleiner wordt; bloemrijk maaibeheer vergroot het voedsel voor bestuivers, waarvan de aantallen vanaf 2030 moeten toenemen.","ind":"T. de Haan (D66) en M.Y. Morkoç (PRO)","college":{"standpunt":"voor","toelichting":"Portefeuillehouder Biesheuvel (Klimaat, Circulair en Buitenruimte) houdt de motie aan om het effect van aangepast maaibeheer in de praktijk af te wachten."},"bron":"https://gemeenteraad.rotterdam.nl/Reports/Item/63a589b4-6718-4942-9e75-faaae4a7c136","bronlabel":"RIS Rotterdam (iBabs, besluit 26bb001803)"},"183":{"rn":null,"rnm":null,"nhv":"neutraal","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toel":"Motie over de volgorde van bouwen en slopen in het Sportdorp (Zuid); voorkomt dat er tijdelijk groen en gebouwen verdwijnen zonder vervanging, maar borgt groen niet expliciet.","ind":null,"college":null,"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-11-juni-2026/","bronlabel":"Persberichten Rotterdam, besluiten 11-6-2026"},"429":{"rn":"tegen","rnm":"Stichting Rotterdam Natuurlijk! signaleert dat bouwprojecten in Rotterdam vaak 'met te weinig oog voor groen' verdichten en dat het areaal openbaar groen niet stadsbreed netto gemeten kan worden. Verdichting zonder harde groenborging wijst de stichting af.","nhv":"neutraal","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking in steden","toel":"Verdichting is onder de NHV alleen conform als de boomkroonbedekking en de stedelijke natuur niet afnemen. De motie borgt dit niet expliciet; de conformiteit volgt uit het omgevingsplan per wijk.","ind":null,"college":null,"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-15-oktober-2026/","bronlabel":"Persberichten Rotterdam, besluiten 15-10-2026"},"463":{"rn":null,"rnm":null,"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toel":"Een voedselstrategie met lokale, plantaardige productie vermindert landgebruik en klimaatimpact en ondersteunt de klimaat- en natuurdoelen die de NHV voor steden en landbouwgebieden stelt.","ind":null,"college":null,"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-15-oktober-2026/","bronlabel":"Persberichten Rotterdam, besluiten 15-10-2026"},"525":{"nhv":"conform","bev":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking","toel":"Bescherming van volwassen bomen en bestaand groen bij gebiedsontwikkelingen is conform de NHV-doelen van geen afname van groen en boomkroonbedekking; de motie noemt expliciet methodieken zoals i-Tree."}};
const RAADS_C=[{"id":"p2","titel":"Motie: Rotterdam, stad van de kleine mantelmeeuw (Nota Dierenwelzijn)","datum":"2025-10-16","onderwerp":"Natuur","indieners":"M.Y. Morkoç ea (fractie GroenLinks, raadsperiode 2022-2026)","uitslag":"Aangenomen","stemverdelingBekend":false,"partijStandpunt":{},"nhv":{"status":"conform","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Het benoemen van de officiële stadsvogel in gemeentelijke kanalen versterkt de aandacht voor het stedelijk ecosysteem (haven, Maas, daken), passend bij het NHV-hersteldoel voor steden."},"bron":"https://gemeenteraad.rotterdam.nl/Reports/Item/b827e529-3e85-473f-81eb-c1b722d112fe","bronLabel":"RIS Rotterdam (iBabs, besluit 25bb007570)"},{"id":"p3","titel":"Grondexploitatie Zonnepark Oranjeheuvel geopend","datum":"2026-01-29","onderwerp":"Energie","indieners":"College van B&W (raadsvoorstel)","uitslag":"Geopend","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de opening van de grondexploitatie voor, als start van de realisatie van het zonnepark."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Zonnepark op een bestaand terrein: het netto effect op de boomkroonbedekking en stedelijke natuur is in het besluit niet gerapporteerd; conformiteit volgt uit omgevingsplan en herstelmaatregelen."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-29-januari-2026/","bronLabel":"Persberichten Rotterdam, besluiten 29-1-2026"},{"id":"p4","titel":"Herstelbesluit bestemmingsplan Parkhaven: 650 woningen in acht woontorens bij de Euromast","datum":"2025-12-04","onderwerp":"Ruimtelijke ontwikkeling","indieners":"Raad van de gemeente Rotterdam, na de tussenuitspraak van de Raad van State (9 juli 2025)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"rn":"tegen","rnMotivatie":"Stichting Rotterdam Natuurlijk! voerde beroep tegen het plan: bij Parkhaven 19 verdwijnen volgens de kapvergunning 159 bomen en 550 m2 bosplantsoen. De stichting strijdt al jaren tegen het verlies van volwassen bomen zonder geborgde, gelijkwaardige herplant.","college":{"standpunt":"voor","toelichting":"Raad en college herstellen het plan conform de eisen van de Raad van State, waaronder borging van de hoogwaardige groene inrichting van de kade, de oever en de omgeving van de Euromast."},"nhv":{"status":"strijdig","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking in steden","toelichting":"De kap van 159 bomen en 550 m2 bosplantsoen bij Parkhaven 19 verkleent de boomkroonbedekking in het stedelijk gebied. Wel is een herplantplicht van minimaal 236 bomen vastgelegd (voorschriften Opa 5.1.1), maar die bestaat vooral uit kleinere boomklassen: volgroeid wordt het oude kroonniveau naar verwachting niet gehaald; het niet-verslechteringsbeginsel uit de NHV is niet expliciet getoetst."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-4-december-2025/","bronLabel":"Persberichten Rotterdam, besluiten 4-12-2025"},{"id":"p8","titel":"Toekomstvisie Groene Waterstad 2050 'Rotterdam gaat voor groen' en Vuistregels voor Groen & Water","datum":"2025-12-04","onderwerp":"Groen","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de toekomstvisie voor groen en water in 2050 voor, met vuistregels die bij nieuwe plannen leiden voor hoeveel groen en water een gebied minimaal krijgt."},"nhv":{"status":"conform","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"De visie zet in op een robuuste groen- en waterstructuur en vuistregels die groen in nieuwe ontwikkelingen borgen; daarmee ondersteunt zij het NHV-hersteldoel voor stedelijke ecosystemen en het beginsel dat de boomkroonbedekking niet verder afneemt."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-4-december-2025/","bronLabel":"Persberichten Rotterdam, besluiten 4-12-2025"},{"id":"p9","titel":"Motie: Bescherm Rotterdamse bomen (onderzoek kapvergunning voor particulieren)","datum":"2020-12-17","onderwerp":"Bomen","indieners":"GroenLinks, D66, ChristenUnie en SGP","uitslag":"Aangenomen","stemverdelingBekend":false,"partijStandpunt":{},"nhv":{"status":"conform","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - geen afname boomkroonbedekking in steden","toelichting":"Sinds 2012 kunnen particulieren bomen op eigen grond zonder vergunning kappen. De aangenomen motie laat B&W onderzoeken of de kapvergunning voor particulieren terugkeert; betere bescherming van bomen sluit aan bij het NHV-doel dat de boomkroonbedekking in steden niet verder afneemt. Aanleiding was de kap van een 180 jaar oude rode beuk in Kralingen."},"bron":"https://www.desteronline.nl/motie-bescherm-rotterdamse-bomen-aangenomen/","bronLabel":"De Ster Online (motie aangenomen 17-12-2020)"},{"id":"p10","titel":"Wijzigingsbesluit bestemmingsplan Merwe-Vierhavens (M4H)","datum":"2026-06-11","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (wijzigingsbesluit)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad het wijzigingsbesluit voor het bestemmingsplan Merwe-Vierhavens voor, als stap in de transitie van havengebied naar gemengd werk- en woongebied."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Transitie van havengebied naar woon-werkgebied; het netto-effect op de boomkroonbedekking en stedelijke natuur is in het besluit niet gerapporteerd. Groenborging volgt uit latere planstappen per deelgebied."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-11-juni-2026/","bronLabel":"Persberichten Rotterdam, besluiten 11-6-2026"},{"id":"p11","titel":"Ambitiedocument Stadiondriehoek (ontwikkeling rond De Kuip na vernietiging Feyenoord City)","datum":"2026-06-11","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad het ambitiedocument voor de Stadiondriehoek voor, het gebied rond De Kuip dat na de vernietiging van bestemmingsplan Feyenoord City opnieuw wordt opgepakt."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Ambitiedocument zonder concrete bouwplannen of groencijfers; de effecten op groen en boomkroonbedekking volgen in latere planstappen en bestemmingsplannen."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-11-juni-2026/","bronLabel":"Persberichten Rotterdam, besluiten 11-6-2026"},{"id":"p12","titel":"Bestemmingsplan Rosestraat vastgesteld","datum":"2026-06-11","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad het bestemmingsplan Rosestraat voor."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Ruimtelijk plan zonder gerapporteerde effecten op boomkroonbedekking of stedelijke natuur; toetsing aan de NHV volgt per omgevingsvergunning."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-11-juni-2026/","bronLabel":"Persberichten Rotterdam, besluiten 11-6-2026"},{"id":"p13","titel":"Projectambitiedocument Aarhof en Imkerstraat Zevenkamp (met motie Meer woningen in Zevenkamp)","datum":"2026-06-11","onderwerp":"Wonen","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad het projectambitiedocument voor Aarhof en Imkerstraat voor; de raad nam hierbij de motie 'Meer woningen in Zevenkamp' aan."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Woonbouwopgave in Zevenkamp; het netto-effect op groen en boomkroonbedekking is in het besluit niet gerapporteerd."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-11-juni-2026/","bronLabel":"Persberichten Rotterdam, besluiten 11-6-2026"},{"id":"p15","titel":"Omgevingsplan Rotterdam gewijzigd ten behoeve van project Robbennoordplein","datum":"2026-09-10","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de wijziging van het omgevingsplan voor het project Robbennoordplein voor."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Omgevingsplanwijziging voor woningbouw; het netto-effect op boomkroonbedekking en stedelijke natuur is in het besluit niet gerapporteerd."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-10-september-2026/","bronLabel":"Persberichten Rotterdam, besluiten 10-9-2026"},{"id":"p16","titel":"Initiatiefvoorstel: Visie op een gezonde voedselomgeving in Rotterdam","datum":"2026-09-10","onderwerp":"Voedsel","indieners":"K. Kockelkoren en D. de Bruijn (initiatiefvoorstel)","uitslag":"Aangenomen","stemverdelingBekend":false,"partijStandpunt":{},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Het initiatiefvoorstel richt zich op een gezonde voedselomgeving en minder reclame voor ongezond voedsel; de directe effecten op groen, bomen en de NHV-doelen zijn beperkt en niet gerapporteerd."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-10-september-2026/","bronLabel":"Persberichten Rotterdam, besluiten 10-9-2026"},{"id":"p7","titel":"Omgevingsplan Rotterdam gewijzigd, ten behoeve van Bedrijventerrein Hoeksebaan","datum":"2026-10-15","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (voorstel, incl. welstandsparagraaf)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de omgevingsplanwijziging voor om de realisatie van het bedrijventerrein mogelijk te maken."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Verharding voor een bedrijventerrein; het netto effect op de boomkroonbedekking en stedelijke natuur is in het besluit niet gerapporteerd."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-15-oktober-2026/","bronLabel":"Persberichten Rotterdam, besluiten 15-10-2026"},{"id":"p17","titel":"Partiële herziening Omgevingsvisie Rotterdam en Gebiedsuitwerking Oostflank (30.000 woningen, Derde Stadsbrug, volkstuinen De Esch)","datum":"2023-12-21","onderwerp":"Ruimtelijke ontwikkeling","indieners":"College van B&W (raadsvoorstel 23bb007325)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de eerste herziening van de Omgevingsvisie Rotterdam met de Gebiedsuitwerking Oostflank voor: 30.000 woningen in het gebied rond De Esch, Nesselande en Prins Alexander, plus de Derde Stadsbrug."},"nhv":{"status":"strijdig","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"In de gebiedsuitwerking verdwijnen de volkstuincomplexen ATV Kweeklust en ATV Ommoord (De Esch) over tien jaar voor woningbouw en sportvelden; VTV De Venhoeve blijft na zienswijzen en de motie 'Viva la Volkstuin' gehandhaafd, maar wordt kleiner. Verlies van volkstuinen is netto verlies van stedelijk groen en strijdig met de NHV-hersteldoelen; over de totale groenbalans van het gebied rapporteert het besluit niet af."},"bron":"https://www.vandaagenmorgen.nl/nieuws/10357/besluiten-gemeenteraad-21-december-derde-stadsbrug-visie-volkstuinen-grondwet-artikel-1-oosterflank","bronLabel":"Vandaagenmorgen, besluiten raad 21-12-2023"},{"id":"p18","titel":"Visie Volkstuinen 'Meer groen voor meer Rotterdammers' (met moties over wachtlijsten en tuintjes)","datum":"2023-12-21","onderwerp":"Groen","indieners":"College van B&W (raadsvoorstel)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad de volkstuinenvisie 'Meer groen voor meer Rotterdammers' voor; de raad nam hierbij de moties 'Ik heb een tuintje in mijn organisatie' en 'Wachtlijst-tuineren - alvast een zaadje planten' aan."},"nhv":{"status":"conform","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"De visie zet in op behoud en uitbreiding van volkstuinen als stedelijk groen en rekent wachtlijsten af; dat sluit aan op de NHV-doelstelling van geen nettoverlies en herstel van stedelijke groene ecosystemen."},"bron":"https://www.vandaagenmorgen.nl/nieuws/10357/besluiten-gemeenteraad-21-december-derde-stadsbrug-visie-volkstuinen-grondwet-artikel-1-oosterflank","bronLabel":"Vandaagenmorgen, besluiten raad 21-12-2023"},{"id":"p19","titel":"Bestemmingsplan Pompenburg vastgesteld (met grondexploitatie en moties over geluid en veiligheid)","datum":"2026-02-26","onderwerp":"Wonen","indieners":"College van B&W (raadsvoorstel 26bb001075, herziene versie)","uitslag":"Vastgesteld","stemverdelingBekend":false,"partijStandpunt":{},"college":{"standpunt":"voor","toelichting":"B&W leggen de raad het herziene bestemmingsplan Pompenburg voor: de gebiedsontwikkeling tussen Hofplein/Hofbogen en Goudsesingel met ruim 1.100 woningen. In de commissie en de subcommissie bestemmingsplannen zijn 21 zienswijzen behandeld en hebben 7 insprekers zich uitgesproken; de raad nam hierbij moties aan over informatiedeling, geluidsisolatie en verkeersveiligheid (Stroveer)."},"nhv":{"status":"neutraal","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Verdichting in bestaand stedelijk gebied; het netto-effect op groen en boomkroonbedekking is in het besluit niet gerapporteerd. Over de bekende Pompenburgplataan is eerder (raad 20-2-2025) een aparte motie 'De Pompenburgplataan' aangenomen."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-26-februari-2026/","bronLabel":"Persberichten Rotterdam, besluiten 26-2-2026"},{"id":"p20","titel":"Burgerinitiatief Lloydpark: maak van het Lloyd Multiplein een stadspark","datum":"2022-09-29","onderwerp":"Groen","indieners":"Bewonersinitiatief Lloydpark (met steun van Stichting Rotterdam Natuurlijk!)","uitslag":"In behandeling genomen","stemverdelingBekend":false,"partijStandpunt":{},"rn":"voor","rnMotivatie":"Stichting Rotterdam Natuurlijk! steunt het burgerinitiatief: op de verstene asfaltvlakte van het Lloyd Multiplein (de voormalige zwembadlocatie, wijk Rotterdam-Lloyd) moet een stadspark komen met bomen, een vijver, perken en bloemen, met ruimte voor culturele evenementen zoals de Parade. De initiatiefnemers overhandigden op 14 september 2022 ruim 200 handtekeningen aan de commissie Bouwen, Wonen en Buitenruimte; op 29 september 2022 nam de raad het burgerinitiatief (verzoek 22bb005883, beleidsveld Buitenruimte) in behandeling.","nhv":{"status":"conform","bepaling":"Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen","toelichting":"Een nieuw stadspark op het Lloyd Multiplein voegt bomen en groen toe in een dichtbebouwde, verstene omgeving (Lloydkwartier) en sluit aan op de NHV-doelen van herstel van stedelijke ecosystemen en geen nettoverlies van boomkroonbedekking. Laatste stand: in het afdoeningsvoorstel van wethouder Zeegers (commissie BWB, 27 maart 2024) acht het college het burgerinitiatief niet uitvoerbaar; het plan dient sindsdien als inspiratiedocument, onder meer bij het onderzoek naar nieuwe kermislocaties."},"bron":"https://persberichtenrotterdam.nl/persberichten/besluiten-gemeenteraadsvergadering-29-september-2022/","bronLabel":"Persberichten Rotterdam, besluiten 29-9-2022"}];

/* Onderwerpcodes uit de automatische classificatie van de motietitels. */
const ONDERWERP_NL: Record<string, string> = {
  G: "Groen & bomen", K: "Klimaat & energie", R: "Ruimte & bouwen", W: "Wonen",
  V: "Verkeer & mobiliteit", Z: "Zorg & samenleven", F: "Financiën",
  H: "Haven & economie", O: "Overig",
};

/* Is dit voorstel relevant voor de doelstellingen en statuten van Stichting
   Rotterdam Natuurlijk! (rotterdamnatuurlijk.nl/doel-van-de-stichting)?
   Statutaire doelen: behouden en bevorderen van ruimte voor water en
   natuur, open water, openbaar groen en recreatie, en het tegenhouden van
   plans waarbij openbaar groen wordt vervangen door bebouwing; daarnaast
   aandacht voor luchtkwaliteit (WHO-omgevingswaarden). Een voorstel telt
   mee als er een expliciet RN-standpunt is, als het onderwerp Groen,
   Bomen of Natuur is, of als de titel op een statutair thema matcht. */
const RN_RE = /(boom|bomen|groen|natuur|park(?!er)|volkstuin|tuin|bos|biodivers|ecolog|vergroen|snoei|bloeien|kapvergun|luchtkwaliteit|lucht\b|water|recreatie|buitenruimte)/i;
function rnRelevant(v: Voorstel): boolean {
  if (v.rn) return true;
  const t = v.titel.toLowerCase();
  if (t.includes("zonnepark")) return false;
  /* Parkeerbeleid valt buiten de statuten; Parkhaven- en groenmoties
     over parkeren (de eigen zaak van de stichting) blijven wel meetellen. */
  if (/parkeer|parkeren/.test(t) && !/(parkhaven|parkkade|groen|boom|bomen|natuur|volkstuin|tuin|bos)/.test(t)) return false;
  if (["Groen & bomen", "Natuur", "Groen", "Bomen"].includes(v.onderwerp)) return true;
  return RN_RE.test(t);
}

/* Zetelt dit lid op datum d? Wethouders tot hun termijn eindigt; raadsleden
   uit de vorige periode vallen weg na hun laatst geregistreerde stem
   vóór 18 maart 2026 (overgang naar de nieuwe raadsperiode). */
function actiefOp(l: Lid, d: string): boolean {
  if (!l.van || d < l.van) return false;
  if (l.rol === "wethouder") return !l.tot || d <= l.tot;
  return !(l.tot && d > l.tot && l.tot < "2026-03-18");
}

/* Partij van een lid op een bepaalde datum. Leden die midden in de
   raadsperiode van partij wisselden (zoals de PvdD-leden en 50PLUS
   in 2022-2026 die in februari 2026 eigen fracties vormden) hebben
   een partijHistorie; die is leidend voor stemmen uit die tijd. */
function partijOp(l: Lid, d: string): string {
  const h = l.partijHistorie;
  if (!h || h.length === 0) return l.partij;
  let partij = l.partij;
  for (const seg of h) {
    if (d >= seg[0]) partij = seg[1];
    else break;
  }
  return partij;
}

/* Zat dit lid ooit (in de dataset) voor deze partij in de raad? */
function lidHadPartij(l: Lid, p: string): boolean {
  return l.partij === p || (l.partijHistorie || []).some((seg) => seg[1] === p);
}

const LEDEN: Lid[] = RAADS_L.map((l: any, i: number) => ({
  id: "r" + i,
  naam: l[0] as string,
  partij: l[1] as string,
  rol: (l[2] === "w" ? "wethouder" : "raadslid") as Lid["rol"],
  van: (l[3] as string) || undefined,
  tot: (l[4] as string) || undefined,
  portefeuille: (l[5] as string) || undefined,
  coalitie: l[6] === 1,
  zetels: l[7] as number,
  partijHistorie: (l[8] as string | undefined)
    ? (l[8] as string).split("|").map((s: string) => {
        const i = s.indexOf(":");
        return [s.slice(0, i), s.slice(i + 1)] as [string, string];
      })
    : undefined,
}));

const VOORSTELLEN: Voorstel[] = RAADS_M.map((m: any, i: number) => {
  const datum = "20" + m[1].slice(0, 2) + "-" + m[1].slice(2, 4) + "-" + m[1].slice(4);
  const partijStandpunt: Record<string, Stem> = {};
  RAADS_P.forEach((p: string, j: number) => {
    const c = (m[3] as string)[j];
    if (c === "v") partijStandpunt[p] = "voor";
    else if (c === "t") partijStandpunt[p] = "tegen";
  });
  const stemmen: Record<string, Stem> = {};
  LEDEN.forEach((l, k) => {
    if (actiefOp(l, datum) && partijStandpunt[partijOp(l, datum)]) stemmen[l.id] = partijStandpunt[partijOp(l, datum)];
  });
  ((m[4] as string).match(/\d+[vtx]/g) || []).forEach((e: string) => {
    const k = parseInt(e, 10);
    if (e.slice(-1) === "x") delete stemmen["r" + k];
    else stemmen["r" + k] = e.slice(-1) === "v" ? "voor" : "tegen";
  });
  let nVoor = 0, nTegen = 0;
  Object.values(stemmen).forEach((s) => { if (s === "voor") nVoor++; else if (s === "tegen") nTegen++; });
  const t = (RAADS_T as Record<string, any>)[String(i)] || {};
  return {
    id: "m" + i,
    titel: m[0] as string,
    datum,
    onderwerp: ONDERWERP_NL[m[2] as string] || "Overig",
    indieners: t.ind || undefined,
    uitslag: nVoor + nTegen === 0 ? "Nog niet gepubliceerd" : nVoor > nTegen ? "Aangenomen" : "Verworpen",
    stemverdelingBekend: nVoor + nTegen > 0,
    partijStandpunt,
    stemmen,
    college: t.college,
    rn: t.rn,
    rnMotivatie: t.rnm,
    nhv: {
      status: (t.nhv || "neutraal") as "conform" | "strijdig" | "neutraal",
      bepaling: t.bev || "Art. 8 Verordening (EU) 2024/1991 (NHV) - stedelijke ecosystemen",
      toelichting: t.toel || "Voor dit voorstel is nog geen NHV-toetsing vastgesteld.",
    },
    bron: t.bron || "https://openbesluitvorming.nl/?query=" + encodeURIComponent(m[0] as string) + "&organization=rotterdam",
    bronLabel: t.bronlabel || "OpenBesluitvorming (Woozi)",
  };
}).concat(RAADS_C as unknown as Voorstel[]);

/* Bomenbestand openbaar gebied (beheer Stadsbeheer, excl. bosplantsoen).
   stand = bomen in beheer aan het einde van het jaar (= per 1 januari van het
   jaar erna), volgens de jaarlijkse bomenbalans: brief 2021-2022: 163.378 ->
   165.972; bomenbalans 2024, tabel 3: 168.061 (1-1-2024) -> 168.597
   (1-1-2025), mutatie +536; 2025: +1.155 -> 169.752 (per 1-1-2026).
   Geplant = totaal nieuw aangeplante bomen (2024: 3.050); gekapt = gerooide
   bomen volgens het inboetprogramma (2024: 1.223 gerooid, 1.008 vervangen).
   Let op: geplant - gekapt is NIET de jaarmutatie van de stand; bomen
   verdwijnen ook via ruimtelijke projecten, uitgifte en overdracht van gebied
   (bomenbalans 2024, toelichting bij tabel 3). 2023: aanplant en kap niet
   afzonderlijk gepubliceerd; aanplant 2025 volgt in de bomenbalans 2025.
   2025: 2.959 bomen in verleende kapvergunningen, geteld in de officiële
   besluiten (gemeentebladpublicaties, zoek.officielebekendmakingen.nl;
   verzameld door Stichting Rotterdam Natuurlijk!). */
const BOMEN_TREND: { jaar: string; geplant: number | null; gekapt: number | null; stand: number }[] = [
  { jaar: "2021", geplant: 3210, gekapt: 2491, stand: 164082 },
  { jaar: "2022", geplant: 2946, gekapt: 2781, stand: 165972 },
  { jaar: "2023", geplant: null, gekapt: null, stand: 168061 },
  { jaar: "2024", geplant: 3050, gekapt: 1223, stand: 168597 },
  { jaar: "2025", geplant: null, gekapt: 2959, stand: 169752 },
];

const NETTO_TOENAME_2025 = 1155; // bomenbalans 2025
/* NHV-nulpunt: 18 augustus 2024 (inwerkingtreding Verordening (EU) 2024/1991).
   Art. 8: geen nettoverlies van stedelijk groen en boomkroonbedekking t.o.v. 2024,
   hermeting door de EU (Copernicus, nulmeting 2024) vanaf 2030.
   Lokaal ijkpunt: bomenbalans openbaar gebied, dichtstbijzijnde meting vóór het
   nulpunt is 1 januari 2024 (bomenbalans 2023). Cijfers: bomenbalans 2024 en 2025. */
const NHV_NULPUNT = {
  datum: "18 augustus 2024",
  start: 168061, // 1 januari 2024 (bomenbalans 2023)
  mutatie2024: 536,
  mutatie2025: 1155,
  stand: 169752, // bomenbalans 2025 (peildatum 1 januari 2026)
  get nettoSinds() { return this.stand - this.start; }, // +1.691 netto sinds het nulpuntjaar
  voortgangPct: 35, // tijdlijn 18-8-2024 -> nu -> 31-12-2030
};
const BOMEN_KAP_2025 = 2959; // verleende kapvergunningen 2025, geteld in officiële besluiten (gemeenteblad); verzameld door Stichting Rotterdam Natuurlijk!
const BOMEN_TOTAAL_INCL_BOS = 683700; // incl. bosplantsoen e.a., bomenbalans 2025
const INWONERS = 672565; // 1 januari 2025
// Boomkroonoppervlakte volgens de NHV-maatstaf (Klimaateffectatlas "Bomen per buurt", actualiteit april 2025)
const KROON_OPP_M2 = 29533306; // totale boomkroonoppervlakte gemeente Rotterdam (som van alle buurten)
const KROON_OPP_HA = Math.round(KROON_OPP_M2 / 10000); // circa 2.953 hectare
const GEMEENTE_OPP_M2 = 294298579; // oppervlakte gemeente Rotterdam incl. havengebied
const KROON_PCT_GEMEENTE = ((100 * KROON_OPP_M2) / GEMEENTE_OPP_M2).toFixed(1).replace(".", ","); // 10,0%
const KROON_BRON = "https://www.klimaateffectatlas.nl/nl/boomkroonbedekking";
// Detailuitsplitsingen (zelfde meting, april 2025): sommatie per buurt van de Klimaateffectatlas
const KROON_M2_PER_INWONER = (KROON_OPP_M2 / INWONERS).toFixed(1).replace(".", ","); // m2 boomkroon per Rotterdammer
const KROON_PER_TYPE: { label: string; ha: number; deel: number }[] = [
  { label: "Openbaar gebied (parken, plantsoenen, straatbomen)", ha: 2139, deel: 72 },
  { label: "Particulier terrein (tuinen, bedrijfsterreinen)", ha: 516, deel: 17 },
  { label: "Boven water (Maas, singels, vijvers)", ha: 204, deel: 7 },
  { label: "Overig (bebouwd, in transitie, agrarisch)", ha: 94, deel: 3 },
];
const KROON_PER_WIJK: { wijk: string; pct: number; ha: number }[] = [
  { wijk: "Kralingen-Crooswijk", pct: 30.9, ha: 395 },
  { wijk: "Charlois", pct: 26.5, ha: 315 },
  { wijk: "Oud-Noord", pct: 22.8, ha: 122 },
  { wijk: "Hoogvliet", pct: 22.5, ha: 233 },
  { wijk: "Pernis", pct: 22.1, ha: 36 },
  { wijk: "Hillegersberg-Schiebroek", pct: 21.8, ha: 289 },
  { wijk: "IJsselmonde", pct: 20.2, ha: 264 },
  { wijk: "Prins Alexander", pct: 19.9, ha: 370 },
  { wijk: "Rotterdam West", pct: 16.8, ha: 100 },
  { wijk: "Rotterdam Centrum", pct: 15.4, ha: 75 },
  { wijk: "Overschie", pct: 13.8, ha: 217 },
  { wijk: "Feijenoord", pct: 11.6, ha: 99 },
  { wijk: "Rozenburg (incl. havenweg)", pct: 6.8, ha: 126 },
  { wijk: "Haven- en bedrijventerreinen", pct: 2.0, ha: 310 },
];
// Wijkinfo voor de kaart: bedekking (april 2025), oppervlakte en mutatie bomenbestand 2025 (bomenbalans)
const WIJK_INFO: Record<string, { naam: string; pct: number; ha: number; opp: string; mutatie?: string }> = {
  "01": { naam: "Rotterdam Centrum", pct: 15.4, ha: 75, opp: "4,9 km2" },
  "03": { naam: "Rotterdam West", pct: 16.8, ha: 100, opp: "6,0 km2" },
  "04": { naam: "Overschie", pct: 13.8, ha: 217, opp: "15,9 km2", mutatie: "+325 bomen" },
  "05": { naam: "Oud-Noord", pct: 22.8, ha: 122, opp: "5,3 km2" },
  "06": { naam: "Hillegersberg-Schiebroek", pct: 21.8, ha: 289, opp: "13,3 km2", mutatie: "+290 bomen" },
  "08": { naam: "Kralingen-Crooswijk", pct: 30.9, ha: 395, opp: "12,8 km2", mutatie: "-80 bomen (177 dode/gevaarlijke bomen verwijderd)" },
  "10": { naam: "Feijenoord", pct: 11.6, ha: 99, opp: "8,5 km2" },
  "12": { naam: "IJsselmonde", pct: 20.2, ha: 264, opp: "13,1 km2" },
  "13": { naam: "Pernis", pct: 22.1, ha: 36, opp: "1,6 km2" },
  "14": { naam: "Prins Alexander", pct: 19.9, ha: 370, opp: "18,6 km2" },
  "15": { naam: "Charlois", pct: 26.5, ha: 315, opp: "11,9 km2", mutatie: "+170 bomen" },
  "16": { naam: "Hoogvliet", pct: 22.5, ha: 233, opp: "10,4 km2" },
  "17": { naam: "Rozenburg", pct: 6.8, ha: 126, opp: "18,7 km2" },
  "HAV": { naam: "Haven- en bedrijventerreinen", pct: 2.0, ha: 310, opp: "153,3 km2" },
};
/* Inwoners per wijk per 1 januari 2025 (bron: OIS/wijkprofiel.rotterdam.nl,
   bewerking BRP: Centrum 42.082, Delfshaven/Rotterdam West 76.883, Overschie
   20.693, Noord 52.306, Hillegersberg-Schiebroek 44.887, Kralingen-Crooswijk
   55.885, Feijenoord 80.723, IJsselmonde 63.358, Pernis 4.900, Prins Alexander
   97.807, Charlois 70.483, Hoogvliet 36.369, Rozenburg 12.550). Haven- en
   bedrijventerreinen is vrijwel onbewoond. */
const WIJK_INWONERS: Record<string, number> = {
  "01": 42082, "03": 76883, "04": 20693, "05": 52306, "06": 44887,
  "08": 55885, "10": 80723, "12": 63358, "13": 4900, "14": 97807,
  "15": 70483, "16": 36369, "17": 12550, HAV: 0,
};
/* Gemiddelde boomkroonoppervlakte per boom (m2) in Rotterdam: totale
   kroonoppervlakte (Klimaateffectatlas, april 2025) gedeeld door het
   bomenbestand incl. bosplantsoen (bomenbalans 2025). Gebruikt om per wijk
   een bomenaantal te schatten; de bomenbalans publiceert geen aantallen per wijk. */
const GEM_KROON_PER_BOOM = Math.round(KROON_OPP_M2 / BOMEN_TOTAAL_INCL_BOS); // ±43 m2 kroon per boom
/* BOOMBATEN-BALANS. Harde aantallen uit het officiële bomenregister van de
   gemeente Rotterdam (ArcGIS-laag "Bomen", diensten.rotterdam.nl, dagelijks
   bijgewerkt; geraadpleegd 15-11-2026). Per boom is het kroonoppervlak
   berekend als pi x (KROONOMVANG / 2)^2, met KROONOMVANG = gemeten
   kroonbreedte in meters. "Niet aanwezig" = verwijderde bomen; het register
   noteert de mutatiedatum van verwijdering pas sinds 2026, dus de kap-kant
   van de balans beslaat 2026 tot en met 15 november 2026. */
const BOMEN_REGISTER = {
  aanwezigN: 193988, // aanwezige bomen in het register
  aanwezigHa: 998.5, // hun gezamenlijk kroonoppervlak
  gemKroonM2: 52.2, // gemiddeld kroonoppervlak per registerboom
};

/* LIVE-KOPPELING: officiële open data van de gemeente Rotterdam (ArcGIS), rechtstreeks
   in de browser op te halen; beide servers staan browserverbindingen toe.
   - Bomenregister: aantal aanwezige bomen in het openbare bomenbestand.
   - Kapvergunningenregister: alle kapvergunningen voor openbare bomen, met soort,
     maatregel, status en aanvraagdatum. */
const LIVE_BOMEN_URL =
  "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0/query?where=AANWEZIGHEID%3D%27Aanwezig%27&returnCountOnly=true&f=json";
const LIVE_KAP_URL =
  "https://services.arcgis.com/zP1tGdLpGvt2qNJ6/arcgis/rest/services/Kapvergunningen_bomen_openbaar/FeatureServer/0/query?where=1%3D1&outFields=BEHEEROBJECTOMSCHRIJVING%2CBOOMSORTIMENT%2CMAATREGEL%2CDatum_Kapvergunning_aangevraagd%2CStatus_kapvergunning%2CKV_geldig_vanaf&orderByFields=Datum_Kapvergunning_aangevraagd%20DESC&resultRecordCount=500&outSR=4326&f=json";
const LIVE_KAP_KAART = "https://experience.arcgis.com/experience/e340ee1cba22404e815d26d963fcec41";
/* Officiële webmap "Kapvergunningen voor onveilige bomen" (GISSB Rotterdam) in een
   kaartvullende viewer: de ArcGIS-Experience van de gemeente reserveert zelf maar
   ~71% breedte voor de kaart (legenda- en toelichtingspaneel rechts, kop van 75px),
   de Minimalist-viewer toont alleen de kaart op de volle breedte. */
const LIVE_KAP_MINI = "https://www.arcgis.com/apps/instant/minimalist/index.html?webmap=986eda8d3c714e6cacbc6070be1bff1f";
// momentopname 17-11-2026 als de live servers tijdelijk niet reageren
const LIVE_SNAPSHOT = {
  bomen: 194000,
  kapTotaal: 339,
  verwijderen: 332,
  snoei: 7,
  verleend: 228,
  aangevraagd: 111,
  laatste: "11 november 2026",
  dag: "17 november 2026",
};
/* Omrekening van WGS84 (lon/lat) naar de SVG-kaart van het dashboard (640x280),
   bepaald met kleinste-kwadraten via de wijkcentra van de bekende meldingen (17-11-2026). */
const KAP_SVG = { ax: 951.2355, bx: 26.3105, cx: -5109.2663, ay: 25.8251, by: -1394.3266, cy: 72424.4326 };
type LiveKapPunt = {
  id: string;
  boom: string;
  soort: string;
  maatregel: string;
  status: string;
  datum: string;
  datumMs: number;
  kx: number;
  ky: number;
};
type LiveData = { bomen: number | null; kap: LiveKapPunt[]; verleend: number; aangevraagd: number; verwijderen: number; snoei: number };
const KAP_2026_REG = { n: 5307, ha: 24.37, gemKroonM2: 46.9, gemBreedteM: 6.26 }; // verwijderd in 2026 t/m 15-11
const AANPLANT_REG: { jaar: number; n: number; ha: number }[] = [
  { jaar: 2022, n: 2971, ha: 1.24 },
  { jaar: 2023, n: 2685, ha: 1.23 },
  { jaar: 2024, n: 3698, ha: 1.28 },
  { jaar: 2025, n: 2295, ha: 0.36 },
  { jaar: 2026, n: 2695, ha: 0.8 }, // t/m 15-11-2026
];
const AANPLANT_5JAAR = { n: 14344, ha: 4.91 }; // som 2022 t/m 2026
/* Baten-kengetallen per m2 kroonoppervlak per jaar, geverifieerd tegen
   Bomenspotter (de Bomenmonitor van Cobra Groeninzicht, die per boom rekent
   met i-Tree ECO NL en EuroTrees; geraadpleegd 15-11-2026). Uit een
   gebiedsmonster van 853 bomen rond de Parkhaven zijn per kroonklasse de
   volgende kengetallen afgeleid. Volwassen stadboom (kroon 40-60 m2, zoals
   de gemiddelde kapboom van 2026): 1,32 kg CO2, 21,2 liter water, 8,7 gram
   luchtverontreiniging en EUR 15,97 jaarlijkse boombaten per m2 (EuroTrees:
   kroonvolume x EUR 2,52). Jonge aanplant (kroon tot 20 m2): 1,46 kg CO2,
   8,9 liter water, 3,7 gram lucht en EUR 8,19 per m2. De eerdere
   kengetallen uit het i-Tree Eco NL-onderzoek (0,12 kg CO2 en EUR 0,86 per
   m2) bleken bij deze controle op echte per-boomwaarden circa 10x (CO2)
   resp. 20x (euro's) te laag; zie de uitleg bij de Boombaten-balans. */
const ITREE = {
  co2KgPerM2: 1.32, // kg CO2-vastlegging per m2 kroon per jaar (volwassen, kroon 40-60 m2)
  co2JongKgPerM2: 1.46, // kg CO2 per m2 per jaar (jonge aanplant, kroon tot 20 m2)
  waterLPerM2: 21.2, // liter waterafvang per m2 kroon per jaar (volwassen)
  waterJongLPerM2: 8.9, // liter waterafvang per m2 per jaar (jong)
  luchtGPerM2: 8.7, // gram luchtverontreiniging per m2 kroon per jaar (volwassen)
  luchtJongGPerM2: 3.7, // gram luchtverontreiniging per m2 per jaar (jong)
  eurPerM2: 15.97, // EUR jaarlijkse boombaten per m2 kroon (volwassen, EuroTrees)
  eurJongPerM2: 8.19, // EUR jaarlijkse boombaten per m2 kroon (jong, EuroTrees)
  kwhPerL: 0.68, // kWh verdampingskoeling per verdampte liter neerslag (2,45 MJ; i-Tree-interceptiemodel)
};
/* Locatiefilter Parkhaven: impact van de kapvergunning voor Parkhaven 19
   (gemeenteblad GMB-2025-470477, verleend 30-10-2025: 159 bomen en
   550 m2 bosplantsoen). Registercijfers aan de Parkhaven (geraadpleegd
   15-11-2026): 179 aanwezige bomen met samen 1,0 ha kroon (gemiddeld 56 m2
   per boom, meest geplant 1955-1990, 21 bomen hoger dan 24 m); in 2026 zijn
   er al 4 verwijderd; als herplant staat 1 zuileik (2022, kroonbreedte 1 m,
   0,8 m2) in het register. De vergunning bevat geen openbare bomenlijst.
   De bs*-velden hieronder zijn geverifieerd met Bomenspotter (Bomenmonitor,
   i-Tree ECO NL + EuroTrees, geraadpleegd 15-11-2026): 159 van de 179
   registerbomen zijn 1-op-1 gekoppeld (binnen 3 m) aan echte per-boom-
   waarden. Samen meten ze 9.301 m2 kroon (0,93 ha; gemiddeld 58,5 m2 per
   boom) en 61.513 m3 kroonvolume. Per jaar: 10.627 kg CO2-vastlegging,
   157.454 liter waterafvang en 64,9 kg luchtverontreiniging; EuroTrees
   telt dit om naar EUR 155.013 jaarlijkse boombaten en een geschatte
   actuele boomwaarde van EUR 980.519. In de bomen ligt bovendien
   112.791 kg CO2 vastgelegd (voorraad). */
const PARKHAVEN = {
  kapN: 159, // bomen in de kapvergunning Parkhaven 19
  bosplantsoenM2: 550, // bosplantsoen dat ook mag verdwijnen
  registerN: 179, // aanwezige bomen aan de Parkhaven in het register
  registerHa: 1.0, // hun gezamenlijk kroonoppervlak
  registerGemM2: 56, // gemiddelde kroon per Parkhavenboom
  hoogBomen: 21, // bomen hoger dan 24 m
  verwijderd2026N: 4, // in 2026 al verwijderde Parkhavenbomen
  herplantN: 1, // bomen met aanlegjaar 2022 of later (zuileik 2022)
  herplantHa: 0.00008, // huidige kroon van de herplant (0,8 m2)
  /* Wettelijke herplantplicht uit de voorschriften van de omgevingsplanactiviteit
     (Opa, onderdeel 5.1.1): minimaal 236 bomen in drie grootteklassen met de te
     bereiken kroondiameter, stamomtrek bij aanplant 30/35 cm, plus minimaal
     550 m2 overige houtopstand (evenveel als het bosplantsoen dat mag
     verdwijnen). Uit te voeren in het eerstvolgende plantseizoen na realisatie,
     met inboetplicht als de aanplant niet aanslaat. */
  verplichtN: 236, // minimale aantal herplantbomen (Opa 5.1.1)
  verplichtKlassen: [
    { n: 40, dMin: 8, dMax: 12, naam: "grote", label: "8-12 m" },
    { n: 99, dMin: 4, dMax: 8, naam: "middelgrote", label: "4-8 m" },
    { n: 97, dMin: 2, dMax: 4, naam: "kleine", label: "tot 4 m" },
  ],
  /* Uitkomst van de verplichte herplant, volgroeid (midden-kroondiameter per
     klas), berekend per grootteklasse met de gemeten kengetallen per
     kroonklasse uit het 853-bomen gebiedsmonster (Bomenspotter, i-Tree ECO
     NL + EuroTrees): groot 60-90 m2, middelgroot 20-40 m2, klein 0-20 m2. */
  verplichtKroonM2: 6626, // volgroeide kroon van de 236 herplantbomen (0,66 ha)
  verplichtCo2JrKg: 9099, // kg CO2-vastlegging per jaar, volgroeid
  verplichtWaterJrL: 140317, // liter waterafvang per jaar, volgroeid
  verplichtLuchtJrKg: 58, // kg luchtzuivering per jaar, volgroeid
  verplichtEurJr: 118830, // EUR jaarlijkse boombaten, volgroeid (EuroTrees)
  /* Halfvolwassen aanplant: stamomtrek 30/35 cm staat in de groeicurve
     gelijk aan een registerboom van circa 12 jaar oud (kroon circa 9 m2,
     kroonbreedte circa 3,5 m bij aanplant). Dit geeft de nieuwe bomen een
     voorsprong van circa 12 groeijaren op de curve. */
  verplichtAanplantJaren: 12,
  vergunningLink: "https://zoek.officielebekendmakingen.nl/gmb-2025-470477.html",
  /* geverifieerd met Bomenspotter (i-Tree ECO NL + EuroTrees, 15-11-2026) */
  bsN: 159, // gekoppelde bomen (1-op-1 binnen 3 m op het register)
  bsKroonM2: 9301, // gemeten kroonoppervlak samen (0,93 ha)
  bsGemM2: 58.5, // gemiddelde gemeten kroon per boom
  bsKroonvolumeM3: 61513, // gemeten kroonvolume samen
  bsCo2JrKg: 10627, // kg CO2-vastlegging per jaar
  bsCo2VoorraadKg: 112791, // kg CO2 al vastgelegd in de bomen
  bsWaterJrL: 157454, // liter waterafvang per jaar
  bsLuchtJrKg: 64.9, // kg luchtverontreiniging-afvang per jaar
  bsEurJr: 155013, // EUR jaarlijkse boombaten (EuroTrees: kroonvolume x 2,52)
  bsWaarde: 980519, // EUR geschatte actuele boomwaarde samen (EuroTrees)
};
/* Empirische groeicurve: gemiddeld kroonoppervlak (m2) per boom per
   leeftijd, afgeleid uit het Rotterdamse bomenregister (gemiddelde
   kroonbreedte per aanlegjaar-cohort, stand 15-11-2026, alleen cohorten met
   30+ bomen; lineair geinterpoleerd tussen ijkpunten). Een boom bereikt de
   gemiddelde Parkhavenkroon (56 m2) pas rond 33 jaar. */
const BOOM_GROEI: { leeftijd: number; m2: number }[] = [
  { leeftijd: 0, m2: 1.3 },
  { leeftijd: 5, m2: 3.4 },
  { leeftijd: 10, m2: 6.3 },
  { leeftijd: 15, m2: 14.0 },
  { leeftijd: 20, m2: 22.1 },
  { leeftijd: 25, m2: 34.1 },
  { leeftijd: 30, m2: 49.1 },
  { leeftijd: 35, m2: 57.3 },
];
// Echte wijkvormen (CBS/klimaateffectatlas-geometrie, vereenvoudigd weergegeven) voor de kaart hieronder
const WIJK_VIEWBOX = "0 0 640 280";
const WIJK_LABELS: { key: string; x: number; y: number; naam: string; pct: string; fs: number; groot: boolean }[] = [
  { key: "01", x: 511.8, y: 153.1, naam: "Centrum", pct: "15,4", fs: 5.5, groot: false },
  { key: "03", x: 480.6, y: 158.0, naam: "Rdam West", pct: "16,8", fs: 6.5, groot: false },
  { key: "04", x: 462.6, y: 94.1, naam: "Overschie", pct: "13,8", fs: 7.0, groot: false },
  { key: "05", x: 499.1, y: 127.4, naam: "Oud-Noord", pct: "22,8", fs: 6.5, groot: false },
  { key: "06", x: 522.9, y: 86.3, naam: "Hillegersberg", pct: "21,8", fs: 7.0, groot: false },
  { key: "08", x: 550.2, y: 135.3, naam: "Kralingen-Crooswijk", pct: "30,9", fs: 7.0, groot: false },
  { key: "10", x: 535.6, y: 180.4, naam: "Feijenoord", pct: "11,6", fs: 6.5, groot: false },
  { key: "12", x: 576.9, y: 198.4, naam: "IJsselmonde", pct: "20,2", fs: 7.0, groot: false },
  { key: "13", x: 423.6, y: 196.9, naam: "Pernis", pct: "22,1", fs: 5.5, groot: false },
  { key: "14", x: 591.9, y: 93.9, naam: "Prins Alexander", pct: "19,9", fs: 7.0, groot: false },
  { key: "15", x: 509.9, y: 210.8, naam: "Charlois", pct: "26,5", fs: 7.0, groot: false },
  { key: "16", x: 398.4, y: 237.8, naam: "Hoogvliet", pct: "22,5", fs: 7.0, groot: false },
  { key: "17", x: 189.1, y: 60.3, naam: "Rozenburg", pct: "6,8", fs: 7.0, groot: false },
  { key: "HAV", x: 219.4, y: 130.7, naam: "Haven", pct: "2,0", fs: 7.5, groot: true },
];
const WIJK_PADEN: { key: string; d: string }[] = [
  { key: "01", d: "M508.2 152.5L511.6 159.7L502.1 164.2L497.8 165.0L497.3 163.9L495.7 163.6L493.2 164.3L492.5 162.7L502.0 157.3L506.4 152.9L508.2 152.5ZM512.0 139.9L515.5 150.3L514.8 150.6L514.6 158.5L511.8 159.7L506.9 150.2L505.3 142.4L512.0 139.9ZM511.8 159.7L513.5 162.4L515.9 160.7L517.5 163.2L518.2 161.5L520.1 162.7L519.5 164.1L513.2 171.7L502.4 177.6L497.8 165.0L502.1 164.2L511.8 159.7ZM498.9 142.2L505.3 142.4L507.8 152.0L502.0 157.3L498.4 159.1L498.0 142.3L498.9 142.2ZM512.2 136.3L531.9 140.6L532.9 144.5L534.4 146.3L534.9 149.6L528.4 152.8L522.9 158.2L520.1 162.7L518.2 161.5L517.5 163.2L515.9 160.7L513.5 162.4L511.8 159.7L514.6 158.5L514.8 150.6L515.5 150.3L511.8 139.1L511.4 136.3L512.2 136.3ZM511.5 136.7L512.0 139.9L505.8 142.3L498.1 142.3L497.7 140.8L490.2 141.6L490.2 139.5L497.6 138.8L505.0 136.6L511.5 136.7Z" },
  { key: "03", d: "M479.9 152.1L484.6 162.7L479.7 161.8L470.3 158.0L472.6 155.1L479.6 151.4L479.9 152.1ZM473.3 143.0L478.8 148.9L479.6 151.4L472.6 155.1L469.8 158.8L468.3 157.3L465.7 156.7L466.0 155.4L466.9 155.3L465.4 149.4L467.2 146.0L471.9 143.7L472.0 142.7L473.3 143.0ZM484.9 162.5L490.8 164.4L497.3 163.9L498.8 167.5L490.6 171.6L486.8 172.6L483.9 172.2L481.5 170.2L482.7 169.9L483.2 162.5L484.9 162.5ZM465.7 156.7L468.3 157.3L480.1 170.6L483.9 172.2L486.8 172.6L490.6 171.6L498.8 167.5L502.4 177.6L495.8 179.1L489.3 179.1L470.6 174.6L471.2 171.7L475.9 168.5L469.0 161.2L467.8 158.0L465.7 157.8L465.7 156.7ZM472.0 143.1L467.2 146.0L466.0 147.8L465.4 151.7L466.9 155.3L466.0 155.4L465.7 156.9L449.1 155.1L449.2 154.1L450.8 154.3L452.7 144.9L472.0 143.1ZM460.8 152.6L459.6 155.0L464.3 155.4L461.3 151.7L460.8 152.6ZM489.0 141.2L490.2 141.2L489.8 143.9L492.1 143.9L490.8 149.8L492.9 164.2L484.9 162.5L478.8 148.9L473.0 142.5L489.0 141.2ZM497.9 141.7L498.5 159.3L492.8 162.6L490.8 149.8L492.1 143.9L489.8 143.9L489.6 142.4L497.7 140.8L497.9 141.7ZM461.4 151.9L464.3 155.4L459.6 155.0L461.4 151.9ZM470.7 158.2L483.2 162.5L482.7 169.9L481.5 170.2L482.5 171.6L480.1 170.6L469.8 158.8L470.7 158.2Z" },
  { key: "04", d: "M458.7 94.9L464.4 104.0L462.2 104.9L463.6 107.6L468.0 110.6L470.8 115.0L480.0 116.5L481.0 119.9L480.0 122.6L475.1 116.6L469.3 115.7L466.4 117.3L465.9 116.5L464.5 118.5L457.6 123.1L453.5 117.2L450.9 117.9L453.8 116.0L451.3 112.0L451.1 104.9L448.4 100.2L457.8 94.5L458.7 94.9ZM467.2 103.1L468.3 105.0L464.8 108.2L463.7 107.7L462.2 104.9L467.2 103.1ZM493.0 70.5L496.5 75.2L497.6 78.3L497.3 87.7L495.5 97.0L496.0 114.8L490.1 116.7L486.2 122.1L481.2 123.8L480.0 122.6L481.0 119.9L480.2 116.7L470.8 115.0L468.0 110.6L464.7 108.3L468.1 104.7L467.1 103.0L464.6 104.3L457.6 93.6L481.7 78.9L486.7 72.8L493.0 70.5ZM465.0 55.4L482.9 77.6L477.5 81.6L471.3 71.9L464.8 73.0L451.5 81.5L453.2 84.2L452.0 85.0L458.5 94.3L449.4 100.1L435.5 86.5L430.7 77.4L465.0 55.4ZM469.8 115.8L475.5 116.8L481.5 124.1L467.9 136.0L457.6 123.1L464.5 118.5L465.9 116.5L466.4 117.3L469.8 115.8ZM426.9 73.8L428.7 73.5L435.5 86.4L448.9 99.9L444.2 103.0L437.6 103.8L431.8 103.1L430.9 101.9L425.5 104.4L416.4 75.7L426.8 73.1L426.9 73.8Z" },
  { key: "05", d: "M496.3 115.0L497.7 116.1L498.2 118.8L495.1 120.6L498.0 126.8L498.7 127.7L502.4 127.0L505.0 128.4L499.4 135.1L497.1 135.6L498.0 138.6L490.2 139.5L490.2 141.2L476.7 142.1L481.1 140.4L483.3 137.2L485.2 124.3L481.2 123.8L486.2 122.1L487.9 118.7L490.7 116.4L496.3 115.0ZM521.2 109.8L522.2 112.3L520.9 116.7L522.8 121.1L525.0 122.4L522.4 125.9L519.7 133.2L520.1 138.3L516.5 137.7L514.9 136.0L516.6 134.6L517.8 131.4L507.8 125.2L514.7 117.3L514.0 113.3L515.7 111.0L521.2 109.8ZM508.1 125.4L517.9 131.6L516.4 134.9L515.0 135.6L515.3 137.0L511.1 136.3L504.5 129.0L506.7 125.9L508.1 125.4ZM515.7 111.0L514.0 113.3L514.6 117.5L506.0 126.7L504.4 124.3L502.9 113.1L515.7 111.0ZM502.9 113.9L504.4 124.4L506.2 126.8L505.0 128.4L502.4 127.0L498.7 127.7L495.1 120.6L498.2 118.8L497.7 116.1L496.3 115.0L502.9 113.9ZM504.8 129.1L511.1 136.3L505.0 136.6L498.0 138.6L497.1 135.6L499.4 135.1L504.8 129.1ZM483.7 123.9L485.2 124.3L482.6 138.7L479.7 141.1L472.7 142.6L467.9 136.0L480.9 124.5L483.7 123.9Z" },
  { key: "06", d: "M511.4 97.9L518.9 104.8L521.3 101.7L525.8 105.7L522.1 107.2L521.2 109.8L496.0 114.8L495.5 103.1L508.2 104.6L509.4 104.0L510.0 99.9L511.4 97.9ZM531.6 63.8L542.0 72.7L541.3 73.8L544.6 76.6L547.5 79.0L549.1 78.6L554.0 82.6L552.2 87.3L553.9 89.6L552.7 92.7L547.4 96.6L543.1 97.4L543.5 96.0L529.9 84.8L531.6 63.8ZM505.2 49.5L526.7 67.4L520.3 73.1L516.6 84.3L513.8 87.4L509.4 104.0L508.2 104.7L495.5 103.1L497.6 78.3L496.5 75.2L492.9 70.5L496.5 67.7L496.3 63.7L498.4 62.0L497.6 58.6L500.2 54.9L499.5 54.3L502.0 52.1L503.7 52.2L505.7 50.1L505.2 49.5ZM558.9 77.0L563.7 95.7L562.0 97.9L563.3 100.7L521.1 109.6L522.2 107.1L526.5 105.4L533.2 105.1L535.8 98.1L539.2 97.0L544.8 97.7L551.7 93.9L553.9 89.6L552.2 87.4L554.5 80.5L556.2 77.5L558.9 77.0ZM528.3 68.7L530.8 70.8L531.0 79.1L529.9 84.8L543.7 96.3L543.1 97.4L539.2 97.0L535.5 98.3L534.1 103.8L532.7 105.4L525.8 105.7L521.3 101.7L518.9 104.8L511.1 97.8L513.7 87.7L516.6 84.3L520.7 72.6L526.6 67.4L528.3 68.7Z" },
  { key: "08", d: "M534.4 119.4L538.0 123.4L532.5 132.7L531.1 132.7L531.7 130.0L520.9 130.2L522.4 125.9L524.9 122.9L531.1 124.4L534.4 119.4ZM563.5 100.9L564.5 103.4L563.0 104.8L564.1 104.8L564.5 106.6L566.2 106.1L565.5 106.9L571.1 125.6L572.3 134.1L561.2 137.0L553.2 135.3L546.0 129.4L537.9 124.9L538.0 123.4L531.4 115.4L541.9 107.8L548.1 105.1L563.5 100.9ZM547.8 130.7L553.2 135.3L560.7 136.9L571.6 134.5L569.8 137.4L571.7 138.1L568.2 146.7L567.5 155.9L565.0 156.5L555.9 153.3L552.4 153.2L551.9 150.9L548.8 146.7L543.9 145.0L547.3 137.2L545.1 135.3L545.5 133.3L546.9 130.0L547.8 130.7ZM548.6 152.5L550.3 153.4L555.9 153.3L565.3 156.5L567.5 155.9L568.6 153.9L569.8 159.2L576.2 173.0L562.0 178.7L557.9 178.5L554.0 176.6L551.0 172.9L550.7 162.2L546.8 155.2L548.0 152.3L548.6 152.5ZM533.8 141.4L548.6 146.6L551.9 150.9L552.4 153.2L550.1 153.3L548.2 152.1L546.8 155.2L540.9 151.2L534.9 149.6L532.4 142.0L533.8 141.4ZM528.8 130.0L531.7 130.0L531.1 132.7L532.5 132.7L531.8 140.5L520.1 138.3L519.5 134.8L520.9 130.2L528.8 130.0ZM560.9 101.3L560.8 102.2L548.1 105.1L541.9 107.8L532.5 114.2L531.4 115.4L534.4 119.3L531.1 124.4L524.9 122.9L522.7 121.0L520.9 116.3L522.2 112.3L521.1 109.6L560.9 101.3ZM537.7 124.7L546.9 130.0L545.1 135.3L547.3 137.2L543.9 145.0L533.1 141.2L532.4 142.0L531.8 140.5L532.6 132.5L537.7 124.7Z" },
  { key: "10", d: "M546.1 174.0L555.4 191.2L551.5 193.2L541.5 194.8L543.2 189.0L536.0 182.6L536.6 180.9L541.1 180.7L543.8 179.4L546.0 176.4L545.1 174.5L546.1 174.0ZM522.6 162.7L523.7 163.3L525.6 162.2L532.9 167.6L530.8 171.6L528.5 170.6L520.7 173.7L514.8 172.7L514.3 170.7L518.5 165.8L520.7 161.4L522.6 162.7ZM555.7 191.8L559.4 199.9L556.1 200.4L555.1 206.1L547.1 206.9L539.7 214.4L532.0 205.9L526.0 202.3L526.7 196.9L528.1 195.0L541.8 194.8L555.7 191.8ZM532.8 168.3L545.4 177.2L544.1 179.1L540.8 180.7L529.7 182.2L531.0 170.9L532.8 168.3ZM542.2 151.8L547.4 155.8L550.8 162.4L551.3 173.5L547.0 175.9L542.1 167.2L534.7 157.4L542.2 151.8ZM535.3 149.6L542.0 151.7L540.5 153.8L538.7 153.9L530.6 161.0L528.3 163.2L528.6 164.1L525.6 162.2L523.5 163.3L520.7 161.4L529.2 152.1L535.3 149.6ZM536.6 181.0L536.0 182.6L543.2 189.0L541.6 194.7L528.1 195.0L528.0 187.5L529.7 182.2L536.6 181.0ZM535.0 157.8L545.6 173.1L545.4 177.2L532.4 168.3L532.9 167.6L528.4 164.4L528.6 162.9L535.0 157.8ZM528.5 170.6L530.8 171.6L529.3 181.5L526.7 179.7L511.0 184.9L503.5 180.5L502.4 177.6L514.3 170.7L514.8 172.7L520.7 173.7L528.5 170.6Z" },
  { key: "12", d: "M559.4 200.0L568.7 216.1L573.1 226.6L565.3 228.7L559.4 227.1L556.0 228.1L548.7 228.1L547.9 223.6L544.7 218.2L539.7 214.4L547.1 206.9L555.1 206.1L556.1 200.4L559.4 200.0ZM588.7 170.1L602.9 172.4L609.6 174.5L608.8 182.5L594.8 180.5L589.8 178.5L589.4 184.7L584.4 183.2L584.0 185.1L576.8 184.8L565.3 186.8L555.7 191.8L547.0 175.9L551.3 173.5L555.6 177.6L561.3 178.8L575.1 173.3L588.7 170.1ZM590.1 178.6L594.8 180.5L608.7 182.3L602.1 214.2L598.5 206.2L593.8 188.7L592.0 186.0L589.4 184.6L590.1 178.6ZM584.8 183.4L591.0 185.3L593.3 187.7L595.6 193.5L598.5 206.2L602.1 214.2L594.5 214.0L587.9 218.2L581.2 220.9L577.4 223.2L575.7 225.6L573.1 226.6L569.2 217.2L555.7 191.8L565.3 186.8L576.8 184.8L584.0 185.1L584.8 183.4Z" },
  { key: "13", d: "M420.4 185.0L426.4 186.3L434.0 190.5L433.0 190.6L431.5 195.3L433.2 198.6L431.4 202.8L424.4 207.9L423.9 211.9L421.0 211.6L419.9 209.7L415.7 197.8L413.6 188.0L419.3 188.6L420.4 185.0Z" },
  { key: "14", d: "M582.8 63.1L589.0 69.1L591.5 69.5L596.8 91.9L571.4 97.0L567.3 98.9L567.3 99.9L563.5 100.9L562.0 97.9L563.7 95.7L558.8 76.7L562.9 74.0L563.9 71.8L570.0 69.9L570.8 66.5L574.9 67.4L580.6 63.5L582.8 63.1ZM589.9 114.1L591.3 120.3L594.2 123.6L596.7 121.7L598.4 128.2L571.9 134.2L569.4 119.1L589.9 114.1ZM613.2 58.9L617.8 66.4L614.1 69.2L618.1 74.9L602.4 86.6L601.2 86.9L598.9 83.6L596.6 85.2L597.4 88.5L596.1 88.8L591.3 69.9L595.4 68.0L597.2 64.4L601.6 65.6L606.5 64.6L613.2 58.9ZM629.7 30.5L633.3 39.2L628.1 58.2L636.0 64.5L626.6 69.9L624.3 70.0L618.3 75.1L614.1 69.2L617.8 66.4L613.9 60.6L613.6 58.4L612.1 57.7L608.2 60.3L605.0 53.1L613.6 49.9L613.7 45.3L612.1 41.5L614.5 40.1L613.8 35.9L629.0 29.1L629.7 30.5ZM598.4 128.3L600.1 137.9L598.7 141.1L595.4 144.3L590.8 147.4L590.2 146.7L584.7 148.2L571.7 147.4L572.0 148.1L569.9 145.9L569.3 149.4L570.2 153.7L568.1 154.2L568.2 146.7L571.7 138.1L569.8 137.4L571.6 134.6L598.4 128.3ZM584.9 94.3L589.9 114.0L569.0 119.1L565.5 106.9L566.2 106.1L564.5 106.6L564.1 104.8L563.1 105.1L564.5 103.4L563.5 100.9L567.3 99.9L567.3 98.9L570.7 97.3L584.9 94.3ZM587.8 152.8L587.8 155.5L590.3 155.5L590.5 162.6L584.8 163.7L582.9 171.3L576.2 173.0L569.8 159.2L568.6 153.9L572.2 154.4L571.2 156.4L572.3 160.0L573.3 160.5L575.9 169.1L577.8 169.1L581.4 167.6L584.1 155.4L587.8 152.8ZM596.8 91.9L598.4 98.1L606.9 110.0L604.6 111.6L594.8 113.9L596.7 121.7L594.2 123.6L591.3 120.3L584.8 93.9L596.8 91.9Z" },
  { key: "15", d: "M459.0 182.6L457.1 184.0L460.8 191.5L460.3 193.9L458.8 195.3L460.5 200.2L454.9 198.0L456.5 193.5L450.6 191.2L455.4 188.6L453.9 183.4L459.0 182.6ZM495.2 203.5L498.6 204.4L498.0 207.8L498.6 208.1L494.4 215.5L492.1 214.3L494.8 210.3L493.4 207.4L495.2 203.5ZM490.3 223.1L499.3 228.3L499.3 227.6L528.1 228.0L513.7 233.7L514.1 238.4L501.8 239.1L496.1 237.9L480.6 232.0L475.3 232.2L474.5 231.4L479.8 228.5L485.4 227.3L485.0 225.3L490.3 223.1ZM529.2 181.4L529.9 181.6L528.0 187.5L528.1 194.6L523.1 193.5L521.4 195.0L509.5 190.7L511.1 188.4L508.9 188.6L505.9 186.8L503.9 184.9L504.6 182.6L502.3 181.9L501.5 180.7L503.4 180.0L511.0 184.9L526.7 179.7L529.2 181.4ZM531.4 211.9L535.2 221.9L535.2 226.8L528.8 227.0L527.9 227.9L509.6 227.6L512.6 213.7L522.8 214.9L531.4 211.9ZM503.4 180.0L501.5 180.7L502.3 181.9L504.6 182.6L503.9 185.0L508.4 188.4L511.1 188.4L511.3 189.1L508.6 191.5L506.9 195.2L505.7 204.8L497.7 204.3L492.2 202.2L498.0 187.5L494.2 185.5L494.4 179.2L502.4 177.6L503.4 180.0ZM523.2 193.5L528.1 194.6L528.1 195.3L526.7 196.9L526.3 203.0L521.0 203.4L521.0 201.8L519.7 201.4L521.6 196.7L520.7 196.3L522.2 193.6L523.2 193.5ZM516.5 200.0L520.7 201.6L521.0 203.4L526.4 202.7L532.0 205.9L538.2 213.2L544.7 218.2L547.9 223.6L548.7 228.1L528.1 228.0L528.0 227.1L535.4 226.6L535.2 221.9L531.0 211.4L525.2 214.3L521.4 215.0L500.8 211.4L493.0 219.1L490.1 223.3L487.3 222.3L488.3 220.1L488.1 213.2L492.2 202.2L495.0 203.4L493.4 207.4L494.8 210.3L492.1 214.3L494.4 215.5L498.2 209.6L498.6 204.4L505.7 204.8L505.9 203.2L509.3 203.5L509.4 200.9L516.5 200.0ZM500.9 211.4L512.5 213.9L509.6 227.6L499.3 227.6L499.3 228.3L490.2 223.1L493.0 219.1L500.9 211.4ZM509.9 190.8L521.4 195.0L519.7 201.3L515.6 200.0L509.4 200.9L509.3 203.5L505.9 203.2L506.9 195.2L508.6 191.5L509.9 190.8Z" },
  { key: "16", d: "M420.6 213.3L421.7 220.5L421.1 228.2L422.9 227.7L420.9 231.5L419.7 236.5L420.3 238.1L419.1 238.9L407.8 236.6L402.8 233.4L398.7 232.5L398.8 231.7L389.1 227.9L387.2 231.9L388.5 236.1L377.8 239.3L374.9 241.1L366.3 221.3L369.5 220.3L370.4 221.3L375.8 218.4L392.0 214.8L405.0 214.1L412.0 216.8L410.9 213.9L412.1 213.9L413.1 216.2L415.0 216.6L417.0 215.8L418.8 213.2L420.6 213.3ZM389.5 228.2L398.8 231.7L398.7 232.5L402.8 233.4L407.8 236.6L419.1 238.9L418.2 245.3L419.7 248.0L419.8 250.8L417.8 253.0L418.0 269.4L407.5 267.6L394.7 261.8L387.5 257.2L377.8 246.8L374.9 241.1L377.8 239.3L388.5 236.1L387.2 231.8L389.5 228.2Z" },
  { key: "17", d: "M167.8 11.4L174.0 15.8L172.5 18.0L173.8 20.8L176.9 25.2L179.8 27.0L177.5 30.8L174.8 32.2L170.3 37.6L172.4 40.6L172.1 44.6L167.6 48.1L168.0 49.5L164.2 55.4L137.6 43.0L88.2 24.9L90.1 20.4L136.7 37.5L154.5 22.7L166.7 10.6L167.8 11.4ZM199.8 51.0L216.0 59.4L227.3 67.4L226.4 68.9L227.7 69.7L230.4 68.8L231.0 69.7L226.5 74.0L231.9 86.7L256.6 108.1L258.4 108.3L251.4 120.6L218.0 98.8L184.1 70.6L189.2 64.9L188.9 63.2L193.9 58.6L195.6 49.3L199.8 51.0ZM179.8 27.0L191.9 33.6L188.1 43.5L196.0 46.3L194.0 58.5L188.9 63.2L189.2 64.9L184.1 70.6L173.8 61.9L164.2 55.4L168.0 49.5L167.6 48.1L172.1 44.6L172.4 40.6L170.3 37.6L174.8 32.2L177.5 30.8L179.8 27.0Z" },
  { key: "HAV", d: "M127.2 39.0L155.3 50.6L168.0 57.8L212.3 94.4L230.4 107.5L226.2 112.6L257.3 138.5L257.7 143.3L263.5 156.1L266.0 172.2L261.9 172.8L261.6 175.5L257.5 175.6L257.6 177.0L250.0 170.6L248.5 172.3L235.3 161.0L223.8 153.5L215.2 145.3L207.0 143.3L205.2 135.3L202.9 132.1L198.6 129.1L191.2 127.5L182.4 122.6L146.9 114.1L146.8 112.0L125.6 107.3L123.6 103.8L129.3 79.5L130.7 77.0L131.8 76.8L132.3 74.7L131.5 74.3L134.1 63.9L136.2 61.2L139.3 59.7L141.3 55.5L120.4 45.9L124.1 38.0L127.2 39.0ZM88.2 24.9L124.1 38.0L120.4 45.9L141.3 55.5L139.3 59.7L135.8 61.6L133.8 64.6L131.5 74.3L132.3 74.7L131.8 76.8L130.7 77.0L129.3 79.5L123.6 103.9L125.6 107.3L147.3 112.2L146.9 114.1L153.1 115.6L152.7 117.3L147.8 115.0L141.6 129.5L141.8 135.1L133.1 120.5L123.2 118.5L114.2 118.4L104.5 120.5L35.4 145.0L29.5 139.4L31.6 139.8L30.9 138.4L26.9 137.2L28.7 140.4L27.3 139.3L26.9 141.2L29.7 141.9L32.5 145.1L31.6 145.4L26.1 141.2L10.3 94.9L5.7 86.0L4.0 73.4L6.4 65.0L14.3 50.9L19.7 44.7L20.7 41.3L24.1 36.8L27.2 34.6L41.1 29.8L47.2 28.7L53.6 29.6L66.2 34.5L70.4 32.5L75.4 31.7L84.1 34.3L88.2 24.9ZM446.2 180.6L446.6 184.2L449.9 190.7L456.5 193.5L454.9 198.0L461.1 199.8L460.7 200.5L466.8 212.4L462.9 224.8L452.3 221.5L446.9 223.0L440.6 220.1L428.3 221.9L425.3 224.1L422.9 227.8L421.1 228.2L421.7 219.5L420.3 212.2L423.9 211.9L424.4 207.9L431.3 203.0L433.2 198.6L431.5 195.3L433.0 190.6L434.0 190.5L426.4 186.3L420.4 185.0L419.3 188.6L413.6 188.0L407.9 178.1L425.3 182.4L433.0 181.7L445.0 177.6L446.2 180.6ZM462.6 173.7L470.6 174.6L485.3 178.5L494.4 179.2L494.2 185.5L498.0 187.5L488.2 213.0L486.6 212.6L486.6 211.0L482.5 210.2L482.1 211.6L472.1 209.6L466.8 212.4L458.8 195.3L460.8 191.6L457.1 184.1L458.9 182.3L453.9 183.4L455.4 188.6L450.6 191.2L449.9 190.7L446.6 184.2L447.0 182.5L445.0 177.6L455.7 174.4L462.6 173.7ZM477.5 81.6L457.6 93.6L452.0 85.0L453.2 84.2L451.5 81.5L464.8 73.0L471.3 71.9L477.5 81.6ZM270.3 141.8L274.6 147.5L278.9 151.2L303.4 165.9L300.0 176.5L297.6 180.7L272.7 172.6L268.1 169.1L265.8 169.5L263.8 157.3L261.0 149.1L270.3 141.8ZM570.0 145.9L572.0 148.1L574.5 154.6L570.0 153.4L570.0 145.9ZM400.5 177.3L407.9 178.1L412.2 185.1L417.1 202.0L421.3 212.2L418.8 213.2L415.5 216.5L413.1 216.2L412.1 213.9L410.9 213.9L412.0 216.8L405.0 214.1L392.4 214.7L375.8 218.4L370.4 221.3L369.5 220.3L366.3 221.3L355.9 184.8L364.2 185.7L371.4 185.2L390.5 178.6L400.5 177.3ZM472.3 209.7L482.1 211.6L482.5 210.2L486.7 211.1L486.6 212.6L488.2 213.0L488.3 220.1L487.2 222.1L489.8 223.0L489.3 223.8L485.0 225.3L485.4 227.3L479.8 228.5L474.5 231.4L470.9 227.9L466.2 225.8L464.7 226.5L462.8 224.9L462.9 223.5L466.8 212.4L472.3 209.7ZM304.8 166.8L315.1 173.3L324.7 177.9L336.5 181.3L355.9 184.8L365.4 219.2L371.0 233.3L301.7 231.6L294.5 229.0L277.6 219.1L273.3 215.5L269.0 208.9L265.6 195.7L258.8 182.7L254.0 176.6L248.5 172.3L250.0 170.6L257.6 177.0L257.5 175.6L261.6 175.5L261.9 172.8L266.0 172.2L265.6 169.6L268.1 169.1L272.7 172.6L297.6 180.7L300.0 176.5L303.4 165.9L304.8 166.8ZM453.8 117.8L472.7 142.6L452.7 144.9L452.6 140.6L451.0 140.8L444.2 126.6L445.7 119.5L453.8 117.8ZM448.6 100.4L451.1 104.9L451.6 112.4L446.9 116.3L445.5 116.7L444.7 115.7L440.1 117.8L429.9 106.5L431.4 103.0L440.9 103.6L444.2 103.0L448.6 100.4ZM450.0 155.2L465.6 156.8L465.7 157.8L467.6 157.8L469.0 161.2L475.8 168.7L471.2 171.7L470.6 174.6L460.5 173.8L449.0 176.2L447.7 173.5L451.0 169.4L446.9 161.0L445.5 161.6L444.7 158.1L448.3 155.2L450.0 155.2ZM231.0 107.8L257.3 125.0L264.2 132.1L270.2 141.7L261.0 149.1L257.7 143.3L257.3 138.5L226.2 112.6L230.4 107.5L231.0 107.8Z" },
];

/* Stadsdeelindeling: gangbare CBS/OIS-aggregatie van de veertien Rotterdamse
   CBS-wijken (Centrum apart; haven- en industriegebieden apart). */
const WIJK_GEBIED: Record<string, string> = {
  "01": "Centrum",
  "03": "West",
  "04": "Noord",
  "05": "Noord",
  "06": "Noord",
  "08": "Oost",
  "14": "Oost",
  "10": "Zuid",
  "12": "Zuid",
  "13": "Zuid",
  "15": "Zuid",
  "16": "Zuid",
  "17": "Zuid",
  HAV: "Haven",
};
const STADSDEEL_VOLGORDE = ["Centrum", "West", "Noord", "Oost", "Zuid", "Haven"];
const STADSDEEL_KLEUR: Record<string, string> = {
  Centrum: "#6ee7b7",
  West: "#34d399",
  Noord: "#059669",
  Oost: "#047857",
  Zuid: "#10b981",
  Haven: "#94a3b8",
};
const wijkOppHa = (key: string) => parseFloat(WIJK_INFO[key].opp.replace(",", ".")) * 100;

/* Totaal voor het héle stedelijke gebied: alle veertien CBS-wijken samen,
   exclusief het haven- en industriegebied (zelfde meting: Klimaateffectatlas,
   actualiteit april 2025). Voorheen toonde het dashboard de 20,8% van het
   zeer sterk stedelijke gebied (CBS-klasse 1, 69,5 km2); dit is het totaal
   over het complete stedelijke gebied. */
const STED_WIJKEN = Object.keys(WIJK_INFO).filter((k) => k !== "HAV");
const KROON_HA_STED = STED_WIJKEN.reduce((t, k) => t + WIJK_INFO[k].ha, 0); // 2.641 ha
const KROON_KM2_STED = Math.round(STED_WIJKEN.reduce((t, k) => t + wijkOppHa(k), 0)) / 100; // 141 km2
const KROON_PCT_STED = (KROON_HA_STED / KROON_KM2_STED).toFixed(1).replace(".", ","); // 18,7%
const STADSDELEN = STADSDEEL_VOLGORDE.map((naam) => {
  const wijken = Object.keys(WIJK_GEBIED).filter((k) => WIJK_GEBIED[k] === naam);
  const ha = wijken.reduce((t, k) => t + WIJK_INFO[k].ha, 0);
  const opp = wijken.reduce((t, k) => t + wijkOppHa(k), 0);
  const pct = wijken.length === 1 ? WIJK_INFO[wijken[0]].pct : Math.round((1000 * ha) / opp) / 10;
  return { naam, wijken, ha, opp, pct, kleur: STADSDEEL_KLEUR[naam] };
});
const WIJK_TABEL = (() => {
  const rijen: { soort: "deel" | "wijk" | "totaal"; naam: string; key?: string; ha: number; pct: number; mutatie?: string }[] = [];
  STADSDELEN.forEach((s) => {
    rijen.push({ soort: "deel", naam: s.naam, ha: s.ha, pct: s.pct });
    s.wijken.forEach((k) => {
      const info = WIJK_INFO[k];
      rijen.push({ soort: "wijk", naam: info.naam, key: k, ha: info.ha, pct: info.pct, mutatie: info.mutatie });
    });
  });
  rijen.push({ soort: "totaal", naam: "Rotterdam totaal", ha: KROON_OPP_HA, pct: 10.0 });
  return rijen;
})();
function kroonStatusKort(pct: number) {
  if (pct >= 30) return { label: "voldoet", kleur: "bg-emerald-100 text-emerald-800" };
  if (pct >= 20) return { label: "richting 30%", kleur: "bg-emerald-50 text-emerald-800" };
  if (pct >= 10) return { label: "onderweg", kleur: "bg-amber-100 text-amber-800" };
  return { label: "vergroeningsopgave", kleur: "bg-rose-100 text-rose-800" };
}


interface Melding {
  id: string;
  datum: string;
  type: "geplant" | "gekapt" | "ziek" | "kapVerleend" | "kapAangevraagd";
  locatie: string;
  status: string;
  detail?: string;
  bron?: string;
  link?: string;
  x: number;
  y: number;
  lat: number;
  lon: number;
  kx?: number; /* exacte kaartpositie (live kapvergunningen), SVG-coördinaat 0-640 */
  ky?: number; /* exacte kaartpositie (live kapvergunningen), SVG-coördinaat 0-280 */
}

/* Echte verleende kapvergunningen uit officiële besluiten (gemeentebladpublicaties,
   verleende omgevingsvergunningen en de officiële kapkaart van de gemeente Rotterdam)
   en bomenbalans-cijfers per gebied. Posities op de kaart zijn indicatief. */
const MELDINGEN: Melding[] = [
  { id: "KV-2602-01", datum: "16-02-2026", type: "gekapt", locatie: "Halterweg 20", status: "kapvergunning", detail: "40 bomen en 525 m2 bosplantsoen", link: "https://www.rotterdam.nl/bomen", bron: "Gemeente Rotterdam (kaart kapvergunningen)", x: 22, y: 50, lat: 51.8952, lon: 4.4251 },
  { id: "GMB-25-470477", datum: "30-10-2025", type: "gekapt", locatie: "Parkhaven 19", status: "kapvergunning", detail: "159 bomen en 550 m2 bosplantsoen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-470477.html", bron: "Gemeenteblad gmb-2025-470477", x: 20, y: 24, lat: 51.9078, lon: 4.4642 },
  { id: "GMB-25-469038", datum: "29-10-2025", type: "gekapt", locatie: "Voorhout 1", status: "kapvergunning", detail: "36 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-469038.html", bron: "Gemeenteblad gmb-2025-469038", x: 40, y: 56, lat: 51.9247, lon: 4.4583 },
  { id: "GMB-25-474741", datum: "03-11-2025", type: "gekapt", locatie: "Stolwijkstraat 47a", status: "kapvergunning", detail: "17 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-474741.html", bron: "Gemeenteblad gmb-2025-474741", x: 40, y: 46, lat: 51.8849, lon: 4.4836 },
  { id: "GMB-25-446197", datum: "15-10-2025", type: "gekapt", locatie: "Kralingseweg 200", status: "kapvergunning", detail: "44 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-446197.html", bron: "Gemeenteblad gmb-2025-446197", x: 64, y: 12, lat: 51.9279, lon: 4.5048 },
  { id: "GMB-25-470779", datum: "30-10-2025", type: "gekapt", locatie: "Kralingseweg 200 (2e vergunning)", status: "kapvergunning", detail: "9 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-470779.html", bron: "Gemeenteblad gmb-2025-470779", x: 64, y: 12, lat: 51.9279, lon: 4.5048 },
  { id: "GMB-25-468964", datum: "29-10-2025", type: "gekapt", locatie: "Kleiweg 42B", status: "kapvergunning", detail: "40 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-468964.html", bron: "Gemeenteblad gmb-2025-468964", x: 42, y: 13, lat: 51.9435, lon: 4.4638 },
  { id: "GMB-25-468905", datum: "29-10-2025", type: "gekapt", locatie: "Jan van Weeldenstraat 4", status: "kapvergunning", detail: "10 bomen en 200 m2 houtopstand", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-468905.html", bron: "Gemeenteblad gmb-2025-468905", x: 50, y: 48, lat: 51.9095, lon: 4.4905 },
  { id: "GMB-25-465528", datum: "28-10-2025", type: "gekapt", locatie: "Insulindestraat 285B", status: "kapvergunning", detail: "5 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-465528.html", bron: "Gemeenteblad gmb-2025-465528", x: 52, y: 22, lat: 51.9282, lon: 4.4815 },
  { id: "GMB-25-454633", datum: "21-10-2025", type: "gekapt", locatie: "Treil 1, Hoogvliet", status: "kapvergunning", detail: "6 bomen", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-454633.html", bron: "Gemeenteblad gmb-2025-454633", x: 11, y: 62, lat: 51.8640, lon: 4.3660 },
  { id: "KV-2510-06", datum: "14-10-2025", type: "gekapt", locatie: "Kralinger Esch", status: "kapvergunning", detail: "276 houtopstanden", link: "https://zoek.officielebekendmakingen.nl/gmb-2025-443445.html", bron: "Gemeenteblad gmb-2025-443445", x: 72, y: 15, lat: 51.9319, lon: 4.5216 },
  { id: "KV-2511-07", datum: "06-11-2025", type: "gekapt", locatie: "Tasmanweg 83, Hoek van Holland", status: "kapvergunning", detail: "14 bomen", link: "https://www.omgevingsalert.nl/meldingen/7993802-verleende-omgevingsvergunning-kappen-tasmanweg-83-omv-25-06-00021-meerdere-locaties-hoek-van-holland", bron: "Verleende omgevingsvergunning OMV.25.06.00021", x: 3, y: 27, lat: 51.9842, lon: 4.1209 },
  { id: "BB-2025-OV", datum: "01-01-2026", type: "geplant", locatie: "Overschie", status: "bomenbalans", detail: "325 nieuwe bomen in 2025 (meeste van de stad)", bron: "Bomenbalans 2025, gemeente Rotterdam", x: 9, y: 10, lat: 51.9491, lon: 4.4361 },
  { id: "BB-2025-CH", datum: "01-01-2026", type: "geplant", locatie: "Charlois", status: "bomenbalans", detail: "170 nieuwe bomen in 2025", bron: "Bomenbalans 2025, gemeente Rotterdam", x: 14, y: 53, lat: 51.8813, lon: 4.4887 },
  { id: "BB-2025-HS", datum: "01-01-2026", type: "geplant", locatie: "Hillegersberg-Schiebroek", status: "bomenbalans", detail: "290 nieuwe bomen in 2025", bron: "Bomenbalans 2025, gemeente Rotterdam", x: 34, y: 8, lat: 51.9622, lon: 4.4733 },
  { id: "BB-2025-KC", datum: "01-01-2026", type: "ziek", locatie: "Kralingen/Crooswijk", status: "bomenbalans", detail: "177 bomen dood of gevaarlijk na controle, daardoor 80 bomen minder", bron: "Bomenbalans 2025, gemeente Rotterdam", x: 60, y: 16, lat: 51.9308, lon: 4.4977 },
];

/* Schematische gebiedsindeling met het echte bomenaantal per gebied
   per 1 januari 2025 (bomenbalans 2024, tabel 3). */
const WIJKEN = [
  { x: 3, y: 6, w: 22, h: 24, label: "West", sub: "19.763 bomen", lx: 14, ly: 27.5 },
  { x: 27, y: 6, w: 20, h: 24, label: "Centrum", sub: "17.635 bomen", lx: 37, ly: 27.5 },
  { x: 49, y: 6, w: 26, h: 24, label: "Oost", sub: "44.030 bomen", lx: 62, ly: 27.5 },
  { x: 3, y: 40, w: 22, h: 26, label: "Charlois", sub: "16.667 bomen", lx: 14, ly: 63.5 },
  { x: 27, y: 40, w: 20, h: 26, label: "Zuid", sub: "12.285 bomen", lx: 37, ly: 63.5 },
  { x: 49, y: 40, w: 26, h: 26, label: "IJsselmonde", sub: "17.304 bomen", lx: 62, ly: 63.5 },
];
const MELDING_KLEUR: Record<string, string> = { geplant: THEME.voor, gekapt: THEME.tegen, ziek: "#d97706", kapVerleend: "#7f1d1d", kapAangevraagd: "#ea580c" };
const MELDING_LABEL: Record<string, string> = { geplant: "Bomen erbij", gekapt: "Bomen weg", ziek: "Zieke of dode bomen", kapVerleend: "Kap: verleend", kapAangevraagd: "Kap: aangevraagd" };

/* Wijktoewijzing per melding: de stip op de kaart is indicatief, geschat op
   de wijk/stadsdeel waarin de kapvergunning of het bomenbalans-cijfer geldt. */
const MELDING_WIJK: Record<string, string> = {
  "KV-2602-01": "03", "GMB-25-470477": "03", "GMB-25-469038": "03", "GMB-25-474741": "10",
  "GMB-25-446197": "08", "GMB-25-470779": "08", "GMB-25-468964": "04", "GMB-25-468905": "12",
  "GMB-25-465528": "08", "GMB-25-454633": "16", "KV-2510-06": "08", "KV-2511-07": "17",
  "BB-2025-OV": "04", "BB-2025-CH": "15", "BB-2025-HS": "06", "BB-2025-KC": "08",
};

/* Indicatieve middens van de wijkvormen (gemiddelde van de SVG-hoekpunten),
   gebruikt om meldingenstippen op de kaart te plaatsen. */
const WIJK_MIDDEN: Record<string, { x: number; y: number }> = {
  "01": { x: 509.8, y: 152.6 }, "03": { x: 477.2, y: 156.8 }, "04": { x: 463.5, y: 100.9 },
  "05": { x: 502.4, y: 126.3 }, "06": { x: 526.6, y: 86.2 }, "08": { x: 546.0, y: 134.3 },
  "10": { x: 534.4, y: 175.2 }, "12": { x: 577.3, y: 196.5 }, "13": { x: 424.5, y: 196.6 },
  "14": { x: 589.7, y: 103.2 }, "15": { x: 505.3, y: 204.5 }, "16": { x: 401.7, y: 232.4 },
  "17": { x: 185.2, y: 49.5 }, HAV: { x: 318.5, y: 151.5 },
};

/* Zwevende tooltip die de muis volgt; positie in beeldschermcoordinaten. */
function KaartTip({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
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
function WijkTipInhoud({ wijkKey }: { wijkKey: string }) {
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
function MeldingenKaart({ meldingen, geselecteerd, onSelect }: { meldingen: Melding[]; geselecteerd: string | null; onSelect: (id: string) => void }) {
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
              <circle r={7} fill={MELDING_KLEUR[m.type]} stroke="#ffffff" strokeWidth="1.6" />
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

type Uitkomst = "wel" | "deels" | "niet" | "nvt";
interface Uitspraak {
  id: string;
  datum: string;
  instantie: "Raad van State" | "Rechtbank" | "Hoge Raad" | "EHRM";
  zaaknummer: string;
  titel: string;
  samenvatting: string;
  /* Uitkomst voor burgers, stichtingen en verenigingen die partij waren ("nvt" = geen burgerpartij in de zaak) */
  uitkomstBurgers: Uitkomst;
  /* Uitkomst voor commerciële projectontwikkelaars/eigenaren ("nvt" = geen ontwikkelaar partij) */
  uitkomstOntwikkelaar: Uitkomst;
  gebouwenToename: boolean;
  behoudGroen: boolean;
  toevoegingGroen: boolean;
  link: string;
}

const UITSPRAKEN: Uitspraak[] = [
  {
    id: "u1", datum: "09-07-2025", instantie: "Raad van State",
    zaaknummer: "202301565/1/R3 (ECLI:NL:RVS:2025:3076)",
    titel: "Tussenuitspraak Parkhaven: groene inrichting beter borgen",
    samenvatting: "De Afdeling legt de raad op binnen 26 weken gebreken in het bestemmingsplan Parkhaven te herstellen: de 650 woningen in acht woontorens bij de Euromast mogen, maar de groene inrichting van kade, oever en Euromast-omgeving is onvoldoende geborgd. Stichting Rotterdam Natuurlijk!, Stichting Groen Parkhaven en omwonenden zijn gehoord.",
    uitkomstBurgers: "deels", uitkomstOntwikkelaar: "deels",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: true,
    link: "https://www.raadvanstate.nl/uitspraken/@152090/202301565-1-r3/",
  },
  {
    id: "u2", datum: "08-04-2026", instantie: "Raad van State",
    zaaknummer: "202301565/4/R3 (ECLI:NL:RVS:2026:1931)",
    titel: "Einduitspraak Parkhaven: plan onherroepelijk, 650 woningen",
    samenvatting: "Na het herstelbesluit van de raad zijn de beroepen ongegrond: het bestemmingsplan Parkhaven is onherroepelijk en de 650 woningen in acht woontorens kunnen worden gebouwd. De geborgde groene inrichting is nu voldoende uitgewerkt. De beroepers, waaronder Stichting Rotterdam Natuurlijk!, zijn gehoord maar kregen geen gelijk.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: true,
    toevoegingGroen: true,
    link: "https://www.raadvanstate.nl/@157433/202301565-4-r3/",
  },
  {
    id: "u3", datum: "21-05-2025", instantie: "Raad van State",
    zaaknummer: "202207029/1/R3 en 202207068/1/R3 (ECLI:NL:RVS:2025:2292)",
    titel: "Tussenuitspraak Schiekadeblok: raad moet gebrek herstellen",
    samenvatting: "Vijf partijen, waaronder Stichting Rotterdam Natuurlijk! en de Bewonersvereniging Provenierswijk, zijn in beroep tegen het bestemmingsplan Schiekadeblok met 110.000 tot 140.000 m² nieuwbouw en torens tot 200 meter. De Afdeling ziet één gebrek rond de isolatiemaatregelen; de raad moest dat binnen 26 weken herstellen. Alle appellanten zijn gehoord.",
    uitkomstBurgers: "deels", uitkomstOntwikkelaar: "deels",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@150410/202207029-1-r3-en-202207068-1-r3/",
  },
  {
    id: "u4", datum: "16-04-2025", instantie: "Raad van State",
    zaaknummer: "202304343/1/R3 en 202304491/1/R3 (ECLI:NL:RVS:2025:1726)",
    titel: "Rijnhaven: 3.000 woningen, extra regels voor windgevaar",
    samenvatting: "Het bestemmingsplan Rijnhaven verandert de overslaghaven in Feijenoord in een woongebied met circa 3.000 woningen in torens tot 250 meter, een stadsstrand en een stadspark. Alleen het bezwaar over windgevaar is terecht: de Afdeling voegt zelf twee planregels toe zodat de torens alleen mogen als geen windgevaar optreedt. De omwonenden zijn gehoord.",
    uitkomstBurgers: "deels", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: true,
    link: "https://www.raadvanstate.nl/uitspraken/@149808/202304343-1-r3-en-202304491-1-r3/",
  },
  {
    id: "u5", datum: "25-10-2021", instantie: "Raad van State",
    zaaknummer: "202103542/2/R3 (ECLI:NL:RVS:2021:2360)",
    titel: "Zes platanen Delftseplein: kap blijft geblokkeerd (Tree House)",
    samenvatting: "Het college had aan de gemeente zelf een kapvergunning voor zes platanen aan het Delftseplein verleend, voor het project Tree House. De voorzieningenrechter had die al vernietigd in beroepen van omwonenden en Stichting de Bomenridders. Het college vroeg om tóch te mogen kappen, maar de Afdeling wijst dat af: de kap blijft geblokkeerd.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@127295/202103542-2-r3/",
  },
  {
    id: "u6", datum: "19-11-2014", instantie: "Raad van State",
    zaaknummer: "201305593/1/A2 (ECLI:NL:RVS:2014:4122)",
    titel: "Meelfabriek Latenstein blijft beschermd monument",
    samenvatting: "De staatssecretaris wees het complex Meelfabriek Latenstein in Katendrecht aan als beschermd monument. Eigenaren Codrico en Itwaco betoogden dat onderhoud en herstel onvoldoende konden worden uitgewerkt, maar de Afdeling bevestigt de rechtbank: de monumentaanwijzing blijft staan.",
    uitkomstBurgers: "nvt", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/@97726/201305593-1-a2/",
  },
  {
    id: "u7", datum: "25-02-2026", instantie: "Raad van State",
    zaaknummer: "202400285/1/R3 en 202407432/1/R3 (ECLI:NL:RVS:2026:1055)",
    titel: "Hilledijk en Tweebosbuurt: beroepen ongegrond, kap gaat door",
    samenvatting: "Bewonersvereniging Buurtgroep Tweebos en anderen zijn in beroep tegen plannen voor de Tweebosbuurt Oost. Zij wijzen op de kap van een rij Canadese populieren aan de Hilledijk en minimaal 1.800 m² groenverlies. De beroepen zijn niet-ontvankelijk en ongegrond; alleen een schadevergoeding van € 750 wordt toegekend. De nieuwbouw langs de Hilledijk kan doorgaan.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@156621/202400285-1-r3-en-202407432-1-r3/",
  },
  {
    id: "u8", datum: "26-10-2022", instantie: "Raad van State",
    zaaknummer: "202101596/1/R3 (ECLI:NL:RVS:2022:3090)",
    titel: "Feyenoord City: bestemmingsplan in zijn geheel vernietigd",
    samenvatting: "De Afdeling vernietigt het bestemmingsplan Feyenoord City, met het nieuwe stadion rond De Kuip, in zijn geheel: het plan is niet uitvoerbaar en over de financiering bestaat geen duidelijkheid. Appellanten zijn onder meer Stichting Vrienden van De Kuip en omwonenden. De verdichting rond De Kuip ligt stil.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/@133494/202101596-1-r3/",
  },
  {
    id: "u9", datum: "09-07-2025", instantie: "Raad van State",
    zaaknummer: "202302162/1/R3 (ECLI:NL:RVS:2025:3135)",
    titel: "Parkhaven hogere geluidswaarden: beroepen ongegrond",
    samenvatting: "Voor de bouw van 650 woningen in acht woongebouwen bij de Euromast stelde het college hogere geluidswaarden vast. Een omwonende en Stichting Rotterdam Natuurlijk! gingen in beroep; de Afdeling toetst vanwege het relativiteitsvereiste niet inhoudelijk en verklaart de beroepen ongegrond.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@152093/202302162-1-r3/",
  },
  {
    id: "u10", datum: "18-10-2023", instantie: "Raad van State",
    zaaknummer: "202102937/1/R3 (ECLI:NL:RVS:2023:3844)",
    titel: "Tree House hoogbouw gehandhaafd: beroepen omwonenden ongegrond",
    samenvatting: "Omwonenden zijn in beroep tegen de hogere geluidswaarden en het bestemmingsplan Rotterdam Central District, waarmee de hoogbouw Tree House van Provast aan het Delftseplein mogelijk wordt. De Afdeling verklaart de beroepen ongegrond: de hoogbouw kan doorgaan. De omwonenden zijn gehoord, ook op de zitting.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@139735/202102937-1-r3/",
  },
  {
    id: "u11", datum: "28-11-2025", instantie: "Rechtbank",
    zaaknummer: "ROT 25/8728 e.a. (ECLI:NL:RBROT:2025:13854)",
    titel: "Kap negen bomen Tree House mag door (voorlopige voorziening)",
    samenvatting: "Het college vergunde het kappen van negen bomen en het verplanten van vierentwintig bomen nabij het Delftseplein, voor hoogbouwproject Tree House. De voorzieningenrechter wijst het verzoek van vier bezwaarmakers om de kap te blokkeren af: de vergunning blijft gelden. De bezwaarmakers zijn wel gehoord, in bezwaar en op de zitting.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBROT:2025:13854",
  },
  {
    id: "u12", datum: "07-11-2012", instantie: "Raad van State",
    zaaknummer: "201200978/1/R4 (ECLI:NL:RVS:2012:BY2506)",
    titel: "DWL de Esch: plandeel roeivereniging Nautilus vernietigd",
    samenvatting: "De raad stelde het bestemmingsplan DWL-de Esch vast, met woningbouw rond de oude Drinkwaterleiding De Esch, naast volkstuinen en sportterreinen. Roeivereniging Nautilus krijgt deels gelijk: het plandeel op het roeiterrein wordt vernietigd; onvoldoende was gemotiveerd waarom wonen en sport daar samengaan. Partijen zijn gehoord op de zitting.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "nvt",
    gebouwenToename: true, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@87361/201200978-1-r4/",
  },
  {
    id: "u13", datum: "06-07-2005", instantie: "Raad van State",
    zaaknummer: "200407645/1",
    titel: "Schiebroekse Park: kap van 2.880 bomen mag",
    samenvatting: "Aan de dienst Gemeentewerken werd vergunning verleend voor het rooien, toppen, knotten of ringen van 2.880 bomen in het Schiebroekse Park. Een bewoonster vocht de vergunning aan tot aan de Raad van State. De Afdeling oordeelt dat zij uit haar woning geen zicht op de bomen heeft en geen belanghebbende is: haar bezwaar wordt niet-ontvankelijk verklaard.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "nvt",
    gebouwenToename: false, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@20496/200407645-1/",
  },
  {
    id: "u14", datum: "29-11-2006", instantie: "Raad van State",
    zaaknummer: "200603157/1",
    titel: "Masterplan Zuiderpark: ontheffing Flora- en faunawet blijft staan",
    samenvatting: "Voor het Masterplan Zuiderpark, de grote herinrichting van het park, kreeg Gemeentewerken ontheffing van de beschermingsbepalingen van de Flora- en faunawet. Stichting Natuurlijk Zuiderpark probeerde dat te blokkeren. De Afdeling bevestigt dat haar beroep niet-ontvankelijk is: de herinrichting mag doorgaan.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "nvt",
    gebouwenToename: false, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@5482/200603157-1/",
  },
  {
    id: "u15", datum: "02-06-2021", instantie: "Raad van State",
    zaaknummer: "202004002/1/R3 (ECLI:NL:RVS:2021:1175)",
    titel: "Nieuw Kralingen: 800 woningen aan het Kralingse Bos, één gebrek",
    samenvatting: "Het bestemmingsplan Boezembocht-Veilingterrein maakt woonwijk Nieuw Kralingen mogelijk met maximaal 800 woningen, direct aan het Kralingse Bos. Stoomstichting Nederland kreeg rond de evenementenregeling deels gelijk: de Afdeling vernietigt het plan op dat punt en draagt de raad op een nieuw besluit over evenementen te nemen.",
    uitkomstBurgers: "deels", uitkomstOntwikkelaar: "deels",
    gebouwenToename: true, behoudGroen: true,
    toevoegingGroen: true,
    link: "https://www.raadvanstate.nl/uitspraken/@125584/202004002-1-r3/",
  },
  {
    id: "u16", datum: "19-04-2021", instantie: "Rechtbank",
    zaaknummer: "ROT 21/1107 e.a. (ECLI:NL:RBROT:2021:3435)",
    titel: "Vernietiging kapvergunning zes platanen Delftseplein (Tree House)",
    samenvatting: "De voorzieningenrechter wijst de beroepen van omwonenden en Stichting de Bomenridders gegrond en vernietigt de vergunning om zes platanen te kappen en één te verplanten voor het project Tree House. Als monumentale bomen hadden ze beschermd moeten zijn; het college onderbouwde dat onvoldoende. De kap blijft voorlopig geblokkeerd.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBROT:2021:3435",
  },
  {
    id: "u17", datum: "20-09-2022", instantie: "Raad van State",
    zaaknummer: "202204872/2/R3 (ECLI:NL:RVS:2022:2710)",
    titel: "Verplanten zeven platanen Delftseplein mag voorlopig",
    samenvatting: "Nadat de kap was geblokkeerd, vergunde het college het verplanten van zeven platanen bij het Delftseplein. De voorzieningenrechter van de Afdeling wijst het verbodsverzoek af: de bomen mogen worden verplaatst en het project Tree House kan doorgaan. Verplanten vervangt zo het kappen.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@133053/202204872-2-r3/",
  },
  {
    id: "u18", datum: "23-02-2022", instantie: "Raad van State",
    zaaknummer: "202003775/1/R3 (ECLI:NL:RVS:2022:573)",
    titel: "Terbregge: bewoners verliezen, plandeel eigenaar vernietigd",
    samenvatting: "Tegen het bestemmingsplan Terbregge, rond het Terbregseveld met volkstuinen en kassen, voerden een bewonersorganisatie en grondeigenaar Kade Consult beroep. De bewoners verliezen; de grondeigenaar wint: het plandeel voor zijn percelen wordt vernietigd. In 2025 keurde de raad een hersteld plan met zeven woningen goed.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@129960/202003775-1-r3/",
  },
  {
    id: "u19", datum: "18-01-2023", instantie: "Raad van State",
    zaaknummer: "202104935/2/R3 (ECLI:NL:RVS:2023:173)",
    titel: "Kralingse Bos: evenementenplandeel vernietigd",
    samenvatting: "In de einduitspraak over het conserverende bestemmingsplan Kralingse Bos zijn de beroepen van De Jockey Club en horecagebruiker De Tuin van de Vier Windstreken gegrond: het evenementenplandeel voor de buitenrijbaan wordt vernietigd. Het overige plan, dat het bos beschermt, blijft staan.",
    uitkomstBurgers: "nvt", uitkomstOntwikkelaar: "deels",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@134905/202104935-2-r3/",
  },
  {
    id: "u20", datum: "07-06-2023", instantie: "Raad van State",
    zaaknummer: "202103542/1/R3 (ECLI:NL:RVS:2023:2207)",
    titel: "Kap van zes platanen Delftseplein definitief van tafel",
    samenvatting: "Het college ging in hoger beroep tegen de vernietiging van de kapvergunning voor zes platanen aan het Delftseplein. De Afdeling verklaart dat niet-ontvankelijk en veroordeelt het college in de proceskosten van Stichting de Bomenridders. De zes platanen blijven staan tot een nieuw besluit volgt.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@137609/202103542-1-r3/",
  },
  {
    id: "u21", datum: "07-06-2023", instantie: "Raad van State",
    zaaknummer: "202204872/1/R3 (ECLI:NL:RVS:2023:2122)",
    titel: "Bomenridders verliezen: verplanten platanen toegestaan",
    samenvatting: "De beroepen van Stichting de Bomenridders en omwonenden tegen de vergunning om zeven platanen bij het Delftseplein te verplanten, en tegen de aanwijzing van Tree House als stedelijk project, zijn ongegrond. De bomen mochten worden verplaatst en de hoogbouw kon doorgaan.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: true,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@137613/202204872-1-r3/",
  },
  {
    id: "u22", datum: "21-08-2024", instantie: "Raad van State",
    zaaknummer: "202107665/1/R3 (ECLI:NL:RVS:2024:3413)",
    titel: "Oranjebonnen: 128 hectare nieuwe natuur goedgekeurd",
    samenvatting: "Het bestemmingsplan Oranjebonnen voorziet in 128 hectare nieuwe natuur in de Oranjebuiten- en Bonnenpolder, waarvan 30 hectare voor natuurbegraven op drie locaties. Bedrijven vreesden schade aan hun voortbestaan en voerden beroep. De Afdeling verklaart de beroepen ongegrond: de natuuraanleg gaat door.",
    uitkomstBurgers: "nvt", uitkomstOntwikkelaar: "niet",
    gebouwenToename: false, behoudGroen: true,
    toevoegingGroen: true,
    link: "https://www.raadvanstate.nl/uitspraken/@145311/202107665-1-r3/",
  },
  {
    id: "u23", datum: "29-01-2025", instantie: "Raad van State",
    zaaknummer: "202405440/1/R3 (ECLI:NL:RVS:2025:180)",
    titel: "Carnisse Eiland: 545 woningen op groen naast het Zuiderpark",
    samenvatting: "Het bestemmingsplan Carnisse Eiland vervangt sportvelden, een buurttuin en groen tussen Carnisse en het Zuiderpark door maximaal 545 woningen. Appellanten wezen op het Rotterdamse Biodiversiteitskader en de Visie Openbare Ruimte. De Afdeling volgt dat niet: de beroepen zijn ongegrond en de bouw kan doorgaan.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@148085/202405440-1-r3/",
  },
  {
    id: "u24", datum: "23-04-2025", instantie: "Raad van State",
    zaaknummer: "202202375/1/R3 (ECLI:NL:RVS:2025:1846)",
    titel: "Hoofdweg 480-490: herstelopdracht aan raad en college",
    samenvatting: "Op de hoek van de Hoofdweg zijn maximaal 375 woningen gepland in torens van Triple Living. Twee omwonenden vreesden aantasting van hun woon- en leefklimaat. De Afdeling constateert meerdere gebreken in het bestemmingsplan en rond de omgevingsvergunning; raad en college kregen zestien weken om die te herstellen.",
    uitkomstBurgers: "wel", uitkomstOntwikkelaar: "deels",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@149969/202202375-1-r3/",
  },
  {
    id: "u25", datum: "17-06-2025", instantie: "Raad van State",
    zaaknummer: "202502276/2/R3 (ECLI:NL:RVS:2025:2752)",
    titel: "RISE Hofplein: voorlopige voorziening afgewezen",
    samenvatting: "Voor het RISE-project op Hofplein 33, met drie torens voor wonen, kantoren en een hotel, is ook bomenkap vergund. Horecaonderneming Villa Thalia en anderen vreesden geluidhinder en bedrijfsschade. De voorzieningenrechter wijst hun verzoek af: bouwen en kappen mogen voorlopig doorgaan.",
    uitkomstBurgers: "nvt", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@151731/202502276-2-r3/",
  },
  {
    id: "u26", datum: "24-06-2022", instantie: "Rechtbank",
    zaaknummer: "ROT 21/630 (ECLI:NL:RBROT:2022:5150)",
    titel: "Kap bomen Tweebosbuurt door rechtbank goedgekeurd",
    samenvatting: "Tegen de kapvergunning voor bomen in de Tweebosbuurt, nodig voor de herontwikkeling van de buurt, voerden bewoners beroep. De rechtbank oordeelt dat het belang van de herontwikkeling zwaarder woog dan behoud van de bomen; de herplantplicht compenseert. Het beroep is ongegrond: de bomen zijn gekapt.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBROT:2022:5150",
  },
  {
    id: "u27", datum: "26-11-2025", instantie: "Raad van State",
    zaaknummer: "202400841/1/R3 (ECLI:NL:RVS:2025:5764)",
    titel: "Terbregseveld: zeven woningen op kassen- en volkstuinencomplex",
    samenvatting: "Na de vernietiging van een plandeel van plan Terbregge stelde de raad een nieuw bestemmingsplan vast voor het Terbregseveld aan de Warmoeziersstraat: zeven woningen op een kassen- en volkstuinencomplex. De bewonersorganisatie vreesde bouwverkeeroverlast en achtte het plan zonder aparte bouwweg onuitvoerbaar. De Afdeling verklaart haar beroep ongegrond.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@154934/202400841-1-r3/",
  },
  {
    id: "u28", datum: "28-01-2026", instantie: "Raad van State",
    zaaknummer: "202405116/1/R3 (ECLI:NL:RVS:2026:495)",
    titel: "Mallegat: woontoren van 76 meter aan de Persoonshaven mag",
    samenvatting: "Het bestemmingsplan Mallegat maakt een woontoren van 76 meter met maximaal 193 appartementen mogelijk aan de Persoonshaven, tussen verzorgingshuis De Steenplaat en het Mallegatpark. De bewonersvereniging en omwonenden vreesden aantasting van het woonklimaat. De Afdeling verklaart hun beroepen niet-ontvankelijk en ongegrond.",
    uitkomstBurgers: "niet", uitkomstOntwikkelaar: "wel",
    gebouwenToename: true, behoudGroen: false,
    toevoegingGroen: false,
    link: "https://www.raadvanstate.nl/uitspraken/@156164/202405116-1-r3/",
  },
];

/* ==========================================================================
   HELPERS
   ========================================================================== */
const nf = new Intl.NumberFormat("nl-NL");

function voteOf(lid: Lid, v: Voorstel): Stem {
  if (v.stemmen) return v.stemmen[lid.id] ?? "afwezig";
  if (lid.rol === "wethouder") return v.college?.standpunt ?? "afwezig";
  return v.partijStandpunt[partijOp(lid, v.datum)] ?? "afwezig";
}

/* Leden die bij dit voorstel konden stemmen: bij echte stemdata iedereen die
   op de vergaderdatum zetelde; bij gecureerde voorstellen de partijen met een
   standpunt plus het college. */
function relevanteLeden(v: Voorstel): Lid[] {
  if (v.stemmen) return LEDEN.filter((l) => actiefOp(l, v.datum));
  const metPartij = Object.keys(v.partijStandpunt);
  return LEDEN.filter((l) => metPartij.includes(partijOp(l, v.datum)) || (l.rol === "wethouder" && v.college));
}

function stemmenTelling(v: Voorstel) {
  const kiesleden = v.stemmen
    ? LEDEN.filter((l) => actiefOp(l, v.datum))
    : LEDEN.filter((l) => l.rol === "raadslid");
  let voor = 0, tegen = 0, onthouding = 0, afwezig = 0;
  kiesleden.forEach((l) => {
    const s = voteOf(l, v);
    if (s === "voor") voor++;
    else if (s === "tegen") tegen++;
    else if (s === "onthouding") onthouding++;
    else afwezig++;
  });
  let aangenomen: boolean | null;
  if (v.stemmen) aangenomen = voor + tegen > 0 ? voor > tegen : null;
  else if (v.uitslag.startsWith("Aangenomen") || v.uitslag.startsWith("Vastgesteld") || v.uitslag.startsWith("Geopend") || v.uitslag.startsWith("In behandeling")) aangenomen = true;
  else if (v.uitslag.startsWith("Verworpen") || v.uitslag.startsWith("Afgewezen")) aangenomen = false;
  else aangenomen = null;
  return { voor, tegen, onthouding, afwezig, aangenomen };
}

function nhvVerwacht(v: Voorstel): Stem | null {
  if (v.nhv.status === "conform") return "voor";
  if (v.nhv.status === "strijdig") return "tegen";
  return null;
}

function lidScores(lid: Lid) {
  let partijT = 0, partijN = 0, rnT = 0, rnN = 0, nhvT = 0, nhvN = 0;
  VOORSTELLEN.forEach((v) => {
    const s = voteOf(lid, v);
    if (s === "afwezig") return;
    const ps = v.stemmen ? v.partijStandpunt[partijOp(lid, v.datum)] : lid.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(lid, v.datum)];
    if (ps && ps !== "afwezig") { partijN++; if (s === ps) partijT++; }
    if ((v.rn === "voor" || v.rn === "tegen") && (s === "voor" || s === "tegen")) {
      rnN++; if (s === v.rn) rnT++;
    }
    const verwacht = nhvVerwacht(v);
    if (verwacht && (s === "voor" || s === "tegen")) { nhvN++; if (s === verwacht) nhvT++; }
  });
  const pct = (t: number, n: number) => (n === 0 ? null : Math.round((t / n) * 100));
  return {
    partij: pct(partijT, partijN),
    rn: pct(rnT, rnN),
    nhv: pct(nhvT, nhvN),
  };
}

function fmtDatum(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
}

/* Raadsperiode op vergaderdatum (Rotterdamse verkiezingen: 16 maart 2022
   en 18 maart 2026). Het dashboard focust op de laatste twee raadsperioden;
   oudere voorstellen blijven als historisch ijkpunt zichtbaar en filterbaar. */
function raadsperiodeVan(datum: string) {
  if (datum >= "2026-03-18") return "2026-2030";
  if (datum >= "2022-03-16") return "2022-2026";
  return "2018-2022";
}
const RAADSPERIODES = ["2026-2030", "2022-2026", "2018-2022"];

function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ==========================================================================
   KLEINE UI-ONDERDELEN
   ========================================================================== */
function StemIcon({ stem, withLabel = false }: { stem: Stem; withLabel?: boolean }) {
  const map: Record<Stem, { icon: React.ReactNode; label: string; kleur: string }> = {
    voor: { icon: <IconCheck className="h-4 w-4" />, label: "Voor", kleur: THEME.voor },
    tegen: { icon: <IconXmark className="h-4 w-4" />, label: "Tegen", kleur: THEME.tegen },
    onthouding: { icon: <IconMinus className="h-4 w-4" />, label: "Onthouding", kleur: "inherit" },
    afwezig: { icon: <IconMinus className="h-4 w-4" />, label: "Afwezig", kleur: "inherit" },
  };
  const m = map[stem];
  return (
    <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: m.kleur }}>
      {m.icon}
      {withLabel && <span className="text-sm">{m.label}</span>}
    </span>
  );
}

function ScoreMeter({ label, pct, kleur }: { label: string; pct: number | null; kleur: string }) {
  return (
    <div className="min-w-[150px] flex-1">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="text-lg font-bold" style={{ color: kleur }}>
          {pct === null ? "n.v.t." : `${pct}%`}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="meter" aria-valuenow={pct ?? undefined} aria-label={label}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct ?? 0}%`, backgroundColor: kleur }} />
      </div>
    </div>
  );
}

function NhBadge({ status }: { status: "conform" | "strijdig" | "neutraal" }) {
  if (status === "conform")
    return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> NHV: conform</Badge>;
  if (status === "strijdig")
    return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> NHV: strijdig</Badge>;
  return <Badge variant="outline">NHV: neutraal</Badge>;
}

/* Tooltip bij hover of toetsenbordfocus: beweeg over het element om de
   toelichting te zien; op een touchapparaat werkt tikken ook. */
function ClickTooltip({
  inhoud,
  placement = "bottom",
  className = "",
  children,
}: {
  inhoud: React.ReactNode;
  placement?: "top" | "bottom";
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`relative ${className}`}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-label="Toelichting"
        className="block cursor-pointer rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {children}
      </div>
      {open && (
        <div
          role="tooltip"
          className={`absolute left-0 z-50 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xl ${
            placement === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
          }`}
        >
          {inhoud}
          <div className="mt-2 text-right">
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false); }}
              className="rounded-md px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   TAB: STEMGEDRAG
   ========================================================================== */
function StemgedragTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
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

function VoorstelUitgebreid({ v, onOpenLid }: { v: Voorstel; onOpenLid: (l: Lid) => void }) {
  const verwacht = nhvVerwacht(v);
  const partijen = Object.keys(PARTIJKLEUR);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Linkerkolom: uitslag, standpunten en bronnen */}
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline">Uitslag: {v.uitslag}</Badge>
            <Badge variant="outline">Raadsperiode {raadsperiodeVan(v.datum)}</Badge>
            {v.indieners && <span className="text-xs text-slate-600">Indieners: {v.indieners}</span>}
          </div>
          <a href={v.bron} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
            <IconEye className="h-3.5 w-3.5" /> {v.bronLabel}
          </a>
          {!v.stemverdelingBekend && (
            <p className="mt-2 text-xs text-slate-600">De stemverdeling per partij volgt na publicatie van het officiële raadsverslag.</p>
          )}
        </div>
        {v.rn ? (
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 bg-emerald-50 p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconLeaf className="h-3.5 w-3.5" /> Rotterdam Natuurlijk!</div>
            <p className="mb-2"><StemIcon stem={v.rn} withLabel /></p>
            <p className="text-sm leading-relaxed text-slate-700">{v.rnMotivatie}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">Rotterdam Natuurlijk!</div>
            <p className="text-sm text-slate-600">Voor dit voorstel heeft Stichting Rotterdam Natuurlijk! (nog) geen gepubliceerd standpunt.</p>
          </div>
        )}
        <div className={`rounded-xl border border-slate-200 border-l-4 p-4 ${v.nhv.status === "strijdig" ? "border-l-red-500 bg-red-50" : "border-l-emerald-500 bg-emerald-50"}`}>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700"><IconGavel className="h-3.5 w-3.5" /> Natuurherstelverordening</div>
          <p className="mb-2"><NhBadge status={v.nhv.status} /></p>
          <p className="text-sm leading-relaxed text-slate-700">{v.nhv.toelichting}</p>
          <p className="mt-2 text-xs text-slate-600">Bron: {v.nhv.bepaling} ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Cobra Groeninzicht</a>{" "}·{" "}
            <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Kaartviewer</a>
          </p>
        </div>
        {v.college ? (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-700"><StemIcon stem={v.college.standpunt} withLabel /> — {v.college.toelichting}</p>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-100 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-600">College van B&amp;W</div>
            <p className="text-sm text-slate-600">Het collegestandpunt volgt via het officiële raadsverslag.</p>
          </div>
        )}
      </div>

      {/* Rechterkolom: partijstandpunten en stemmen */}
      <div className="space-y-4">
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Officiële partijstandpunten</div>
        <div className="flex flex-wrap gap-2">
          {partijen.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[p] }} />
              <span className="font-semibold">{p}</span>
              <StemIcon stem={v.partijStandpunt[p] ?? "afwezig"} />
            </span>
          ))}
        </div>
        </div>

      {/* Stemmen per persoon */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Stemmen per persoon</div>
          <span className="text-[11px] font-medium text-slate-400">{verwacht ? `NHV-verwachting: ${verwacht}` : "NHV: neutraal"}</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Raadslid / wethouder</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {relevanteLeden(v).map((l) => {
                const s = voteOf(l, v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? (s === verwacht) : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(l, v.datum)] : l.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(l, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={l.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <button
                        className="inline-flex flex-wrap items-center gap-1.5 font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenLid(l)}
                        aria-label={`Open profiel van ${l.naam}`}
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PARTIJKLEUR[l.partij] }} />
                        {l.naam}
                        <span className="text-xs font-normal text-slate-500">({l.partij})</span>
                        {l.rol === "wethouder" && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">B&amp;W</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2"><StemIcon stem={s} withLabel /></td>
                    <td className="px-3 py-2">
                      {lijn === null ? <span className="text-slate-400">—</span> : lijn
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> in lijn</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> afwijkend</span>}
                    </td>
                    <td className="px-3 py-2">
                      {conform === null ? <span className="text-slate-400">—</span> : conform
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> conform</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> strijdig</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-400">Partijlijn: gestemd in lijn met de fractiemeerderheid van de eigen partij. Wethouders hebben in de raad geen stemrecht; hun stemmen van vóór aantreden als college (juli 2026) telden nog als raadslid. Klik op een naam voor het stemoverzicht en conformiteitsscores van deze persoon.</p>
      </div>
      </div>
    </div>
  );
}

function LidProfiel({ lid, onOpenVoorstel }: { lid: Lid; onOpenVoorstel: (v: Voorstel) => void }) {
  const scores = lidScores(lid);
  return (
    <div className="space-y-5">
      <DialogHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }}>
            {lid.naam.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div>
            <DialogTitle className="text-left text-xl">{lid.naam}</DialogTitle>
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIJKLEUR[lid.partij] }} />
              {lid.partij} · {lid.zetels ?? ZETELS[lid.partij] ?? "?"} zetels{(lid.coalitie ?? COALITIE.includes(lid.partij)) ? " · coalitie" : " · oppositie"} · {lid.rol === "wethouder" ? `Wethouder${lid.portefeuille ? ` (${lid.portefeuille})` : ""}` : "Raadslid"}{lid.van ? ` · zetel ${lid.van.slice(0, 4)}${lid.tot ? `-${lid.tot.slice(0, 4)}` : "-nu"}` : ""} · <IconUsers2 className="h-3.5 w-3.5" /> {VOORSTELLEN.filter((v) => voteOf(lid, v) !== "afwezig").length} stemmen
            </p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-wrap gap-4">
        <ScoreMeter label="Conform eigen partijstandpunt" pct={scores.partij} kleur={PARTIJKLEUR[lid.partij]} />
        <ScoreMeter label="Overeenkomst Rotterdam Natuurlijk!" pct={scores.rn} kleur="#0d9488" />
        <ScoreMeter label="Overeenkomst NHV-doelen" pct={scores.nhv} kleur="#15803d" />
      </div>

      <div>
        <h4 className="mb-2 text-sm font-bold text-slate-700">Stemoverzicht over tijd</h4>
        {lid.rol === "wethouder" && (
          <p className="mb-2 text-xs text-slate-500">Wethouders hebben in de gemeenteraad geen stemrecht; onderstaande stemmen zijn geplaatst vóór aantreden als college van B&amp;W.</p>
        )}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Datum</th>
                <th className="px-3 py-2">Voorstel</th>
                <th className="px-3 py-2">Stem</th>
                <th className="px-3 py-2">Partijlijn</th>
                <th className="px-3 py-2">NHV</th>
              </tr>
            </thead>
            <tbody>
              {[...VOORSTELLEN].sort((a, b) => (a.datum < b.datum ? 1 : -1)).filter((v) => voteOf(lid, v) !== "afwezig").map((v) => {
                const s = voteOf(lid, v);
                const verwacht = nhvVerwacht(v);
                const conform = verwacht && (s === "voor" || s === "tegen") ? s === verwacht : null;
                const ps = v.stemmen ? v.partijStandpunt[partijOp(lid, v.datum)] : lid.rol === "wethouder" ? v.college?.standpunt : v.partijStandpunt[partijOp(lid, v.datum)];
                const lijn = ps && ps !== "afwezig" && s !== "afwezig" ? (s === ps) : null;
                return (
                  <tr key={v.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fmtDatum(v.datum)}</td>
                    <td className="px-3 py-2">
                      <button
                        className="text-left font-medium text-slate-900 underline-offset-2 hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        onClick={() => onOpenVoorstel(v)}
                      >
                        {v.titel}
                      </button>
                    </td>
                    <td className="px-3 py-2"><StemIcon stem={s} withLabel /></td>
                    <td className="px-3 py-2">
                      {lijn === null ? <span className="text-slate-400">—</span> : lijn
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /> in lijn</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /> afwijkend</span>}
                    </td>
                    <td className="px-3 py-2">
                      {conform === null ? <span className="text-slate-400">—</span> : conform
                        ? <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck className="h-4 w-4" /></span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><IconXmark className="h-4 w-4" /></span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   TAB: BOMEN & GROEN
   ========================================================================== */
function kroonKleur(pct: number) {
  if (pct >= 30) return "#14532d";
  if (pct >= 20) return "#22c55e";
  if (pct >= 10) return "#fbbf24";
  return "#f97316";
}

function kroonStatusTekst(pct: number, key: string) {
  if (key === "HAV") return "Haven- en bedrijventerrein: de 30%-norm voor woonbuurten geldt hier niet, en dit gebied valt grotendeels buiten de officiële stedelijke ecosysteemgebieden van de NHV.";
  if (pct >= 30) return "Voldoende: voldoet aan de 30% boomkroonbedekking uit de 3-30-300-vuistregel.";
  if (pct >= 20) return "Matig: ruim boven het Rotterdamse gemiddelde van 10%, maar nog onder de 30%-norm voor woonbuurten.";
  if (pct >= 10) return "Onvoldoende: duidelijk onder de 30%-norm voor woonbuurten, een vergroeningsopgave.";
  return "Grote vergroeningsopgave: ver onder de 30%-norm voor woonbuurten.";
}

/* Informatie-pictogram (.inline, geen externe iconenlibrary nodig) */
function IcoonInfo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function BomenTab({ focus, onFocusHandled, onOpenParkhaven }: { focus: ZoekFocus | null; onFocusHandled: () => void; onOpenParkhaven: () => void }) {
  const [view, setView] = useState<"kaart" | "lijst" | "gemeente">("kaart");
  const [selMelding, setSelMelding] = useState<string | null>(null);
  const [kroonOpen, setKroonOpen] = useState(false);
  const [selWijk, setSelWijk] = useState<string | null>(null);
  const [wijkTabelOpen, setWijkTabelOpen] = useState(true);
  const [wijkRestOpen, setWijkRestOpen] = useState(false);
  const [batenPeriode, setBatenPeriode] = useState<"aanplant2026" | "aanplant5jaar">("aanplant5jaar");
  const [batenUitlegOpen, setBatenUitlegOpen] = useState(false);
  const [batenLocatie, setBatenLocatie] = useState<"stad" | "parkhaven">("stad");
  const [tijdlijnTip, setTijdlijnTip] = useState<{ fase: string; x: number; y: number } | null>(null);
  const [hoverWijk, setHoverWijk] = useState<string | null>(null);
  const [wijkTip, setWijkTip] = useState<{ x: number; y: number } | null>(null);
  const [kaartTypes, setKaartTypes] = useState<Record<string, boolean>>({ geplant: true, gekapt: true, ziek: true, kapVerleend: true, kapAangevraagd: true });
  const countUp = useCountUp(KROON_OPP_M2);

  /* Zoekresultaat uit de globale zoekbalk openen (melding op de kaart tonen) */
  useEffect(() => {
    if (!focus) return;
    if (focus.soort === "melding") {
      const melding = MELDINGEN.find((m) => m.id === focus.id);
      if (melding) {
        setKaartTypes((t) => ({ ...t, [melding.type]: true }));
        setSelMelding(focus.id);
        setView("kaart");
      }
      onFocusHandled();
    }
  }, [focus]);

  /* LIVE: bomenregister en kapvergunningenregister direct bij de gemeente ophalen */
  const [live, setLive] = useState<LiveData | null>(null);
  const [liveOk, setLiveOk] = useState(false);

  useEffect(() => {
    let actief = true;
    (async () => {
      try {
        const kapJson = await (await fetch(LIVE_KAP_URL)).json();
        let bomen: number | null = null;
        try {
          const bomenJson = await (await fetch(LIVE_BOMEN_URL)).json();
          if (typeof bomenJson.count === "number") bomen = bomenJson.count;
        } catch {
          /* boomteller valt terug op de momentopname */
        }
        const features: { attributes?: Record<string, unknown>; geometry?: { x: number; y: number } }[] = kapJson.features || [];
        if (!features.length) return;
        const kap: LiveKapPunt[] = features.map((f) => {
          const a = (f.attributes || {}) as Record<string, string | number | null>;
          const g = (f.geometry || { x: 0, y: 0 }) as { x: number; y: number };
          const ms = Number(a.Datum_Kapvergunning_aangevraagd || 0);
          return {
            id: "KAP-" + String(a.BEHEEROBJECTOMSCHRIJVING || g.x + "-" + g.y),
            boom: String(a.BEHEEROBJECTOMSCHRIJVING || "onbekend"),
            soort: String(a.BOOMSORTIMENT || "onbekende soort"),
            maatregel: String(a.MAATREGEL || ""),
            status: String(a.Status_kapvergunning || "onbekend"),
            datum: ms ? new Date(ms).toLocaleDateString("nl-NL") : "onbekend",
            datumMs: ms,
            kx: KAP_SVG.ax * g.x + KAP_SVG.bx * g.y + KAP_SVG.cx,
            ky: KAP_SVG.ay * g.x + KAP_SVG.by * g.y + KAP_SVG.cy,
          };
        });
        if (!actief) return;
        setLive({
          bomen,
          kap,
          verleend: kap.filter((i) => i.status === "verleend").length,
          aangevraagd: kap.filter((i) => i.status === "aangevraagd").length,
          verwijderen: kap.filter((i) => i.maatregel === "Boom verwijderen").length,
          snoei: kap.length - kap.filter((i) => i.maatregel === "Boom verwijderen").length,
        });
        setLiveOk(true);
      } catch {
        /* momentopname blijft staan */
      }
    })();
    return () => {
      actief = false;
    };
  }, []);

  /* Live kapvergunningen als punten op de kaart, met exacte positie */
  const livePunten: Melding[] = useMemo(
    () =>
      live
        ? live.kap.map((p) => ({
            id: p.id,
            datum: p.datum,
            type: p.status === "verleend" ? "kapVerleend" : "kapAangevraagd",
            locatie: p.soort,
            status: "kapvergunning " + p.status,
            detail: "Boom nr. " + p.boom + (p.maatregel ? " · " + p.maatregel : ""),
            bron: "Kapvergunningenregister gemeente Rotterdam (live)",
            link: LIVE_KAP_KAART,
            x: 0,
            y: 0,
            lat: 0,
            lon: 0,
            kx: p.kx,
            ky: p.ky,
          }))
        : [],
    [live]
  );

  /* Kapvergunningen per aanvraag gegroepeerd: aantal bomen per aanvraag */
  const kapGroepen = useMemo(() => {
    if (!live) return [];
    const groepen = new Map<string, { key: string; datumMs: number; datum: string; status: string; aantal: number; soorten: string[] }>();
    for (const p of live.kap) {
      const key = p.datumMs + "-" + p.status;
      const g = groepen.get(key) || { key, datumMs: p.datumMs, datum: p.datum, status: p.status, aantal: 0, soorten: [] };
      g.aantal += 1;
      if (p.soort && p.soort !== "onbekende soort" && g.soorten.length < 3 && !g.soorten.includes(p.soort)) g.soorten.push(p.soort);
      groepen.set(key, g);
    }
    return Array.from(groepen.values()).sort((a, b) => b.datumMs - a.datumMs);
  }, [live]);

  const liveBomen = live && live.bomen != null ? live.bomen : LIVE_SNAPSHOT.bomen;
  const liveKapAantal = live ? live.kap.length : LIVE_SNAPSHOT.kapTotaal;
  const liveKapVerleend = live ? live.verleend : LIVE_SNAPSHOT.verleend;
  const liveKapAangevraagd = live ? live.aangevraagd : LIVE_SNAPSHOT.aangevraagd;
  const liveKapVerwijderen = live ? live.verwijderen : LIVE_SNAPSHOT.verwijderen;
  const liveKapSnoei = live ? live.snoei : LIVE_SNAPSHOT.snoei;
  const alleKaartMeldingen = useMemo(() => [...MELDINGEN, ...livePunten], [livePunten]);
  const kaartMeldingen = alleKaartMeldingen.filter((m) => kaartTypes[m.type]);

  const typeTelling = {
    geplant: MELDINGEN.filter((m) => m.type === "geplant").length,
    gekapt: MELDINGEN.filter((m) => m.type === "gekapt").length,
    ziek: MELDINGEN.filter((m) => m.type === "ziek").length,
  };

  return (
    <div className="space-y-5">
      {/* Bomenteller */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-emerald-100">
              <IconLeaf className="h-4 w-4" /> Netto boomkroonoppervlakte in Rotterdam (NHV-artikel 8)
              <ClickTooltip
                className="ml-1"
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Wat is boomkroonoppervlakte?</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner. 72% groeit op openbare grond.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies t.o.v. de nulmeting, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend. Steden onder de referentiewaarde hebben een vergroeningsopgave.</p>
                  </div>
                }
              >
                <IcoonInfo className="h-4 w-4 text-emerald-100" />
              </ClickTooltip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-6">
              <div>
                <div className="text-5xl font-extrabold tabular-nums">{nf.format(countUp)} <span className="text-xl font-semibold text-emerald-100">m²</span></div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100">
                  <IconArrowTrendUp className="h-4 w-4" /> {nf.format(KROON_OPP_HA)} hectare · {KROON_PCT_GEMEENTE}% van het gemeentegebied
                </p>
              </div>
              <div className="flex gap-4 rounded-xl bg-emerald-900/30 p-4 text-sm">
                <div>
                  <div className="text-2xl font-bold tabular-nums">{KROON_PCT_STED}%</div>
                  <div className="text-emerald-100">bedekking in het hele stedelijke gebied ({KROON_KM2_STED} km², excl. haven- en industriegebied)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tabular-nums">+{nf.format(NETTO_TOENAME_2025)}</div>
                  <div className="text-emerald-100">bomen erbij in 2025 (netto) · {nf.format(BOMEN_KAP_2025)} bomen in verleende kapvergunningen</div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-50">
              <span className="font-semibold">Wat betekent dit getal?</span>{" "}
              De boomkroonoppervlakte is het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële NHV-maat voor stedelijk groen. Rotterdam telt {nf.format(KROON_OPP_HA)} hectare ({KROON_PCT_GEMEENTE}% van het gemeentegebied, {KROON_M2_PER_INWONER} m² per inwoner), gemeten in april 2025. Bij middagzon is dit oppervlak ook de schaduw die alle bomen samen werpen; op schaduwplekken liggen oppervlakken volgens de US EPA tot 11-25°C koeler dan in de volle zon. Beweeg over het info-pictogram voor de volledige uitleg.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-emerald-200">
                NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking in stedelijk gebied, vanaf 2031 elke zes jaar een toenemende trend · Meting:{" "}
                <a href={KROON_BRON} target="_blank" rel="noreferrer" className="underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Klimaateffectatlas — Bomen per buurt (april 2025)</a>
              </p>
              <button
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                onClick={() => setKroonOpen(true)}
              >
                <IconEye className="h-3.5 w-3.5" /> Details: per wijk en type
              </button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
              <IconChart className="h-4 w-4" /> Boomkroon per Rotterdammer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-extrabold text-emerald-700">{KROON_M2_PER_INWONER} <span className="text-xl font-semibold text-slate-400">m²</span></div>
            <p className="mt-1 text-sm text-slate-600">{nf.format(KROON_OPP_M2)} m² boomkroon ÷ {nf.format(INWONERS)} inwoners (1 jan 2025) · ±{(BOMEN_TOTAAL_INCL_BOS / INWONERS).toFixed(2).replace(".", ",")} bomen per inwoner ({nf.format(BOMEN_TOTAAL_INCL_BOS)} bomen incl. bosplantsoen)</p>
            <p className="mt-2 text-xs text-slate-400">Trend bomenbestand openbaar gebied (beweeg over de lijn voor jaartallen):</p>
            <div
              className="mt-2 h-28"
              role="img"
              aria-label={`Trend bomenbestand openbaar gebied, ${BOMEN_TREND[0].jaar} tot ${BOMEN_TREND[BOMEN_TREND.length - 1].jaar}: van ${nf.format(BOMEN_TREND[0].stand)} naar ${nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)} bomen`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="jaar"
                    interval={0}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    domain={["dataMin - 1500", "dataMax + 1500"]}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => [nf.format(value), "Bomen in beheer"]}
                    labelFormatter={(jaar: string) => `Per 1 januari ${Number(jaar) + 1}`}
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* STAND T.O.V. NHV-NULPUNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconArrowTrendUp className="h-4 w-4 text-emerald-700" /> Stand t.o.v. het NHV-nulpunt (18 augustus 2024)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Bomenbestand (openbaar gebied)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</span>
                <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> toename</Badge>
              </div>
              <p className="mt-1 text-xs text-emerald-900/80">
                netto sinds 1 januari 2024, de meting vlak vóór het nulpunt: {nf.format(NHV_NULPUNT.start)} bomen {">"} {nf.format(NHV_NULPUNT.stand)} bomen (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Boomkroon (officiële NHV-maatstaf)</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-slate-800">{KROON_PCT_GEMEENTE}%</span>
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> EU-hermeting vanaf 2030</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Eerste meting ná het nulpunt: april 2025 ({nf.format(KROON_OPP_HA)} ha boomkroon). De officiële vergelijking met de Copernicus-nulmeting 2024 volgt pas bij de EU-hermeting vanaf 2030.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Tijdlijn naar de 2030-norm</p>
              <div
                className="relative mt-6 h-2 rounded-full bg-slate-200"
                role="img"
                aria-label={`Tijdlijn van het nulpunt op ${NHV_NULPUNT.datum} naar de norm van 31 december 2030. Positie nu: ${NHV_NULPUNT.voortgangPct} procent van de periode verstreken. Meting april 2025: ${nf.format(KROON_OPP_HA)} hectare boomkroon.`}
              >
                <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 left-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-700 shadow" />
                <div className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-600 shadow" style={{ left: `${NHV_NULPUNT.voortgangPct}%` }} />
                <div className="absolute -top-1 right-0 h-4 w-4 translate-x-1/2 rounded-full border-2 border-white bg-amber-500 shadow" />
                {/* Hover-zones: per fase uitleg bij de cursor */}
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: 0, width: `${NHV_NULPUNT.voortgangPct}%` }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt-nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, right: 0 }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu-norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: 0, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nulpunt", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ left: `${NHV_NULPUNT.voortgangPct}%`, transform: "translateX(-50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "nu", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
                <div
                  className="absolute -top-2 h-6 w-6 cursor-help"
                  style={{ right: 0, transform: "translateX(50%)" }}
                  onPointerEnter={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => setTijdlijnTip({ fase: "norm", x: e.clientX, y: e.clientY })}
                  onPointerLeave={() => setTijdlijnTip(null)}
                />
              </div>
              {tijdlijnTip && (
                <KaartTip x={tijdlijnTip.x} y={tijdlijnTip.y}>
                  {tijdlijnTip.fase === "nulpunt" && (
                    <div>
                      <p className="font-bold text-slate-800">18 augustus 2024 · nulpunt</p>
                      <p className="mt-1">De Natuurherstelverordening treedt in werking. Uitgangspunt is de boomkroonbedekking in het stedelijke gebied op dit moment (Copernicus-nulmeting 2024).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nulpunt-nu" && (
                    <div>
                      <p className="font-bold text-slate-800">18 aug 2024 tot nu</p>
                      <p className="mt-1">Eerste meting na het nulpunt (april 2025): {nf.format(KROON_OPP_HA)} ha boomkroon. Bomenbestand openbaar gebied: +{nf.format(NHV_NULPUNT.nettoSinds)} bomen sinds 1 januari 2024 (bomenbalans).</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu" && (
                    <div>
                      <p className="font-bold text-slate-800">Nu · {LAATST_BIJGEWERKT.split(",")[0]}</p>
                      <p className="mt-1">{nf.format(KROON_OPP_HA)} ha boomkroon (meting april 2025): {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_PCT_STED}% van het stedelijke gebied.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "nu-norm" && (
                    <div>
                      <p className="font-bold text-slate-800">Van nu tot 31 december 2030</p>
                      <p className="mt-1">Norm: geen nettoverlies van boomkroonbedekking t.o.v. de nulmeting (NHV-art. 8). De officiële vergelijking volgt bij de EU-hermeting vanaf 2030.</p>
                    </div>
                  )}
                  {tijdlijnTip.fase === "norm" && (
                    <div>
                      <p className="font-bold text-slate-800">31 december 2030 · norm</p>
                      <p className="mt-1">Geen nettoverlies van boomkroonbedekking. Vanaf 1 januari 2031 geldt: elke zes jaar een aantoonbaar toenemende trend.</p>
                    </div>
                  )}
                </KaartTip>
              )}
              <div className="mt-3 flex flex-wrap justify-between gap-1 text-[11px] font-medium text-slate-500">
                <span>18 aug 2024 · nulpunt</span>
                <span className="font-bold text-emerald-700">nu: {nf.format(KROON_OPP_HA)} ha boomkroon</span>
                <span>31 dec 2030 · geen nettoverlies</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">Landelijke status: de nulmeting is vastgelegd (PBL, 18 februari 2026); de definitieve nulmeting met alle gegevens over het startjaar 2024 volgde op 25 augustus 2026. Of Nederland in 2030 boven de nulmeting uitkomt, wordt pas dan beoordeeld.</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Toelichting: de bomenbalans telt alleen bomen in openbaar gebied (bosplantsoen buiten beschouwing gelaten); kap op particuliere grond is daarin niet meegewogen (in 2025: 2.959 bomen in verleende kapvergunningen, geteld in officiële besluiten). De gemeente spreekt van toename van groen, terwijl Natuur &amp; Milieu in 2024 voor Rotterdam een afname van het totale groenoppervlak constateerde; de gemeente gaat dat verschil onderzoeken. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (2024: +536; 2025: +1.155), officiële gemeentebladpublicaties van verleende kapvergunningen, Klimaateffectatlas (meting april 2025), PBL-nulmeting groen (18 februari 2026; definitieve versie met alle gegevens over startjaar 2024: 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMKROONTREND: officiële trend nog niet meetbaar, wel richting-indicatoren */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Boomkroontrend: neemt het kroonvolume af of toe?
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> officiële trend volgt bij de tweede meting</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-slate-700">
            Er is pas <span className="font-semibold">één</span> kroonmeting na het nulpunt (april 2025: {nf.format(KROON_OPP_HA)} hectare). Of het kroonvolume officieel afneemt of toeneemt, valt daarmee nog niet te zeggen: de vergelijking met de PBL-nulmeting 2024 volgt bij de EU-hermeting vanaf 2030. De beschikbare cijfers laten wél zien waar de druk op de kroonbedekking vandaan komt:
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Omhoog: netto aanwas bomen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NHV_NULPUNT.nettoSinds)}</p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                bomen erbij netto sinds 1 januari 2024 (+{NHV_NULPUNT.mutatie2024} in 2024, +{nf.format(NHV_NULPUNT.mutatie2025)} in 2025; bomenbalans openbaar gebied). Let op: jonge bomen dragen de eerste jaren nog weinig bij aan de kroonbedekking; een volwassen boom bedekt gemiddeld ±{GEM_KROON_PER_BOOM} m².
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-red-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconArrowTrendDown className="h-3.5 w-3.5" /> Omlaag: verleende kapvergunningen</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-red-700">{nf.format(BOMEN_KAP_2025)}</p>
              <p className="mt-1 text-xs leading-relaxed text-red-900/80">
                bomen met kapvergunning in 2025 (inclusief particuliere grond, geteld in officiële besluiten). Samen goed voor tot ±{((BOMEN_KAP_2025 * GEM_KROON_PER_BOOM) / 10000).toFixed(1).replace(".", ",")} hectare kroon die kan verdwijnen. Kap van volwassen bomen slaat direct op de kroonbedekking; herplant compenseert dat pas na jaren.
              </p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconEye className="h-3.5 w-3.5" /> Signaal: totaal groen daalt</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-800">2024</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                Natuur &amp; Milieu constateerde voor Rotterdam een afname van het totale groenoppervlak. Groen is een bredere maat dan boomkroon (ook gras en struiken tellen mee), maar het is wel een signaal in dezelfde richting. De gemeente gaat het verschil met eigen cijfers onderzoeken.
              </p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm leading-relaxed text-slate-700">
            <span className="font-semibold">Indicatief beeld:</span> korte termijn lichte druk omlaag (kap van volwassen bomen werkt direct), langere termijn lichte druk omhoog door de netto aanwas. Of het netto-resultaat in 2030 plus of min is, bepaalt de officiële hermeting van de boomkroonbedekking vanaf 2030.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Bronnen: jaarlijkse bomenbalans gemeente Rotterdam, verleende kapvergunningen uit officiële gemeentebladpublicaties (geteld door Stichting Rotterdam Natuurlijk!), Klimaateffectatlas — Bomen per buurt (april 2025), Natuur &amp; Milieu Groenmonitor (2024), PBL-nulmeting stedelijk groen en boomkroonbedekking (2024, definitieve versie 25 augustus 2026).
          </p>
        </CardContent>
      </Card>

      {/* BOOMBATEN-BALANS: wat verwijdering wegneemt en wat aanplant toevoegt */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconChart className="h-4 w-4" /> Boombaten-balans: wat er weggaat en wat aanplant toevoegt
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> baten geverifieerd (Bomenspotter, i-Tree ECO NL)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-2xl text-sm leading-relaxed text-slate-700">
              Van elke boom in het officiële bomenregister is de kroonbreedte gemeten. Daarmee is per boom het kroonoppervlak te berekenen en, met kengetallen uit echte per-boomwaarden van Bomenspotter (i-Tree ECO NL en EuroTrees), ook de CO2-vastlegging, waterafvang, luchtzuivering en de geschatte jaarlijkse boombaten. Hier staat de som van al die waarden aan twee kanten van de balans.
            </p>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies de locatie van de boombaten-balans">
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "stad" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("stad")}
                >
                  hele stad
                </button>
                <button
                  className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenLocatie === "parkhaven" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                  onClick={() => setBatenLocatie("parkhaven")}
                >
                  Parkhaven
                </button>
              </div>
              {batenLocatie === "stad" ? (
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold" role="group" aria-label="Kies met welke aanplant de verwijderingen worden vergeleken">
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant2026" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant2026")}
                  >
                    aanplant 2026
                  </button>
                  <button
                    className={`rounded-md px-2.5 py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${batenPeriode === "aanplant5jaar" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-200"}`}
                    onClick={() => setBatenPeriode("aanplant5jaar")}
                  >
                    aanplant 2022 t/m 2026
                  </button>
                </div>
              ) : (
                <p className="text-right text-[11px] leading-snug text-slate-500">Locatiefilter: kapvergunning Parkhaven 19, {PARKHAVEN.kapN} bomen + {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen (verleend 30 oktober 2025)</p>
              )}
            </div>
          </div>
          {(() => {
            const isParkhaven = batenLocatie === "parkhaven";
            const weg = isParkhaven
              ? { kop: "Kap Parkhaven 19 (vergunning)", n: PARKHAVEN.bsN, ha: PARKHAVEN.bsKroonM2 / 10000 }
              : { kop: "Weg (2026)", n: KAP_2026_REG.n, ha: KAP_2026_REG.ha };
            const bij = isParkhaven
              ? { kop: "Herplant Parkhaven (verplicht, volgroeid)", n: PARKHAVEN.verplichtN, ha: PARKHAVEN.verplichtKroonM2 / 10000 }
              : batenPeriode === "aanplant2026"
                ? { kop: "Aanplant 2026 (t/m 15 november)", n: AANPLANT_REG[AANPLANT_REG.length - 1].n, ha: AANPLANT_REG[AANPLANT_REG.length - 1].ha }
                : { kop: "Aanplant 2022 t/m 2026 (huidige kroon)", n: AANPLANT_5JAAR.n, ha: AANPLANT_5JAAR.ha };
            const ha1 = (x: number) => x.toFixed(1).replace(".", ",");
            const ha2 = (x: number) => x.toFixed(2).replace(".", ",");
            // volwassen kengetallen voor de kap-kant, jonge voor de aanplant-kant
            const ton1 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.co2JongKgPerM2 : ITREE.co2KgPerM2)) / 1000).toFixed(1).replace(".", ",");
            const mlnl2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2)) / 1000000).toFixed(2).replace(".", ",");
            const mlnkwh2 = (ha: number, jong = false) => ((ha * 10000 * (jong ? ITREE.waterJongLPerM2 : ITREE.waterLPerM2) * ITREE.kwhPerL) / 1000000).toFixed(2).replace(".", ",");
            const kg0 = (ha: number, jong = false) => nf.format(Math.round((ha * 10000 * (jong ? ITREE.luchtJongGPerM2 : ITREE.luchtGPerM2)) / 1000));
            const eur0 = (ha: number, jong = false) => "€ " + nf.format(Math.round(ha * 10000 * (jong ? ITREE.eurJongPerM2 : ITREE.eurPerM2)));
            // Parkhaven: geen schatting maar de exacte per-boomsommen uit Bomenspotter
            const ton1Ph = ((PARKHAVEN.bsCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtPh = nf.format(Math.round(PARKHAVEN.bsLuchtJrKg));
            const eurPh = "€ " + nf.format(PARKHAVEN.bsEurJr);
            const kwhPh = nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL));
            // Parkhaven herplantzijde: uitkomst van de verplichte nieuwe aanplant (Opa 5.1.1), volgroeid,
            // per grootteklasse gerekend met de gemeten kengetallen per kroonklasse (Bomenspotter/i-Tree ECO NL)
            const ton1H = ((PARKHAVEN.verplichtCo2JrKg) / 1000).toFixed(1).replace(".", ",");
            const luchtH = nf.format(Math.round(PARKHAVEN.verplichtLuchtJrKg));
            const eurH = "€ " + nf.format(PARKHAVEN.verplichtEurJr);
            const rijen = [
              { label: "Aantal bomen", weg: nf.format(weg.n), bij: nf.format(bij.n), extra: isParkhaven ? "in de kapvergunning van 30 oktober 2025 · verplichte herplant (Opa 5.1.1); waarden volgroeid" : "verwijderd uit het register in 2026 · aangeplant" },
              { label: isParkhaven ? "Kroonoppervlak" : "Kroonoppervlak (nu)", weg: ha2(weg.ha) + " ha", bij: isParkhaven ? ha2(bij.ha) + " ha" : ha1(bij.ha) + " ha", extra: isParkhaven ? "gemeten per boom via Bomenspotter (0,93 ha) · herplant volgroeid, midden-kroondiameter per grootteklasse (0,66 ha)" : "weggehaald · nu aanwezig" },
              { label: isParkhaven ? "Schaduw (gemeten kroon)" : "Schaduw (kroonoppervlak)", weg: nf.format(Math.round(weg.ha * 10000)) + " m²", bij: isParkhaven ? "circa " + nf.format(Math.round(bij.ha * 10000)) + " m² (71%)" : nf.format(Math.round(bij.ha * 10000)) + " m²", extra: isParkhaven ? "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen · volgroeide herplant dekt 71%" : "kroonoppervlak als schaduwoppervlak bij middagzon · nu aanwezig" },
              { label: "CO2-vastlegging (per jaar)", weg: isParkhaven ? ton1Ph + " ton" : ton1(weg.ha) + " ton", bij: isParkhaven ? ton1H + " ton" : ton1(bij.ha, true) + " ton", extra: isParkhaven ? "jaarlijkse vastlegging die verdwijnt · erbij als de herplant volgroeid is" : "jaarlijkse vastlegging die verdwijnt · erbij" },
              { label: "Waterafvang (per jaar)", weg: isParkhaven ? nf.format(PARKHAVEN.bsWaterJrL) + " liter" : mlnl2(weg.ha) + " mln liter", bij: isParkhaven ? nf.format(PARKHAVEN.verplichtWaterJrL) + " liter" : mlnl2(bij.ha, true) + " mln liter", extra: isParkhaven ? "regenwater dat niet meer wordt onderschept · erbij als de herplant volgroeid is" : "regenwater dat niet meer wordt onderschept · erbij" },
              { label: "Verdampingskoeling (indicatief)", weg: isParkhaven ? "circa " + kwhPh + " kWh" : mlnkwh2(weg.ha) + " mln kWh", bij: isParkhaven ? "circa " + nf.format(Math.round(PARKHAVEN.verplichtWaterJrL * ITREE.kwhPerL)) + " kWh" : mlnkwh2(bij.ha, true) + " mln kWh", extra: isParkhaven ? "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij als de herplant volgroeid is" : "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter) · erbij" },
              { label: "Luchtzuivering (per jaar)", weg: isParkhaven ? luchtPh + " kg" : kg0(weg.ha) + " kg", bij: isParkhaven ? luchtH + " kg" : kg0(bij.ha, true) + " kg", extra: isParkhaven ? "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij als de herplant volgroeid is" : "luchtverontreinigende stoffen die niet meer worden afgevangen · erbij" },
              { label: "Geschatte jaarlijkse boombaten", weg: isParkhaven ? eurPh : eur0(weg.ha), bij: isParkhaven ? eurH : eur0(bij.ha, true), extra: isParkhaven ? "jaarlijkse baten (EuroTrees) die verdwijnen · erbij als de herplant volgroeid is" : "jaarlijkse baten (EuroTrees) die verdwijnen · erbij" },
            ];
            const compensatie = Math.round((100 * bij.ha) / weg.ha);
            return (
              <div>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <span>Wat de balans opmaakt</span>
                    <span className="w-32 text-right text-red-700">{weg.kop}</span>
                    <span className="w-32 text-right text-emerald-700">{bij.kop}</span>
                  </div>
                  {rijen.map((r) => (
                    <div key={r.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{r.label}</p>
                        <p className="text-xs text-slate-500">{r.extra}</p>
                      </div>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-red-700">{r.weg}</span>
                      <span className="w-32 text-right text-sm font-bold tabular-nums text-emerald-700">{r.bij}</span>
                    </div>
                  ))}
                </div>
                {isParkhaven && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-300 bg-white p-4">
                    <p className="max-w-xl text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold">Toekomstbeeld: de totale balans van kap en herplant.</span>{" "}
                      De 236 verplichte herplantbomen (Opa 5.1.1) bedekken volgroeid naar verwachting 0,66 hectare: {compensatie}% van de {ha2(weg.ha)} hectare die weggaat. Hoe het kroonoppervlak zich jaar voor jaar herstelt, tot 2075, staat op de aparte tab <span className="font-semibold">Parkhaven</span>.
                    </p>
                    <button
                      className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
                      onClick={onOpenParkhaven}
                    >
                      <IconClock className="h-3.5 w-3.5" /> Open het Parkhaven-scenario
                    </button>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                  {isParkhaven ? (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Impact van de Parkhavenkap bij uitvoering van de vergunning:</span>{" "}-{nf.format(PARKHAVEN.bsN)} bomen en {ha2(weg.ha)} hectare gemeten kroon (plus {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen): {ton1Ph} ton CO2, {nf.format(PARKHAVEN.bsWaterJrL)} liter water, {luchtPh} kg luchtzuivering, {eurPh} aan jaarlijkse baten en circa {kwhPh} kWh aan verdampingskoeling (indicatief) (gemeten per boom via Bomenspotter, i-Tree ECO NL + EuroTrees). Dat is {((100 * weg.ha) / KAP_2026_REG.ha).toFixed(1).replace(".", ",")}% van wat er in heel Rotterdam in 2026 (tot 15 november) uit het register verdween. Stand nu: de {PARKHAVEN.registerN} Parkhavenbomen staan er nog (21 bomen hoger dan 24 m); in 2026 zijn er al {PARKHAVEN.verwijderd2026N} verwijderd.
                    </p>
                  ) : (
                    <p className="text-sm leading-relaxed text-amber-900">
                      <span className="font-semibold">Netto beeld 2026 (tot 15 november):</span> {" -"}{nf.format(KAP_2026_REG.n - AANPLANT_REG[AANPLANT_REG.length - 1].n)} bomen en {" -"}{ha1(KAP_2026_REG.ha - AANPLANT_REG[AANPLANT_REG.length - 1].ha)} hectare kroon. {batenPeriode === "aanplant2026" ? "De aanplant van dit jaar bedekt nu" : "De volledige aanplant van vijf jaar samen bedekt nu"} {compensatie}% van het kroonoppervlak dat in 2026 uit het register is weggehaald.
                    </p>
                  )}
                  <button
                    className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
                    onClick={() => setBatenUitlegOpen(!batenUitlegOpen)}
                    aria-expanded={batenUitlegOpen}
                  >
                    <IconEye className="h-3.5 w-3.5" /> {batenUitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
                  </button>
                </div>
                {batenUitlegOpen && (
                  <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                    <p><span className="font-semibold">Harde kant van de balans:</span> alle aantallen en kroonoppervlaktes komen uit het officiële bomenregister van de gemeente Rotterdam ({nf.format(BOMEN_REGISTER.aanwezigN)} aanwezige bomen, samen {ha1(BOMEN_REGISTER.aanwezigHa)} hectare kroon; geraadpleegd 15 november 2026, dagelijks bijgewerkt). Per boom is het kroonoppervlak berekend als 3,14 x (kroonbreedte / 2)². {"Weg"} in de standaardweergave zijn alle bomen die in 2026 uit het register zijn verwijderd: kap, maar ook dode en gevaarlijke bomen. Het register noteert de verwijderdatum pas sinds 2026, daarom begint de balans bij dit jaar.</p>
                    {isParkhaven && (
                      <p><span className="font-semibold">Over de Parkhaven-cijfers:</span> de{" "}<a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning voor Parkhaven 19</a>{" "}(verleend 30 oktober 2025) staat het verwijderen van {PARKHAVEN.kapN} bomen en {nf.format(PARKHAVEN.bosplantsoenM2)} m² bosplantsoen toe. De cijfers hierboven aan de Parkhaven-zijde zijn geen schatting maar exacte per-boomsommen uit Bomenspotter (de Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees, geraadpleegd 15 november 2026): 159 van de {PARKHAVEN.registerN} registerbomen zijn 1-op-1 gekoppeld aan echte per-boomwaarden ({PARKHAVEN.registerN} aanwezige bomen, samen {ha1(PARKHAVEN.registerHa)} hectare, meest geplant tussen 1955 en 1990, {PARKHAVEN.hoogBomen} bomen hoger dan 24 m). De kap is op 15 november 2026 nog grotendeels niet uitgevoerd; dit jaar zijn er al {PARKHAVEN.verwijderd2026N} Parkhavenbomen uit het register verdwenen. Als herplant staat er nu één zuileik (2022) in het register; de wettelijke herplantplicht schrijft minimaal 236 bomen voor (Opa 5.1.1). De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken. Stichting Rotterdam Natuurlijk! stelt dat de geborgde herplant niet gelijkwaardig is aan wat er verdwijnt: volgroeid bedekken de verplichte 236 bomen naar verwachting circa 0,73 hectare, tegenover 1,0 hectare nu. Het volledige scenario, inclusief het toekomstbeeld en de correctie van eerdere schattingen, staat op de aparte tab Parkhaven.</p>
                    )}
                    <p><span className="font-semibold">Baten-kant (geverifieerd met Bomenspotter):</span> de CO2-vastlegging, waterafvang, luchtzuivering en eurobaten zijn omgerekend per m² kroonoppervlak met kengetallen die zijn afgeleid uit echte per-boomwaarden in Bomenspotter (Bomenmonitor van Cobra Groeninzicht, berekend met i-Tree ECO NL en EuroTrees; gebiedsmonster van 853 bomen rond de Parkhaven, geraadpleegd 15 november 2026). Volwassen bomen (kroon 40-60 m²): 1,32 kg CO2, 21,2 liter water, 8,7 gram luchtverontreiniging en € 15,97 aan jaarlijkse baten per m²; jonge aanplant (tot 20 m²): 1,46 kg CO2, 8,9 liter, 3,7 gram en € 8,19. De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. Eerdere kengetallen (0,12 kg CO2 en € 0,86 per m²) bleken bij deze controle circa 10x, resp. 20x te laag en zijn gecorrigeerd; de Parkhaven-zijde toont sindsdien exacte per-boomsommen. De verdampingskoeling is een indicatieve afleiding van de waterafvang: die neerslag verdampt grotendeels via het bladerdak (i-Tree-interceptiemodel) en elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte. Het kroonoppervlak in deze balans is bovendien het schaduwoppervlak bij middagzon: op de Parkhaven-zijde is dat gemeten (9.301 m² weg, circa 6.626 m² erbij volgroeid).</p>
                    <p><span className="font-semibold">Jonge bomen tellen nog nauwelijks mee:</span> de aanplant staat op de balans met de kroon die de bomen nú hebben. Een boom van vijf jaar oud bedekt gemiddeld nog maar een paar m²; de baten van aanplant groeien pas in de decennia daarna naar het niveau van een volwassen boom (gemiddeld {BOMEN_REGISTER.gemKroonM2.toString().replace(".", ",")} m² in het register).</p>
                    <p className="text-xs text-slate-500">
                      Bronnen:{" "}
                      <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
                      {" "}·{" "}
                      <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
                      {" "}·{" "}
                      <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
                      {" "}·{" "}
                      <a href="https://www.itreetools.org/documents/511/The_Benefits_of_Trees_Results_of_i-Tree_Eco_in_the_Netherlands.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">De baten van bomen: i-Tree Eco in Nederland</a>
                      . Kengetallen geraadpleegd 15 november 2026.
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* NHV-DOELEN */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconGavel className="h-4 w-4 text-emerald-700" /> NHV-doelstellingen voor de stad (artikel 8, Verordening (EU) 2024/1991)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Nulmeting</div>
              <p className="text-sm font-semibold text-slate-800">18 augustus 2024</p>
              <p className="text-xs text-slate-600">Inwerkingtreding van de Natuurherstelverordening: de boomkroonbedekking in stedelijk gebied is vanaf deze datum het uitgangspunt.</p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><IconChart className="h-3.5 w-3.5" /> Nu (april 2025)</div>
              <p className="text-sm font-semibold text-slate-800">{nf.format(KROON_OPP_HA)} ha boomkroon</p>
              <p className="text-xs text-slate-600">{KROON_PCT_GEMEENTE}% van het gemeentegebied · {KROON_PCT_STED}% in het hele stedelijke gebied (excl. haven- en industriegebied).</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconCheck className="h-3.5 w-3.5" /> Tot 2030</div>
              <p className="text-sm font-semibold text-emerald-900">Geen nettoverlies van boomkroonbedekking</p>
              <p className="text-xs text-emerald-800">De boomkroonbedekking en stedelijke groene ruimte mogen niet dalen onder het niveau van de nulmeting.</p>
            </li>
            <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> Vanaf 1 januari 2031</div>
              <p className="text-sm font-semibold text-emerald-900">Toenemende trend</p>
              <p className="text-xs text-emerald-800">Elke zes jaar aantoonbaar meer boomkroonbedekking, tot het bevredigende niveau is bereikt.</p>
            </li>
          </ol>
          <p className="mt-3 text-xs text-slate-500">
            Deze doelen gelden binnen de officiële stedelijke ecosysteemgebieden van de NHV ·{" "}
            <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Natuurherstelverordening — Cobra Groeninzicht</a>
            {" "}·{" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Meting boomkroonbedekking — Klimaateffectatlas</a>
          </p>
        </CardContent>
      </Card>

      {/* Wijkkaart boomkroonoppervlakte */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><IconMapPin className="h-5 w-5 text-emerald-700" /> Netto boomkroonoppervlakte per wijk</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <svg viewBox={WIJK_VIEWBOX} className="h-auto w-full" role="img" aria-label="Boomkroonbedekking per Rotterdamse wijk">
              {WIJK_PADEN.map((p) => {
                const info = WIJK_INFO[p.key];
                const actief = selWijk === p.key;
                return (
                  <path
                    key={p.key}
                    d={p.d}
                    fill={kroonKleur(info.pct)}
                    fillRule="evenodd"
                    stroke={actief ? "#0f172a" : hoverWijk === p.key ? "#0f766e" : "#ffffff"}
                    strokeWidth={actief ? 1.4 : 0.7}
                    tabIndex={0}
                    role="button"
                    aria-label={`${info.naam}: ${String(info.pct).replace(".", ",")} procent boomkroonbedekking, ${info.ha} hectare${info.mutatie ? `, mutatie 2025: ${info.mutatie}` : ""}`}
                    className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                    onPointerEnter={(e) => { setHoverWijk(p.key); setWijkTip({ x: e.clientX, y: e.clientY }); }}
                    onPointerMove={(e) => setWijkTip({ x: e.clientX, y: e.clientY })}
                    onPointerLeave={() => setHoverWijk(null)}
                    onClick={() => setSelWijk(selWijk === p.key ? null : p.key)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(selWijk === p.key ? null : p.key); } }}
                  />
                );
              })}
              {WIJK_LABELS.map((l) => {
                const info = WIJK_INFO[l.key];
                const licht = info.pct >= 30;
                return (
                  <g key={l.key} className="pointer-events-none select-none">
                    {(l.groot || l.fs >= 7) && (
                      <text x={l.x} y={l.y - 4} fontSize="4.4" fill={licht ? "#e2e8f0" : "#0f172a"} textAnchor="middle" opacity="0.85">{l.naam}</text>
                    )}
                    <text x={l.x} y={(l.groot || l.fs >= 7) ? l.y + 4 : l.y + 2} fontSize={l.fs} fontWeight="bold" fill={licht ? "#ffffff" : "#0f172a"} textAnchor="middle">{l.pct}%</text>
                  </g>
                );
              })}
            </svg>
            {hoverWijk && wijkTip && (
              <KaartTip x={wijkTip.x} y={wijkTip.y}>
                <WijkTipInhoud wijkKey={hoverWijk} />
              </KaartTip>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#14532d" }} /> ≥ 30% — voldoet aan 30%-norm</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#22c55e" }} /> 20–30%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#fbbf24" }} /> 10–20%</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#f97316" }} /> &lt; 10% — vergroeningsopgave</span>
          </div>
          {selWijk && (() => {
            const info = WIJK_INFO[selWijk];
            const positief = info.mutatie?.startsWith("+");
            const negatief = info.mutatie?.startsWith("-");
            return (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: kroonKleur(info.pct) }} />
                  <span className="font-bold text-slate-900">{info.naam}</span>
                  {positief ? (
                    <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> Toegenomen (bomenbestand 2025)</Badge>
                  ) : negatief ? (
                    <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> Afgenomen (bomenbestand 2025)</Badge>
                  ) : (
                    <Badge variant="outline" className="text-slate-600">Mutatie 2025: onbekend</Badge>
                  )}
                  <span className="ml-auto text-sm font-semibold text-slate-700">{info.opp} · {info.ha} ha boomkroon · {String(info.pct).replace(".", ",")}% bedekking</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-800">{kroonStatusTekst(info.pct, selWijk)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {info.mutatie
                    ? `Bomenbestand-mutatie 2025: ${info.mutatie}. Bron: bomenbalans gemeente Rotterdam. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting.`
                    : "Voor dit gebied is uit de bomenbalans 2025 geen aparte mutatie bekend; het bomenbestand bleef hier nagenoeg gelijk. Het effect op de boomkroonoppervlakte is zichtbaar bij de volgende meting."}
                  {" "}De NHV verplicht vanaf 2031 een toenemende trend in de boomkroonbedekking.
                </p>
              </div>
            );
          })()}
          <p className="mt-3 text-xs text-slate-500">
            Boomkroonbedekking per wijk: meting april 2025 ({" "}
            <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Klimaateffectatlas — Bomen per buurt</a>
            ), wijkvormen op basis van CBS-wijken. Klik op een wijk (of Tab + Enter) voor de netto-uitkomst. NHV (EU) 2024/1991, art. 8: geen nettoverlies tot 2030, elke 6 jaar aantoonbaar toenemende trend vanaf 2031.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconChart className="h-4 w-4 text-emerald-700" /> Overzicht per wijk en stadsdeel
            <button
              type="button"
              className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkTabelOpen((o) => !o)}
              aria-expanded={wijkTabelOpen}
              aria-controls="wijk-tabel"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkTabelOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkTabelOpen ? "Inklappen" : "Uitklappen"}
            </button>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => setWijkRestOpen((o) => !o)}
              aria-expanded={wijkRestOpen}
              aria-controls="wijk-rest"
            >
              <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 1, transform: wijkRestOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              {wijkRestOpen ? "Stadsdelen verbergen" : "Stadsdelen en totaal"}
            </button>
          </CardTitle>
        </CardHeader>
        {wijkTabelOpen && (
        <CardContent className="space-y-3" id="wijk-tabel">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2 font-semibold">Wijk / stadsdeel</th>
                  <th className="px-3 py-2 text-right font-semibold">ha boomkroon</th>
                  <th className="px-3 py-2 text-right font-semibold">% bedekking</th>
                  <th className="px-3 py-2 font-semibold">Trend bomenbestand 2025</th>
                  <th className="px-3 py-2 font-semibold">T.o.v. 30%-norm</th>
                </tr>
              </thead>
              <tbody>
                {(wijkRestOpen
                  ? WIJK_TABEL
                  : WIJK_TABEL.filter((r) => r.soort === "wijk").sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
                ).map((r) => {
                  const status = kroonStatusKort(r.pct);
                  if (r.soort === "deel") {
                    return (
                      <tr key={`deel-${r.naam}`} className="border-b border-slate-200 bg-emerald-50/60">
                        <td className="px-3 py-2 font-bold text-slate-900">
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: STADSDEEL_KLEUR[r.naam] }} />
                          {r.naam}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{r.ha} ha</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2 text-xs text-slate-500">som van wijken</td>
                        <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  if (r.soort === "totaal") {
                    return (
                      <tr key="totaal" className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                        <td className="px-3 py-2.5 text-slate-900">{r.naam}</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{r.ha} ha</td>
                        <td className="px-3 py-2.5 text-right text-slate-900">{String(r.pct).replace(".", ",")}%</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-500">alle wijken samen</td>
                        <td className="px-3 py-2.5"><Badge className={status.kleur}>{status.label}</Badge></td>
                      </tr>
                    );
                  }
                  const geselecteerd = selWijk === r.key;
                  return (
                    <tr
                      key={r.key}
                      tabIndex={0}
                      role="button"
                      aria-label={`${r.naam}: ${r.ha} hectare boomkroon, ${String(r.pct).replace(".", ",")}% bedekking. Enter om deze wijk op de kaart te selecteren.`}
                      onClick={() => setSelWijk(geselecteerd ? null : (r.key ?? null))}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelWijk(geselecteerd ? null : (r.key ?? null)); } }}
                      className={`cursor-pointer border-b border-slate-100 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${geselecteerd ? "bg-emerald-50" : ""}`}
                    >
                      <td className="px-3 py-2 pl-6 text-slate-700">{r.naam}</td>
                      <td className="px-3 py-2 text-right text-slate-700">{r.ha} ha</td>
                      <td className="px-3 py-2 text-right text-slate-700">{String(r.pct).replace(".", ",")}%</td>
                      <td className="px-3 py-2">
                        {r.mutatie ? (
                          r.mutatie.startsWith("+") ? (
                            <Badge className="border-transparent bg-emerald-100 text-emerald-800"><IconArrowTrendUp className="mr-1 h-3 w-3" /> {r.mutatie} bomen</Badge>
                          ) : (
                            <Badge className="border-transparent bg-rose-100 text-rose-800"><IconArrowTrendDown className="mr-1 h-3 w-3" /> {r.mutatie.replace("-", "−")} bomen</Badge>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">geen aparte mutatie bekend</span>
                        )}
                      </td>
                      <td className="px-3 py-2"><Badge className={status.kleur}>{status.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Klik op een wijk (of Tab + Enter) om deze ook op de kaart hierboven te selecteren.
          </p>
          {wijkRestOpen && (
            <p className="text-xs text-slate-500" id="wijk-rest">
              Stadsdelen volgens de CBS/OIS-indeling van Rotterdam (Centrum, West, Noord, Oost, Zuid); het haven- en bedrijventerrein staat apart en telt zwaar mee in het totaal ({WIJK_INFO["HAV"].ha} ha op 153,3 km²). Boomkroon: meting april 2025 (Klimaateffectatlas). Trend = mutatie bomenbestand uit de bomenbalans 2025.
            </p>
          )}
        </CardContent>
        )}
      </Card>

      {/* Trendgrafiek */}
      <Card>
        <CardHeader>
          <CardTitle>Bomenbestand: geplant, gekapt en bomen in beheer (2021–2025)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={BOMEN_TREND}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="jaar" />
              <YAxis yAxisId="links" tickFormatter={(v: number) => `${v / 1000}k`} />
              <YAxis yAxisId="rechts" orientation="right" domain={[160000, 172000]} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value: number, name: string) => [nf.format(value), name === "stand" ? "Bomen in beheer" : name === "geplant" ? "Geplant" : "Gekapt"]}
              />
              <Legend formatter={(v: string) => (v === "stand" ? "Bomen in beheer (rechts)" : v === "geplant" ? "Geplant" : "Gekapt")} />
              <Bar yAxisId="links" dataKey="geplant" fill={THEME.voor} radius={[4, 4, 0, 0]} />
              <Bar yAxisId="links" dataKey="gekapt" fill={THEME.tegen} radius={[4, 4, 0, 0]} />
              <Line yAxisId="rechts" type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={3} dot={{ r: 4 }} />
            </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">Balken (links): nieuw aangeplante bomen en gerooide bomen volgens het inboetprogramma (vervanging van dode en zieke bomen); 2025: kap = bomen in verleende kapvergunningen (nog niet per se allemaal uitgevoerd, inclusief particuliere bomen). Lijn (rechts): bomen in beheer volgens de jaarlijkse bomenbalans (Stadsbeheer), per 1 januari van het opvolgende jaar. Let op: geplant - gekapt is niet gelijk aan de jaarmutatie van de lijn (+536 in 2024, +1.155 in 2025), omdat bomen ook verdwijnen door ruimtelijke projecten, uitgifte en overdracht van gebied. Aanplant en kap over 2023, en aanplant over 2025, zijn niet afzonderlijk gepubliceerd. Bronnen: jaarlijkse bomenbalans gemeente Rotterdam (Stadsbeheer) en verleende kapvergunningen, geteld in officiële gemeentebladpublicaties (verzameld door Stichting Rotterdam Natuurlijk!).</p>
        </CardContent>
      </Card>

      {/* Eén interactieve kaart: live gemeentedata plus Bomenspotter-meldingen; gemeentekaart 760px hoog */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <IconMapPin className="h-4 w-4 text-emerald-700" /> Bomen en kapvergunningen op de kaart
            <span className={liveOk ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800" : "rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500"}>
              {liveOk ? "Live opgehaald" : `Momentopname ${LIVE_SNAPSHOT.dag}`}
            </span>
            <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="ml-auto text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bomenspotter.nl ↗</a>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-100 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {typeTelling.geplant} meldingen: bomen erbij</Badge>
            <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {typeTelling.gekapt} meldingen: bomen weg</Badge>
            <Badge className="bg-amber-100 text-amber-800"><IconClock className="mr-1 h-3 w-3" /> {typeTelling.ziek} melding: zieke of dode bomen</Badge>
            <Badge className="border border-emerald-300 bg-white text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> {nf.format(liveBomen)} bomen in het gemeentelijk register</Badge>
            <Badge className="border border-red-500 bg-white text-red-800"><IconXmark className="mr-1 h-3 w-3" /> {liveKapAantal} bomen met kapvergunning: {liveKapVerleend} verleend · {liveKapAangevraagd} aangevraagd</Badge>
            <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-slate-300" role="tablist" aria-label="Weergave">
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "kaart" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("kaart")}
                role="tab"
                aria-selected={view === "kaart"}
              >
                Kaart
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "lijst" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("lijst")}
                role="tab"
                aria-selected={view === "lijst"}
              >
                Lijst
              </button>
              <button
                className={`px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${view === "gemeente" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
                onClick={() => setView("gemeente")}
                role="tab"
                aria-selected={view === "gemeente"}
              >
                Gemeentekaart
              </button>
            </div>
          </div>
          {view === "kaart" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter meldingen op type">
                {(["geplant", "gekapt", "ziek"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = MELDINGEN.filter((m) => m.type === t).length;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "geplant" ? "border-emerald-600 bg-emerald-100 text-emerald-800"
                        : aan && t === "gekapt" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                {liveOk && (["kapVerleend", "kapAangevraagd"] as const).map((t) => {
                  const aan = kaartTypes[t];
                  const aantal = t === "kapVerleend" ? liveKapVerleend : liveKapAangevraagd;
                  return (
                    <button
                      key={t}
                      onClick={() => setKaartTypes({ ...kaartTypes, [t]: !aan })}
                      aria-pressed={aan}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        aan && t === "kapVerleend" ? "border-red-500 bg-red-100 text-red-800"
                        : aan ? "border-amber-500 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-white text-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {MELDING_LABEL[t]} ({aantal})
                    </button>
                  );
                })}
                <span className="ml-auto text-xs text-slate-500">{kaartMeldingen.length} van {alleKaartMeldingen.length} op de kaart</span>
              </div>
              <MeldingenKaart meldingen={kaartMeldingen} geselecteerd={selMelding} onSelect={(id) => setSelMelding(selMelding === id ? null : id)} />
              {selMelding && (() => {
                const m = alleKaartMeldingen.find((x) => x.id === selMelding);
                if (!m) return null;
                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge className={
                        m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                        : m.type === "gekapt" ? "bg-red-100 text-red-800"
                        : m.type === "ziek" ? "bg-amber-100 text-amber-800"
                        : m.type === "kapVerleend" ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                      }>{MELDING_LABEL[m.type]}</Badge>
                      <span className="font-semibold text-slate-800">{m.locatie}</span>
                      <span className="ml-auto text-xs text-slate-500">{m.datum} · {m.status} · {m.id}</span>
                    </div>
                    {m.detail && <p className="text-sm text-slate-700">{m.detail}</p>}
                    <p className="text-xs text-slate-500">
                      Bron: {m.bron}
                      {m.link && (
                        <span>
                          {" · "}
                          <a href={m.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Document of kaart bekijken</a>
                        </span>
                      )}
                      {" "}· klik op een andere stip of nogmaals op dezelfde stip om te sluiten.
                    </p>
                  </div>
                );
              })()}
              <p className="text-xs text-slate-500">
                Donkerrode en oranje stippen zijn live kapvergunningen uit het officiële register van de gemeente, op hun exacte locatie; elke stip is precies één boom ({liveKapVerwijderen}× boom verwijderen, {liveKapSnoei}× zware snoei). De overige meldingen (verleende kapvergunningen uit officiële publicaties en bomenbalans-cijfers) staan indicatief op de wijk geschat: die 12 kapmeldingen omvatten samen ±656 bomen en de 3 meldingen "bomen erbij" samen 785 bomen. Zelf een boom melden (bomen erbij, bomen weg, ziek of dood) of boomgegevens opvragen kan op{" "}
                <a href={BOMENSPOTTER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Bomenspotter</a>{" "}
                (login nodig) en{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">de officiële kapvergunningenkaart van de gemeente</a>{" "}
                staat onder het tabblad "Gemeentekaart". De{" "}
                <a href={NHV_KAARTVIEWER} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">NHV-kaartviewer</a>{" "}
                is de officiële laag voor herstelzones.
              </p>
            </div>
          ) : view === "lijst" ? (
            <div className="space-y-3">
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {MELDINGEN.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                    <span className="w-20 text-xs font-semibold text-slate-500">{m.datum}</span>
                    <Badge className={
                      m.type === "geplant" ? "bg-emerald-100 text-emerald-800"
                      : m.type === "gekapt" ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800"
                    }>{MELDING_LABEL[m.type]}</Badge>
                    <span className="flex items-center gap-1.5 text-slate-800"><IconMapPin className="h-3.5 w-3.5 text-slate-400" /> {m.locatie}</span>
                    {m.detail && <span className="hidden text-xs text-slate-500 sm:inline">{m.detail}</span>}
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-700 underline-offset-2 hover:underline">bron</a>
                    )}
                    <span className="ml-auto text-xs text-slate-500">{m.status} · {m.id}</span>
                  </li>
                ))}
              </ul>
              {live ? (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Kapvergunningen per aanvraag (live, {live.kap.length} bomen)</p>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {kapGroepen.map((g) => (
                      <li key={g.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm hover:bg-slate-50">
                        <span className="w-20 text-xs font-semibold text-slate-500">{g.datum}</span>
                        <Badge className={g.status === "verleend" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}>{g.aantal} {g.aantal === 1 ? "boom" : "bomen"}</Badge>
                        <span className="min-w-0 flex-1 truncate text-slate-700">{g.soorten.join(" · ")}</span>
                        <span className="ml-auto text-xs text-slate-500">{g.status === "verleend" ? "vergunning verleend" : "aangevraagd"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-slate-500">De live verbinding met de gemeenteservers wordt automatisch gemaakt bij elke opening van dit dashboard. Lukt dat even niet, dan tonen de cijfers de momentopname van {LIVE_SNAPSHOT.dag}.</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <iframe
                src={LIVE_KAP_MINI}
                title="Officiële kaart van kapvergunningen van de gemeente Rotterdam"
                loading="lazy"
                className="w-full rounded-xl border border-slate-200 bg-slate-50"
                style={{ height: 760 }}
              />
              <p className="text-xs text-slate-500">
                Dit is de officiële kaart van de gemeente met alle openbare bomen met een kapvergunning, en de kaart vult nu de volledige breedte van dit dashboard (brongegevens: GISSB Rotterdam). De uitgebreide gemeenteversie met legenda en toelichting:{" "}
                <a href={LIVE_KAP_KAART} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">volledige gemeentekaart openen ↗</a>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DETAILS: NETTO BOOMKROONOPPERVLAKTE */}
      <Dialog open={kroonOpen} onOpenChange={setKroonOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-left text-xl">Netto boomkroonoppervlakte: details</DialogTitle>
            <p className="text-left text-sm text-slate-600">Meting april 2025 (Klimaateffectatlas — Bomen per buurt, alle 92 Rotterdamse buurten) · maatstaf: artikel 8 Natuurherstelverordening.</p>
          </DialogHeader>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} ha</div>
                <div className="text-xs text-slate-600">totale boomkroonoppervlakte</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_GEMEENTE}%</div>
                <div className="text-xs text-slate-600">van het gemeentegebied</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_M2_PER_INWONER} m²</div>
                <div className="text-xs text-slate-600">boomkroon per Rotterdammer</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{KROON_PCT_STED}%</div>
                <div className="text-xs text-slate-600">in het hele stedelijke gebied</div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroon naar terreintype</h4>
              <div className="space-y-2">
                {KROON_PER_TYPE.map((t) => (
                  <div key={t.label} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs text-slate-500 sm:w-56">{t.label}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${t.label}: ${t.deel}%`}>
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: `${t.deel}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{nf.format(t.ha)} ha · {t.deel}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Boomkroonbedekking per wijk (CBS-wijkindeling)</h4>
              <div className="space-y-1.5">
                {KROON_PER_WIJK.map((w) => (
                  <div key={w.wijk} className="flex items-center gap-3 text-sm">
                    <div className="w-32 shrink-0 text-xs font-medium text-slate-700 sm:w-44">{w.wijk}</div>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${w.wijk}: ${w.pct}% boomkroonbedekking`}>
                      <div className={`h-full rounded-full ${w.pct < 10 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${(w.pct / 30.9) * 100}%` }} />
                    </div>
                    <div className="w-28 shrink-0 text-right text-xs tabular-nums text-slate-600">{w.pct.toFixed(1).replace(".", ",")}% · {nf.format(w.ha)} ha</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Onder 10% boomkroonbedekking wijst de 3-30-300 Vuistregel (minimaal 30% in woonbuurten) op een vergroeningsopgave. Haven- en bedrijventerreinen: Botlek, Europoort/Maasvlakte, Waalhaven, Eemhaven, Vondelingenplaat e.a.</p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconGavel className="h-3.5 w-3.5" /> NHV-artikel 8</div>
              <p className="text-sm text-emerald-900">Tot 2030: geen nettoverlies van boomkroonbedekking en stedelijke groene ruimte. Vanaf 1 januari 2031: elke zes jaar een toenemende trend. De eis geldt binnen de officiële stedelijke ecosysteemgebieden; de Rotterdamse havengebieden vallen daar grotendeels buiten.</p>
            </div>

            <p className="text-xs text-slate-500">
              Methode: sommatie van de boomkroonoppervlaktes van alle 92 Rotterdamse buurten uit de{" "}
              <a href={KROON_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Klimaateffectatlas — Bomen per buurt (april 2025)</a>.{" "}
              Voor de officiële NHV-beoordeling gebruikt de EU de Copernicus-afbakening van stedelijke ecosysteemgebieden; die kan iets afwijken van deze gemeentebrede meting.{" "}
              <a href={NHV_BRON} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline">Natuurherstelverordening — Cobra Groeninzicht</a>.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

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
const UITKOMST_FILTERS: { key: string; label: string }[] = [
  { key: "burgersGelijk", label: "Burgers in het gelijk" },
  { key: "ontwikkelaarGelijk", label: "Ontwikkelaars in het gelijk" },
];
function UitkomstBadge({ uitkomst }: { uitkomst: Uitkomst }) {
  if (uitkomst === "wel") return <Badge className="bg-emerald-100 text-emerald-800"><IconCheck className="mr-1 h-3 w-3" /> in het gelijk</Badge>;
  if (uitkomst === "deels") return <Badge className="bg-amber-100 text-amber-800"><IconMinus className="mr-1 h-3 w-3" /> gedeeltelijk in het gelijk</Badge>;
  if (uitkomst === "niet") return <Badge className="bg-red-100 text-red-800"><IconXmark className="mr-1 h-3 w-3" /> niet in het gelijk</Badge>;
  return <Badge className="bg-slate-100 text-slate-600"><IconMinus className="mr-1 h-3 w-3" /> geen partij in de zaak</Badge>;
}

/* PARKHAVEN-TAB: apart scenario voor de kapvergunning Parkhaven 19, met
   per-boomwaarden geverifieerd via Bomenspotter (i-Tree ECO NL + EuroTrees). */
function ParkhavenTab() {
  const [uitlegOpen, setUitlegOpen] = useState(false);
  /* Groeicurve: empirisch kroonoppervlak per leeftijd uit het Rotterdamse
     bomenregister (BOOM_GROEI). Na het laatste ijkpunt (35 jaar, 57,3 m2)
     wordt de laatste groeisnelheid (1,64 m2 per jaar) onbegrensd doorgetrokken. */
  const groeiM2 = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const kapJaar = 2027;
  const wegHa = PARKHAVEN.bsKroonM2 / 10000;
  const basisHa = PARKHAVEN.registerHa - wegHa; // kroon van de 20 bomen die blijven staan
  /* Wettelijke herplantplicht (Opa 5.1.1): minimaal 236 bomen in drie
     grootteklassen met te bereiken kroondiameters. Per klas is het kroon-
     oppervlak bij de midden-kroondiameter aangehouden (rond: pi*d2/4):
     40 x 78,5 m2 + 99 x 28,3 m2 + 97 x 7,1 m2 = 6.626 m2 (0,66 ha). */
  const kroonM2 = (d: number) => (Math.PI * d * d) / 4;
  const klassen = PARKHAVEN.verplichtKlassen.map((k) => ({ ...k, capM2: kroonM2((k.dMin + k.dMax) / 2) }));
  /* Halfvolwassen aanplant (stamomtrek 30/35 cm): in de curve gelijk aan een
     boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m2
     kroon in plaats van als zaailing (1,3 m2). */
  const aanplantJaren = PARKHAVEN.verplichtAanplantJaren;
  const herplantM2 = klassen.reduce((a, k) => a + k.n * k.capM2, 0);
  const eindHa = basisHa + herplantM2 / 10000; // verwacht kroonoppervlak als alle klassen volgroeid zijn
  const compensatiePct = Math.round((herplantM2 / PARKHAVEN.bsKroonM2) * 100);
  const maxHa = basisHa + klassen.reduce((a, k) => a + k.n * kroonM2(k.dMax), 0) / 10000; // bij maximale kroondiameters
  const toekomst: { jaar: number; ha: number; oud: number }[] = [];
  const haRauw: number[] = [];
  for (let t = 2026; t <= 2075; t++) {
    const l = t - kapJaar;
    const nieuwM2 = l < 0 ? 0 : klassen.reduce((a, k) => a + k.n * Math.min(k.capM2, groeiM2(aanplantJaren + l)), 0);
    const ha = l < 0 ? PARKHAVEN.registerHa : basisHa + nieuwM2 / 10000;
    haRauw.push(ha);
    toekomst.push({ jaar: t, ha: Math.round(ha * 100) / 100, oud: Math.round(wegHa * 100) / 100 });
  }
  // per klas het jaar waarin die volgroeid is (groei haalt de klaskroon),
  // meegenomen dat de bomen halfvolwassen (30/35 cm) worden aangeplant
  const klasJaar = klassen.map((k) => {
    for (let t = kapJaar; t <= 2075; t++) if (groeiM2(aanplantJaren + t - kapJaar) >= k.capM2) return t;
    return null;
  });
  const feats: { icon: React.ReactNode; kop: string; waarde: string; noot: string; kleur: string }[] = [
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Bomen en kroon", waarde: `${PARKHAVEN.bsN} · 0,93 ha`, noot: "159 bomen met samen 9.301 m² gemeten kroonoppervlak (gemiddeld 58,5 m² per boom)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconArrowTrendDown className="h-4 w-4" />, kop: "CO2-vastlegging", waarde: "10,6 ton p/j", noot: "jaarlijkse CO2-vastlegging die wegvalt; per boom gemiddeld 66,8 kg per jaar", kleur: "border-red-200 bg-red-50" },
    { icon: <IconClock className="h-4 w-4" />, kop: "CO2 al vastgelegd", waarde: "112,8 ton", noot: "koolstof die in de bomen zit; komt bij verbranding of verwerking vrij", kleur: "border-red-200 bg-red-50" },
    { icon: <IconChart className="h-4 w-4" />, kop: "Waterafvang", waarde: "157.454 l p/j", noot: "regenwater dat de kronen en bladeren nu onderscheppen", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Verdampingskoeling (indicatief)", waarde: nf.format(Math.round(PARKHAVEN.bsWaterJrL * ITREE.kwhPerL)) + " kWh p/j", noot: "warmte die het verdampte regenwater onttrekt (0,68 kWh per liter; i-Tree-interceptiemodel)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Schaduw (gemeten kroon)", waarde: "9.301 m²", noot: "schaduw bij middagzon: het gemeten kroonoppervlak van de 159 kapbomen; volgroeide herplant circa 6.626 m² (71%). Oppervlak tot 11-25°C koeler in de schaduw (US EPA)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconLeaf className="h-4 w-4" />, kop: "Luchtzuivering", waarde: "64,9 kg p/j", noot: "afvang van luchtverontreinigende stoffen (fijnstof, ozon)", kleur: "border-emerald-300 bg-white" },
    { icon: <IconGavel className="h-4 w-4" />, kop: "Boombaten p/j", waarde: "€ 155.013", noot: "jaarlijkse maatschappelijke baten (EuroTrees); geschatte actuele boomwaarde samen: € 980.519", kleur: "border-emerald-300 bg-white" },
  ];
  return (
    <div className="space-y-4">
      {/* WAT ER VERDWIJNT */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-800">
            <IconXmark className="h-5 w-5 text-red-600" /> Parkhaven 19: wat de 159 kapbomen waard zijn
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800"><IconLeaf className="mr-1 h-3 w-3" /> geverifieerd met Bomenspotter (i-Tree ECO NL + EuroTrees)</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
            De kapvergunning voor Parkhaven 19 (verleend 30 oktober 2025) staat het verwijderen van 159 bomen en 550 m² bosplantsoen toe. Voor 159 van de 179 Parkhavenbomen in het officiële register zijn de echte per-boomwaarden opgehaald uit Bomenspotter, de landelijke bomenmonitor die rekent met i-Tree ECO NL en EuroTrees. Dit zijn de totalen van die 159 bomen.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feats.map((f) => (
              <div key={f.kop} className={`rounded-xl border p-3 ${f.kleur}`}>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{f.icon} {f.kop}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-800">{f.waarde}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.noot}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* TOEKOMSTBEELD */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: de totale balans van kap en herplant
            <span className="font-medium text-slate-500">scenario: wettelijke herplantplicht, minimaal {PARKHAVEN.verplichtN} nieuwe bomen in 2027</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld kroonoppervlak Parkhaven: nu 1,0 hectare; bij de kap in 2027 daalt dit naar 0,07 hectare. Door de halfvolwassen aanplant (236 bomen, stamomtrek 30/35 cm) staat het kroonoppervlak in 2027 al op circa 0,27 hectare en volgroeid, samen met de 20 bomen die blijven staan, naar verwachting op circa 0,73 hectare: minder dan de 0,93 hectare die de kapbomen nu bedekken.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomst} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 1.2]} width={34} tickFormatter={(v: number) => v.toString().replace(".", ",")} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [value.toFixed(2).replace(".", ",") + " ha", name === "ha" ? "Kroonoppervlak Parkhaven (scenario)" : "Kroon van de 159 kapbomen nu"]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <Area type="monotone" dataKey="ha" stroke={THEME.primair} fill={THEME.voor} fillOpacity={0.35} strokeWidth={2.5} name="Kroonoppervlak Parkhaven (scenario)" />
                <Line type="monotone" dataKey="oud" stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Kroon van de 159 kapbomen nu" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-200 bg-red-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800"><IconXmark className="h-3.5 w-3.5" /> Direct bij de kap ({kapJaar})</p>
              <p className="mt-1 text-sm leading-relaxed text-red-700">-159 bomen en 0,93 hectare kroon (van 1,0 naar 0,07 hectare). Per jaar verdwijnt meteen: 10,6 ton CO2-vastlegging, 157.454 liter waterafvang, 64,9 kg luchtzuivering, € 155.013 aan boombaten en circa 107.069 kWh aan verdampingskoeling (indicatief). Daar komt bij: 112,8 ton CO2 die al in de bomen is vastgelegd, en € 980.519 aan boomwaarde.</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900"><IconClock className="h-3.5 w-3.5" /> Volgroeide herplant: minder kroon dan nu</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-900/80">De {PARKHAVEN.verplichtN} verplichte herplantbomen bedekken volgroeid, samen met de 20 bomen die blijven staan, naar verwachting circa {eindHa.toFixed(2).replace(".", ",")} hectare. De 159 kapbomen meten nu 0,93 hectare: de nieuwe aanplant compenseert daarvan naar verwachting {compensatiePct}%, de resterende {100 - compensatiePct}% komt niet terug. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon per boom): de kleine klas staat daardoor bij aanplant al op eindmaat, de middelgrote is rond {klasJaar[1]} volgroeid en de 40 grote bomen pas rond {klasJaar[0]}. Tot die tijd levert de Parkhaven elk jaar minder CO2-vastlegging, waterafvang en koeling dan nu.</p>
            </div>
            <div className="rounded-xl border border-emerald-300 bg-white p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800"><IconArrowTrendUp className="h-3.5 w-3.5" /> {PARKHAVEN.verplichtN} nieuwe bomen in drie klassen</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">De herplantplicht schrijft voor: {klassen.map((k) => `${k.n} ${k.naam} (kroon ${k.label})`).join(", ")}, geplant met stamomtrek 30/35 cm, plus minimaal 550 m² overige houtopstand (evenveel als het bosplantsoen dat mag verdwijnen). Bij de maximale kroondiameters (12, 8 en 4 m) kan de volgroeide herplant uitkomen op circa {maxHa.toFixed(2).replace(".", ",")} hectare; welke soorten het worden, bepaalt de uitkomst.</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de herplantplicht (minimaal 236 bomen en 550 m² overige houtopstand, in het eerstvolgende plantseizoen na realisatie, met inboetplicht als de aanplant niet aanslaat) staat in de voorschriften van de omgevingsplanactiviteit (Opa, onderdeel 5.1.1). Dit scenario rekent met herplant op de Parkhaven zelf en met de midden-kroondiameter per grootteklasse; welke soorten het uiteindelijk worden en waar precies, is nog niet openbaar. De bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm): in de groeicurve is dat gelijkgesteld aan een boom van circa 12 jaar oud, dus de nieuwe bomen starten met circa 9 m² kroon in plaats van als zaailing. In het bomenregister staat nu één zuileik (2022). De groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister: 5 jaar: 3,4 m²; 10 jaar: 6,3 m²; 20 jaar: 22 m²; 30 jaar: 49 m²; 35 jaar: 57 m²; daarna doorgetrokken met 1,64 m² per jaar.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de cijfers tot stand kwamen:</span> de 159 kapbomen uit de vergunning hebben geen openbare bomenlijst, maar 159 van de 179 Parkhavenbomen in het officiële bomenregister zijn 1-op-1 (binnen 3 meter) gekoppeld aan bomen in Bomenspotter, de landelijke bomenmonitor van Cobra Groeninzicht. Voor elke boom staat daar het gemeten kroonoppervlak, kroonvolume, CO2-vastlegging, waterafvang, luchtzuivering en de EuroTrees-waardes. Het schaduwoppervlak bij middagzon is gelijk aan dat gemeten kroonoppervlak (samen 9.301 m²); de temperatuurbanden komen uit onderzoek (US EPA: oppervlakken tot 11-25°C koeler in de schaduw en 1-5°C lagere zomerse piektemperatuur; TU Delft i-Tree 2.0-NL: tot 2,6°C luchtverkoeling). De totalen hierboven zijn de som van die 159 per-boomwaarden (geraadpleegd 15 november 2026). De jaarlijkse eurobaten volgen de EuroTrees-formule: kroonvolume x € 2,52. De verdampingskoeling is indicatief afgeleid van de waterafvang: elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte (i-Tree-interceptiemodel).</p>
          <p><span className="font-semibold">Hoe de herplantberekening tot stand kwam:</span> de voorschriften (Opa 5.1.1) schrijven minimaal 236 bomen voor met te bereiken kroondiameters van 8-12 m (40 bomen), 4-8 m (99 bomen) en tot 4 m (97 bomen), plus 550 m² overige houtopstand. Per grootteklasse is het kroonoppervlak van één volgroeide boom berekend als cirkel bij de midden-diameter (pi x d² / 4): 78,5 m², 28,3 m² en 7,1 m²; samen 6.626 m² (0,66 hectare). De jaarlijkse baten op de herplantzijde volgen uit dezelfde per-boomwaarden als de kapkant: per kroonklasse uit het 853-bomen gebiedsmonster bij Bomenspotter (kroon 60-90 m²: 1,25 kg CO2, 24,1 liter water, 9,97 g luchtzuivering en € 21,71 per m² kroon per jaar; kroon 20-40 m²: 1,49 kg, 20,9 liter, 8,60 g en € 16,08; kroon 0-20 m²: 1,46 kg, 8,9 liter, 3,74 g en € 8,19). De som is 9,1 ton CO2, 140.317 liter water, 58 kg luchtzuivering en € 118.830 per jaar; indicatief komt daar circa 95.416 kWh verdampingskoeling bij (0,68 kWh per liter waterafvang).</p>
          <p><span className="font-semibold">Hoe het toekomstbeeld is berekend:</span> de groei van de nieuwe bomen volgt de empirische curve uit het Rotterdamse bomenregister (gemiddeld kroonoppervlak per aanlegjaar-cohort: 1,3 m² bij aanplant tot 57,3 m² op 35-jarige leeftijd, daarna 1,64 m² per jaar). Omdat de verplichte bomen halfvolwassen worden aangeplant (stamomtrek 30/35 cm, kroon circa 3,5 m breed, circa 9 m²) beginnen ze niet als zaailing maar ter hoogte van een boom van circa 12 jaar in die curve: een voorsprong van 12 groeijaren. Elke klas groeit langs de curve tot de klaskroon is bereikt en houdt die daarna aan. De kleine klas (tot 4 m) staat daardoor al bij aanplant op eindmaat, de middelgrote rond 2038 en de 40 grote bomen rond 2063. Volgroeid bedekken de 236 bomen samen 0,66 hectare; met de 20 bomen die blijven staan komt de Parkhaven uit op 0,73 hectare, 71% van de 0,93 hectare die de kapbomen nu meten. Bij de maximale kroondiameters uit de voorschriften (12, 8 en 4 m) zou dat 1,14 hectare kunnen zijn; welke soorten het worden, bepaalt de uitkomst.</p>
          <p><span className="font-semibold">Kwalificatie:</span> de koppeling van 159 bomen is gebaseerd op locatie (binnen 3 meter), niet op een officiële kaplijst; de vergunning bevat geen openbare bomenlijst. Omdat het aantal precies overeenkomt met de vergunning en de Parkhaven slechts 179 registerbomen telt, zijn dit de best beschikbare cijfers. De verplichte herplant (klassen hierboven) moet plaatsvinden in het eerstvolgende plantseizoen na realisatie en bij niet aanslaan geldt een inboetplicht. De Raad van State legde de raad in de tussenuitspraak op om de hoogwaardige groene inrichting van kade, oever en Euromast-omgeving in het plan te borgen; zie de drie Parkhaven-uitspraken op de tab Juridische uitspraken.</p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven 19 (gemeenteblad)</a>
            {" "}·{" "}
            <a href="https://bomenspotter.nl" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter (Bomenmonitor, i-Tree ECO NL + EuroTrees)</a>
            {" "}·{" "}
            <a href="https://www.norminstituutbomen.nl/eurotrees/" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">EuroTrees (Norminstituut Bomen)</a>
            {" "}·{" "}
            <a href="https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenregister gemeente Rotterdam (ArcGIS)</a>
            {" "}·{" "}
            <span className="font-medium">voorschriften omgevingsplanactiviteit Parkhaven (Opa 5.1.1: herplantplicht, document verstrekt door de opdrachtgever)</span>
            . Geraadpleegd 15 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}


/* Monumentale bomen Parkkade (memo Stichting Rotterdam Natuurlijk!, 9-11-2026):
   op 2-11-2026 zijn aan de Parkkade (zijde Euromast) minstens 18 bomen gekapt.
   Boom A en Boom B hadden stamdiameters rond of boven de gemeentelijke grens
   voor monumentale bomen van 115 cm. De baten hieronder zijn door de stichting
   herberekend met Bomenspotter (i-Tree ECO NL + EuroTrees) op basis van de
   nagemeten actuele stamdiameters: 141 cm (op 115 cm boven maaiveld) en
   circa 125 cm (op circa 130 cm boven maaiveld) voor Boom A, circa 115 cm
   voor Boom B. */
const MONUMENTAAL = {
  kapDatum: "2 november 2026",
  memoDatum: "9 november 2026",
  locatie: "Parkkade, aan de zijde van de Euromast",
  gekaptN: 18,
  criteriumCm: 115,
  bomen: [
    {
      id: "A",
      naam: "Boom A",
      metingen: "stamdiameter 141 cm (gemeten op 115 cm boven maaiveld) en circa 125 cm (circa 130 cm boven maaiveld)",
      monumentaal: "wel" as "wel" | "grensgeval",
      vastgelegdeCo2Kg: 9708,
      waterJrL: 9200,
      co2JrKg: 385,
      luchtJrG: 3795,
      eurJr: 10407.6,
      link: "https://bomenspotter.nl/?boom=84f3ca1f-1eb3-4149-92e1-b232807e4230",
    },
    {
      id: "B",
      naam: "Boom B",
      metingen: "stamdiameter circa 115 cm (geschat op circa 130 cm boven maaiveld)",
      monumentaal: "grensgeval" as "wel" | "grensgeval",
      vastgelegdeCo2Kg: 3909,
      waterJrL: 3700,
      co2JrKg: 244,
      luchtJrG: 1540,
      eurJr: 4208.4,
      link: "https://bomenspotter.nl/?boom=ea3c9e30-8a59-4311-a664-c63822684b36",
    },
  ],
};

function BoomPictogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2 19 11h-3.2l4.7 7H14v4h-4v-4H3.5l4.7-7H5z" />
    </svg>
  );
}

function CompensatieTab() {
  const [boomId, setBoomId] = useState("A");
  const [uitlegOpen, setUitlegOpen] = useState(false);
  const boom = MONUMENTAAL.bomen.find((b) => b.id === boomId) ?? MONUMENTAAL.bomen[0];
  /* Rekeneenheid: de gemiddelde volgroeide herplantboom uit de verplichte
     herplant bij de kapvergunning Parkhaven (Opa 5.1.1): 236 bomen in drie
     grootteklassen, baten berekend met de gemeten kengetallen per kroonklasse
     (Bomenspotter, i-Tree ECO NL + EuroTrees). */
  const hb = {
    co2: PARKHAVEN.verplichtCo2JrKg / PARKHAVEN.verplichtN,
    water: PARKHAVEN.verplichtWaterJrL / PARKHAVEN.verplichtN,
    lucht: (PARKHAVEN.verplichtLuchtJrKg * 1000) / PARKHAVEN.verplichtN,
    eur: PARKHAVEN.verplichtEurJr / PARKHAVEN.verplichtN,
  };
  const nCo2 = Math.ceil(boom.co2JrKg / hb.co2);
  const nWater = Math.ceil(boom.waterJrL / hb.water);
  const nLucht = Math.ceil(boom.luchtJrG / hb.lucht);
  const nEur = Math.ceil(boom.eurJr / hb.eur);
  /* Verdampingskoeling (indicatief): de waterafvang uit het i-Tree-
     interceptiemodel is grotendeels verdampte neerslag; elke verdampte
     liter onttrekt circa 0,68 kWh (2,45 MJ) aan warmte aan de omgeving. */
  const KOEL_KWH_PER_L = 0.68;
  const koeling = boom.waterJrL * KOEL_KWH_PER_L;
  /* Schaduw (indicatief): kroonoppervlak bij middagzon, afgeleid uit de
     waterafvang (24,1 liter per m2 voor volwassen kronen, Bomenspotter-
     kengetal; de luchtzuivering van 9,97 g per m2 komt op hetzelfde
     oppervlak uit, dus de afleiding is zelfconsistent). */
  const schaduwM2 = boom.waterJrL / 24.1;
  const eur2 = (v: number) => {
    const d = v.toFixed(2).split(".");
    return "€ " + nf.format(Number(d[0])) + "," + d[1];
  };
  const indicatoren = [
    { titel: "CO2-vastlegging", somTekst: `${nf.format(boom.co2JrKg)} kg CO2 per jaar`, perBoomTekst: "38,6 kg per nieuwe boom", n: nCo2 },
    { titel: "Waterafvang", somTekst: `${nf.format(boom.waterJrL)} liter per jaar`, perBoomTekst: "595 liter per nieuwe boom", n: nWater },
    { titel: "Afvang luchtverontreiniging", somTekst: `${nf.format(boom.luchtJrG)} gram per jaar`, perBoomTekst: "246 gram per nieuwe boom", n: nLucht },
    { titel: "Jaarlijkse boombaten", somTekst: `${eur2(boom.eurJr)} per jaar`, perBoomTekst: "€ 503,52 per nieuwe boom", n: nEur },
    { titel: "Verdampingskoeling (indicatief)", somTekst: `circa ${nf.format(Math.round(koeling))} kWh per jaar`, perBoomTekst: "circa 405 kWh per nieuwe boom", n: nWater },
  ];
  /* Toekomstbeeld-grafiek: dezelfde groeicurve als het tabblad Parkhaven
     (gemiddeld kroonoppervlak per leeftijdscohort uit het Rotterdamse
     bomenregister), aangeplant in 2027 met een voorsprong van 12 groeijaren.
     De compenserende bomen zijn naar rato verdeeld over de drie
     grootteklassen van de verplichte herplant (40 groot, 99 middelgroot,
     97 klein). Per kroonklasse gelden de gemeten kengetallen uit het
     853-bomen gebiedsmonster van Bomenspotter (i-Tree ECO NL + EuroTrees);
     bij doorgroei geldt de klasse waarin de kroon op dat moment valt
     (incl. de volwassen klasse 40-60 m²). */
  const groeiM2C = (l: number) => {
    if (l <= BOOM_GROEI[0].leeftijd) return BOOM_GROEI[0].m2;
    for (let gi = 1; gi < BOOM_GROEI.length; gi++) {
      if (l <= BOOM_GROEI[gi].leeftijd) {
        const a = BOOM_GROEI[gi - 1], b = BOOM_GROEI[gi];
        return a.m2 + ((b.m2 - a.m2) * (l - a.leeftijd)) / (b.leeftijd - a.leeftijd);
      }
    }
    const laatste = BOOM_GROEI[BOOM_GROEI.length - 1];
    const vorige = BOOM_GROEI[BOOM_GROEI.length - 2];
    const slope = (laatste.m2 - vorige.m2) / (laatste.leeftijd - vorige.leeftijd);
    return laatste.m2 + slope * (l - laatste.leeftijd);
  };
  const COMP_KENGETALLEN = [
    { maxM2: 20, co2: 1.46, water: 8.9, lucht: 3.74, eur: 8.19 },
    { maxM2: 40, co2: 1.49, water: 20.9, lucht: 8.6, eur: 16.08 },
    { maxM2: 60, co2: 1.32, water: 21.2, lucht: 8.7, eur: 15.97 },
    { maxM2: Infinity, co2: 1.25, water: 24.1, lucht: 9.97, eur: 21.71 },
  ];
  const aanplantJaar = 2027;
  const mixBaten = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur") => {
    if (t < aanplantJaar) return 0;
    const l = t - aanplantJaar;
    return PARKHAVEN.verplichtKlassen.reduce((som, k) => {
      const cap = (Math.PI * ((k.dMin + k.dMax) / 2) ** 2) / 4;
      const kroon = Math.min(cap, groeiM2C(12 + l));
      const kg = COMP_KENGETALLEN.find((x) => kroon <= x.maxM2) ?? COMP_KENGETALLEN[COMP_KENGETALLEN.length - 1];
      return som + ((nB * k.n) / PARKHAVEN.verplichtN) * kroon * kg[key];
    }, 0);
  };
  const pctVoor = (nB: number, t: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => (100 * mixBaten(nB, t, key)) / doel;
  const toekomstPct: { jaar: number; co2: number; water: number; lucht: number; eur: number }[] = [];
  for (let t = 2026; t <= 2075; t++) {
    toekomstPct.push({
      jaar: t,
      co2: Math.round(pctVoor(nCo2, t, "co2", boom.co2JrKg) * 10) / 10,
      water: Math.round(pctVoor(nWater, t, "water", boom.waterJrL) * 10) / 10,
      lucht: Math.round(pctVoor(nLucht, t, "lucht", boom.luchtJrG) * 10) / 10,
      eur: Math.round(pctVoor(nEur, t, "eur", boom.eurJr) * 10) / 10,
    });
  }
  const compleetJaar = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    for (let t = 2026; t <= 2075; t++) if (pctVoor(nB, t, key, doel) >= 100) return t;
    return null;
  };
  const compleet = {
    co2: compleetJaar(nCo2, "co2", boom.co2JrKg),
    water: compleetJaar(nWater, "water", boom.waterJrL),
    lucht: compleetJaar(nLucht, "lucht", boom.luchtJrG),
    eur: compleetJaar(nEur, "eur", boom.eurJr),
  };
  const compleetJaren = [compleet.co2, compleet.water, compleet.lucht, compleet.eur].filter((x): x is number => x !== null);
  /* Gevoeligheid van de compleet-jaren: mixBaten is lineair in de
     kengetallen, dus kengetallen x1,02 komt overeen met een 2% lager
     doel (eerder compleet) en x0,98 met een 2% hoger doel (later). */
  const band = (nB: number, key: "co2" | "water" | "lucht" | "eur", doel: number) => {
    const van = compleetJaar(nB, key, doel / 1.02);
    const tot = compleetJaar(nB, key, doel / 0.98);
    return `${van ?? "na 2075"} tot ${tot ?? "na 2075"}`;
  };
  /* Terugbouw van de vastgelegde CO2-voorraad, parallel aan de groei
     van de bomen die de jaarlijkse CO2-vastlegging compenseren. */
  const voorraadJaar = (() => {
    let cum = 0;
    for (let t = aanplantJaar; t <= 2075; t++) {
      cum += mixBaten(nCo2, t, "co2");
      if (cum >= boom.vastgelegdeCo2Kg) return t;
    }
    return null;
  })();
  const voorraadTekst = voorraadJaar
    ? `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op: volgens het groeiscenario is die voorraad rond ${voorraadJaar} volledig teruggebouwd, in dezelfde periode waarin ook de jaarlijkse baten terugkomen.`
    : `De vastgelegde CO2-voorraad van ${nf.format(boom.vastgelegdeCo2Kg)} kg bouwt zich parallel aan de groei van de ${nCo2} compenserende bomen weer op; binnen dit scenario is die voorraad nog niet volledig teruggebouwd.`;
  const compleetCards = [
    { kop: "CO2-vastlegging", n: nCo2, jaar: compleet.co2, gevoeligheid: band(nCo2, "co2", boom.co2JrKg), kleur: "border-emerald-300 bg-white", txt: "text-emerald-800" },
    { kop: "Waterafvang", n: nWater, jaar: compleet.water, gevoeligheid: band(nWater, "water", boom.waterJrL), kleur: "border-sky-200 bg-sky-50", txt: "text-sky-800" },
    { kop: "Luchtzuivering", n: nLucht, jaar: compleet.lucht, gevoeligheid: band(nLucht, "lucht", boom.luchtJrG), kleur: "border-amber-200 bg-amber-50", txt: "text-amber-800" },
    { kop: "Jaarlijkse boombaten", n: nEur, jaar: compleet.eur, gevoeligheid: band(nEur, "eur", boom.eurJr), kleur: "border-slate-300 bg-slate-50", txt: "text-slate-800" },
  ];
  const stappen = [
    { jaar: "2 nov 2026", titel: "Kap", tekst: `${boom.naam} is gekapt en verliest meteen al zijn jaarlijkse baten: ${nf.format(boom.co2JrKg)} kg CO2-vastlegging, ${nf.format(boom.waterJrL)} liter waterafvang, ${nf.format(boom.luchtJrG)} gram luchtzuivering en ${eur2(boom.eurJr)} aan boombaten.` },
    { jaar: "Aanplant", titel: "Halfvolwassen start", tekst: "Nieuwe bomen (stamomtrek 30/35 cm) starten met circa 9 m² kroon: een voorsprong van 12 groeijaren, maar nog lang niet op eindmaat." },
    { jaar: "rond 2038", titel: "Middelgrote klas volgroeid", tekst: "Herplantbomen met een kroondiameter van 4 tot 8 m staan op eindmaat en leveren hun volgroeide baten." },
    { jaar: `rond ${voorraadJaar ?? 2075}`, titel: "CO2-voorraad teruggebouwd", tekst: voorraadTekst },
    { jaar: "rond 2063", titel: "Grote klas volgroeid", tekst: "Pas als ook de bomen van 8 tot 12 m kroon volgroeid zijn, tellen de compenserende bomen volledig mee." },
  ];
  return (
    <div className="space-y-4">
      {/* INTRO */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500"><IconClock className="h-3.5 w-3.5" /> Memo Stichting Rotterdam Natuurlijk! · {MONUMENTAAL.memoDatum}</div>
            <h2 className="mt-1 text-xl font-extrabold text-emerald-900">1 monumentale boom = {nEur} nieuwe bomen</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">Op {MONUMENTAAL.kapDatum} zijn aan de {MONUMENTAAL.locatie} minstens {MONUMENTAAL.gekaptN} bomen gekapt. Twee daarvan, Boom A en Boom B, hadden stamdiameters rond of boven de gemeentelijke grens voor monumentale bomen van {MONUMENTAAL.criteriumCm} cm. Dit tabblad laat met Boom A als voorbeeldboom zien hoeveel nieuwe, volgroeide bomen er nodig zijn om één van deze bomen te compenseren, per indicator en inclusief de tijd die dat kost.</p>
          </div>
          <div className="flex shrink-0 gap-2" role="group" aria-label="Kies een boom">
            {MONUMENTAAL.bomen.map((b) => (
              <button
                key={b.id}
                onClick={() => setBoomId(b.id)}
                aria-pressed={boomId === b.id}
                className={"rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 " + (boomId === b.id ? "bg-emerald-700 text-white shadow-md" : "border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100")}
              >
                {b.naam}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* BOOMPROFIEL */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{boom.naam}</h3>
            <p className="mt-0.5 text-sm text-slate-600">{boom.metingen}.</p>
          </div>
          <span className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold " + (boom.monumentaal === "wel" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
            {boom.monumentaal === "wel" ? <IconCheck className="h-3.5 w-3.5" /> : <IconMinus className="h-3.5 w-3.5" />}
            {boom.monumentaal === "wel" ? "Voldoet aan criterium > 115 cm" : "Grensgeval: circa 115 cm"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Vastgelegde CO2 (voorraad)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.vastgelegdeCo2Kg)} kg</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">CO2-vastlegging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.co2JrKg)} kg/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Waterafvang</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.waterJrL)} l/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Verdampingskoeling (indicatief)</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(koeling))} kWh/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Afvang luchtverontreiniging</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{nf.format(boom.luchtJrG)} g/jr</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Jaarlijkse boombaten</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{eur2(boom.eurJr)}/jr</div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Baten herberekend met{" "}
          <a href={boom.link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Bomenspotter ({boom.naam})</a>
          {" "}op basis van de nagemeten actuele stamdiameters (i-Tree ECO NL + EuroTrees; overgenomen uit het memo van {MONUMENTAAL.memoDatum}).
        </p>
      </Card>

      {/* SCHADUW & TEMPERATUUR (INDICATIEF) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw en temperatuur (indicatief)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">circa {nf.format(Math.round(schaduwM2))} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">schaduw bij middagzon: het kroonoppervlak van {boom.naam}, afgeleid uit de waterafvang (24,1 liter per m² voor volwassen kronen; de luchtzuivering komt op hetzelfde oppervlak uit)</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">zomerse piektemperatuur 1-5°C lager (US EPA)</span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">tot 2,6°C luchtverkoeling (TU Delft, i-Tree 2.0-NL)</span>
          </div>
        </div>
      </Card>

      {/* SCHADUW (GEMETEN KROON) */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Schaduw (gemeten kroon)</h3>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <div className="text-3xl font-extrabold tabular-nums text-slate-800">{nf.format(PARKHAVEN.bsKroonM2)} m²</div>
            <p className="mt-1 max-w-md text-xs text-slate-500">gemeten kroonoppervlak van alle {PARKHAVEN.bsN} kapbomen bij de Parkhaven/Parkkade (gemiddeld 58,5 m² per boom; Bomenspotter, i-Tree ECO NL): hun schaduw bij middagzon</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">volgroeide herplant circa {nf.format(PARKHAVEN.verplichtKroonM2)} m² (71%)</span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">oppervlak tot 11-25°C koeler dan zonder schaduw (US EPA)</span>
          </div>
        </div>
      </Card>

      {/* COMPENSATIE-REKENING */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-800">Hoeveel nieuwe bomen compenseren {boom.naam}?</h3>
          <span className="text-xs text-slate-500">volgroeide herplantbomen, per indicator naar boven afgerond</span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {indicatoren.map((ind) => (
            <div key={ind.titel} className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">{ind.titel}</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tabular-nums text-emerald-700">{ind.n}</span>
                <span className="text-sm font-semibold text-slate-600">nieuwe bomen</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{ind.somTekst} ÷ {ind.perBoomTekst}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(ind.n, 25) }).map((_, i) => (
                  <BoomPictogram key={i} className="h-5 w-5 text-emerald-600" />
                ))}
                {ind.n > 25 ? <span className="text-xs font-bold text-emerald-700">+{ind.n - 25}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold">Samengeteld:</span>{" "}Boom A vraagt 10 (CO2-vastlegging) tot 21 (jaarlijkse boombaten) nieuwe bomen, Boom B 7 tot 9. Voor beide bomen samen is dat per indicator 17 tot 30 volgroeide herplantbomen. Pas als die bomen volgroeid zijn, leveren ze samen wat Boom A en Boom B nu elk jaar al leverden. De verdampingskoeling (indicatief) beweegt evenredig mee met de waterafvang en vraagt daarom dezelfde bomen en dezelfde tijd.
        </p>
      </Card>

      {/* TOEKOMSTBEELD-GRAFIEK */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium uppercase tracking-wide text-slate-500">
            <IconClock className="h-4 w-4" /> Toekomstbeeld: wanneer is de compensatie compleet?
            <span className="font-medium text-slate-500">scenario: nieuwe bomen halfvolwassen aangeplant in {aanplantJaar}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-64"
            role="img"
            aria-label={`Toekomstbeeld compensatie ${boom.naam}: direct na de kap leveren de nieuwe bomen nog bijna niets. Rond 2038 is de middelgrote klas volgroeid en staat de compensatie ruwweg tussen de 60 en 80 procent. Pas rond ${compleetJaren.length ? Math.max(...compleetJaren) : 2075} halen de compenserende bomen samen het niveau van ${boom.naam}.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={toekomstPct} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="jaar" interval={5} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis domain={[0, 120]} width={38} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number, name: string) => [`${Math.round(value)}% van het oude niveau`, name]}
                  labelFormatter={(jaar: number) => `Jaar ${jaar}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0", padding: "6px 10px" }}
                />
                <ReferenceLine y={100} stroke={THEME.tegen} strokeWidth={2} strokeDasharray="6 3" label={{ value: `niveau van ${boom.naam}`, position: "insideTopRight", fontSize: 10, fill: THEME.tegen }} />
                <Line type="monotone" dataKey="co2" stroke="#15803d" strokeWidth={2.5} dot={false} name={`CO2-vastlegging (${nCo2} bomen)`} />
                <Line type="monotone" dataKey="water" stroke="#0369a1" strokeWidth={2.5} dot={false} name={`Waterafvang (${nWater} bomen)`} />
                <Line type="monotone" dataKey="lucht" stroke="#b45309" strokeWidth={2.5} dot={false} name={`Luchtzuivering (${nLucht} bomen)`} />
                <Line type="monotone" dataKey="eur" stroke="#334155" strokeWidth={2.5} dot={false} name={`Jaarlijkse boombaten (${nEur} bomen)`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {compleetCards.map((c) => (
              <div key={c.kop} className={`rounded-xl border p-3 ${c.kleur}`}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{c.kop} ({c.n} bomen)</p>
                <p className={`mt-1 text-lg font-extrabold tabular-nums ${c.txt}`}>{c.jaar ? `compleet rond ${c.jaar}` : "niet binnen het scenario"}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">gevoeligheid (±2% kengetallen): {c.gevoeligheid}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">middelgrote klas volgroeid rond 2038, grote klas rond 2063</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Scenario, geen zekerheid: de lijnen tonen per indicator de bomen die nodig zijn voor die indicator, als percentage van wat {boom.naam} per jaar leverde. De compenserende bomen groeien langs de groeicurve uit het Rotterdamse bomenregister (aangeplant in {aanplantJaar}, voorsprong 12 groeijaren) en zijn naar rato verdeeld over de drie grootteklassen van de verplichte herplant (40 groot, 99 middelgroot, 97 klein), met de gemeten kengetallen per kroonklasse. Die groeicurve volgt het bomenregister tot een leeftijd van 35 jaar en is daarna rechtlijnig geëxtrapoleerd; omdat echte bomen op latere leeftijd vaak langzamer doorgroeien, liggen de compleet-jaren eerder aan de late kant. {compleetJaren.length > 1 ? `Het oude niveau wordt gehaald tussen ${Math.min(...compleetJaren)} en ${Math.max(...compleetJaren)}.` : ""} De CO2-voorraad die al in {boom.naam} vastlag, is in deze grafiek niet meegenomen; het tijdpad hieronder laat zien dat die voorraad parallel aan de groei terugkomt.
          </p>
        </CardContent>
      </Card>

      {/* TIJDPAD */}
      <Card className="p-5">
        <h3 className="text-lg font-bold text-slate-800">Wanneer is de compensatie compleet?</h3>
        <ol className="mt-4 space-y-3">
          {stappen.map((st, i) => (
            <li key={st.jaar} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">{i + 1}</span>
              <div>
                <span className="text-sm font-bold text-emerald-800">{st.jaar} · {st.titel}</span>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{st.tekst}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Scenario, geen zekerheid: de rekeneenheid is de herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (Opa 5.1.1). De daadwerkelijke herplant en soortenkeuze voor de Parkkade zijn nog niet openbaar; de groeicurve is het gemiddelde kroonoppervlak per leeftijdscohort in het Rotterdamse bomenregister, tot 35 jaar; daarna is de curve rechtlijnig geëxtrapoleerd. De terugbouw van de CO2-voorraad loopt parallel aan de groei en is in het tijdpad meegerekend.</p>
      </Card>

      {/* UITLEG EN BRONNEN */}
      <div className="flex justify-end">
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
          onClick={() => setUitlegOpen(!uitlegOpen)}
          aria-expanded={uitlegOpen}
        >
          <IconEye className="h-3.5 w-3.5" /> {uitlegOpen ? "Uitleg verbergen" : "Uitleg en bronnen"}
        </button>
      </div>
      {uitlegOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p><span className="font-semibold">Hoe de vergelijking is opgebouwd:</span> de rekeneenheid is de gemiddelde volgroeide herplantboom uit de verplichte herplant bij de kapvergunning Parkhaven (voorschriften omgevingsplanactiviteit, onderdeel 5.1.1): minimaal 236 bomen in drie grootteklassen. Volgroeid levert zo'n boom gemiddeld 38,6 kg CO2-vastlegging, 595 liter waterafvang, 246 gram luchtzuivering en € 503,52 aan jaarlijkse boombaten (kengetallen per kroonklasse uit het 853-bomen gebiedsmonster van Bomenspotter, i-Tree ECO NL + EuroTrees; dezelfde basis als het tabblad Parkhaven). Het benodigde aantal bomen is per indicator berekend als de baten van de gekapte boom gedeeld door die van de herplantboom, naar boven afgerond.</p>
          <p><span className="font-semibold">Baten van Boom A en Boom B:</span> overgenomen uit het memo van Stichting Rotterdam Natuurlijk! (9 november 2026), herberekend met Bomenspotter op basis van de nagemeten actuele stamdiameters. Het zijn modelmatige, indicatieve schattingen van jaarlijkse baten en geen vastgesteld schadebedrag.</p>
          <p><span className="font-semibold">Koeling (indicatief):</span> een aparte koelingspost bestaat niet in de Bomenspotter-gegevens. De waterafvang is echter grotendeels verdampte neerslag (i-Tree-interceptiemodel); elke verdampte liter onttrekt circa 0,68 kWh (2,45 MJ) warmte. Daarmee leverde Boom A indicatief circa 6.256 kWh per jaar aan verdampingskoeling en Boom B circa 2.516 kWh; een volgroeide herplantboom circa 405 kWh. Omdat dit evenredig meebeweegt met de waterafvang, vraagt de koeling dezelfde bomen en dezelfde tijd (16 voor Boom A, compleet rond 2061; 7 voor Boom B, rond 2054). Schaduw en de daadwerkelijke temperatuurdaling op de locatie zitten hier niet in: boomkroonschaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, en verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C; i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling door bomen. Dat zijn generieke onderzoeksbanden, geen per boom gemeten waarden.</p>
          <p><span className="font-semibold">Schaduw (indicatief):</span> het schaduwoppervlak bij middagzon is gelijk aan het kroonoppervlak. Dat is voor Boom A en Boom B niet rechtstreeks gemeten, maar wel afgeleid: de waterafvang en de luchtzuivering uit Bomenspotter zijn per m² kroon gerekend met de kengetallen voor volwassen kronen (24,1 liter resp. 9,97 gram per m²), en beide komen voor Boom A uit op 382 resp. 381 m² en voor Boom B op 154 m². De daadwerkelijke temperatuurdaling op de locatie is niet gemeten; de banden zijn uit onderzoek: schaduw koelt oppervlakken volgens de US EPA tot 11-25°C versus zonder schaduw, verdamping plus schaduw verlaagt de zomerse piektemperatuur met 1 tot 5°C, en i-Tree 2.0-NL (TU Delft) meet tot 2,6°C luchtverkoeling.</p>
          <p><span className="font-semibold">Monumentale status:</span> de gemeente hanteert onder meer als criterium voor uniciteit een stamdoorsnede van meer dan 115 cm (gemeentelijke webpagina monumentale bomen); de APV Rotterdam (art. 4:11b) geeft monumentale bomen in het openbaar groen bijzondere bescherming. Boom A meet 141 cm (op 115 cm boven maaiveld) en circa 125 cm (op circa 130 cm boven maaiveld) en voldoet daarmee op basis van de beschikbare metingen; voor Boom B is circa 115 cm gemeten en kan op die waarde alleen niet worden geconcludeerd dat het criterium is gehaald.</p>
          <p><span className="font-semibold">Tijd:</span> de nieuwe bomen worden halfvolwassen aangeplant (stamomtrek 30/35 cm, circa 9 m² kroon): een voorsprong van 12 groeijaren op de groeicurve. De middelgrote klas (kroon 4-8 m) staat daardoor rond 2038 op eindmaat, de grote klas (8-12 m) rond 2063. De terugbouw van de vastgelegde CO2-voorraad (9.708 kg voor Boom A, 3.909 kg voor Boom B) loopt parallel aan de groei: volgens het groeiscenario is die voorraad rond 2060 (Boom A), resp. 2048 (Boom B) teruggebouwd, in dezelfde periode waarin de jaarlijkse baten terugkomen.</p>
          <p className="text-xs text-slate-500">
            Bronnen:{" "}
            <span className="font-medium">memo Stichting Rotterdam Natuurlijk! (9 november 2026, aangeleverd door de opdrachtgever)</span>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[0].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom A op Bomenspotter</a>
            {" "}·{" "}
            <a href={MONUMENTAAL.bomen[1].link} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">Boom B op Bomenspotter</a>
            {" "}·{" "}
            <a href={PARKHAVEN.vergunningLink} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">kapvergunning Parkhaven incl. herplantplicht (Opa 5.1.1)</a>
            {" "}·{" "}
            <a href="https://www.itreetools.org/eco/resources/iTree_Eco_Precipitation_Interception_Model_Descriptions.pdf" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">i-Tree-interceptiemodel</a>
            {" "}·{" "}
            <a href="https://www.tudelft.nl/2025/io/juli/tu-delft-toont-aan-dat-bomen-echt-als-natuurlijke-stadsairco-werken" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">TU Delft, bomen als stadsairco</a>
            {" "}·{" "}
            <a href="https://www.rotterdam.nl/monumentale-bomen" target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">monumentale bomen, gemeente Rotterdam</a>
            . Geraadpleegd 16 november 2026.
          </p>
        </div>
      )}
    </div>
  );
}


function JuridischTab({ focus, onFocusHandled }: { focus: ZoekFocus | null; onFocusHandled: () => void }) {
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

/* ==========================================================================
   APP
   ========================================================================== */
/* ==========================================================================
   ZOEKFUNCTIE — doorzoekt raadsleden, voorstellen, uitspraken en meldingen
   ========================================================================== */
type ZoekFocusSoort = "lid" | "voorstel" | "uitspraak" | "melding";
type ZoekFocus = { soort: ZoekFocusSoort; id: string };
type ZoekResultaat = { soort: ZoekFocusSoort; id: string; titel: string; sub: string };

const ZOEK_SOORT_INFO: Record<ZoekFocusSoort, { label: string; tab: string }> = {
  lid: { label: "Raadsleden & wethouders", tab: "stemgedrag" },
  voorstel: { label: "Voorstellen & moties", tab: "stemgedrag" },
  uitspraak: { label: "Juridische uitspraken", tab: "juridisch" },
  melding: { label: "Bomen & kapmeldingen", tab: "bomen" },
};

function zoekNorm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function zoekInDashboard(q: string): ZoekResultaat[] {
  const qn = zoekNorm(q.trim());
  if (qn.length < 2) return [];
  const heeft = (...velden: (string | undefined)[]) => velden.some((v) => v != null && zoekNorm(v).includes(qn));
  const uit: ZoekResultaat[] = [];
  LEDEN.forEach((l) => {
    if (heeft(l.naam, l.partij, l.rol, l.portefeuille))
      uit.push({ soort: "lid", id: l.id, titel: l.naam, sub: `${l.rol === "wethouder" ? "Wethouder" : "Raadslid"} · ${l.partij}${l.portefeuille ? " · " + l.portefeuille : ""}` });
  });
  VOORSTELLEN.forEach((v) => {
    if (heeft(v.titel, v.onderwerp, v.indieners, v.uitslag))
      uit.push({ soort: "voorstel", id: v.id, titel: v.titel, sub: `${v.datum} · ${v.onderwerp} · ${v.uitslag}` });
  });
  UITSPRAKEN.forEach((u) => {
    if (heeft(u.titel, u.zaaknummer, u.instantie, u.samenvatting))
      uit.push({ soort: "uitspraak", id: u.id, titel: u.titel, sub: `${u.instantie} · ${u.datum} · ${u.zaaknummer}` });
  });
  MELDINGEN.forEach((m) => {
    if (heeft(m.locatie, m.detail, m.bron, m.status, m.id))
      uit.push({ soort: "melding", id: m.id, titel: m.locatie, sub: `${m.type === "geplant" ? "geplant" : m.type === "gekapt" ? "gekapt" : "ziek/onderzoek"} · ${m.datum}${m.detail ? " · " + m.detail : ""}` });
  });
  return uit;
}

function ZoekBalk({ onResultaat }: { onResultaat: (r: ZoekResultaat) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const resultaten = useMemo(() => zoekInDashboard(q), [q]);
  const term = q.trim();

  return (
    <div className="relative w-full md:w-96">
      <div className="relative">
        <IconMagnifier className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <Input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && resultaten.length > 0) { onResultaat(resultaten[0]); setOpen(false); }
          }}
          placeholder="Zoek: raadslid, voorstel, uitspraak, locatie…"
          aria-label="Zoeken in het dashboard"
          className="bg-white pl-9"
        />
      </div>
      {open && term.length >= 2 && (
        <div>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
            {resultaten.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">Geen resultaten voor &ldquo;{term}&rdquo;. Probeer een andere naam, onderwerp of locatie.</p>
            ) : (
              <div>
                <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{resultaten.length} resultaten · klik om te openen</div>
                {(["lid", "voorstel", "uitspraak", "melding"] as ZoekFocusSoort[]).map((soort) => {
                  const groep = resultaten.filter((r) => r.soort === soort);
                  if (groep.length === 0) return null;
                  return (
                    <div key={soort} className="border-t border-slate-100">
                      <div className="px-3 pb-0.5 pt-2 text-[11px] font-bold uppercase tracking-wide text-emerald-800">{ZOEK_SOORT_INFO[soort].label}</div>
                      {groep.map((r) => (
                        <button
                          key={r.soort + "-" + r.id}
                          type="button"
                          onClick={() => { setOpen(false); onResultaat(r); }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                        >
                          {r.soort === "lid" ? <IconUsers2 className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "voorstel" ? <IconChart className="h-4 w-4 shrink-0 text-emerald-700" /> : r.soort === "uitspraak" ? <IconGavel className="h-4 w-4 shrink-0 text-emerald-700" /> : <IconMapPin className="h-4 w-4 shrink-0 text-emerald-700" />}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{r.titel}</span>
                            <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{ZOEK_SOORT_INFO[r.soort].tab === "stemgedrag" ? "stemgedrag" : ZOEK_SOORT_INFO[r.soort].tab === "juridisch" ? "juridisch" : "bomen"}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   TAB: OVERZICHT — compacte startpagina met kerncijfers per onderwerp
   ========================================================================== */
function OverzichtTab({ onOpenVoorstel }: { onOpenVoorstel: (id: string) => void }) {
  const aangenomenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === true).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const verworpenLijst = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === false).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const aangenomen = aangenomenLijst.length;
  const verworpen = verworpenLijst.length;
  const conform = VOORSTELLEN.filter((v) => v.nhv.status === "conform").length;
  const strijdig = VOORSTELLEN.filter((v) => v.nhv.status === "strijdig").length;
  const neutraal = VOORSTELLEN.length - conform - strijdig;
  const aangenomenStrijdig = aangenomenLijst.filter((v) => v.nhv.status === "strijdig").length;
  const bekendLijst = VOORSTELLEN.filter((v) => v.stemverdelingBekend);
  const onbekendLijst = VOORSTELLEN.filter((v) => !v.stemverdelingBekend);
  const bekend = bekendLijst.length;
  /* NHV-balk: per segment één voorstel (conform, dan neutraal, dan strijdig),
     interactief zoals de tellerkaarten op het tabblad Juridische uitspraken */
  const nhvSort: Record<string, number> = { conform: 0, neutraal: 1, strijdig: 2 };
  const nhvVolgorde = [...VOORSTELLEN].sort((a, b) => nhvSort[a.nhv.status] - nhvSort[b.nhv.status]);
  /* Hover/focus-tooltip op de NHV-balksegmenten */
  const [nhvTip, setNhvTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const spotterGeplant = MELDINGEN.filter((m) => m.type === "geplant").length;
  const spotterGekapt = MELDINGEN.filter((m) => m.type === "gekapt").length;
  const spotterZiek = MELDINGEN.filter((m) => m.type === "ziek").length;
  const rvs = UITSPRAKEN.filter((u) => u.instantie === "Raad van State").length;
  const rb = UITSPRAKEN.filter((u) => u.instantie === "Rechtbank").length;
  const ehrm = UITSPRAKEN.filter((u) => u.instantie === "EHRM").length;
  const behoudGroen = UITSPRAKEN.filter((u) => u.behoudGroen).length;
  const toevoegingGroen = UITSPRAKEN.filter((u) => u.toevoegingGroen).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {/* Stemgedrag */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconUsers2 className="h-5 w-5 text-emerald-700" /> Stemgedrag in de raad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Aangenomen: {aangenomen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties aangenomen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {aangenomenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{aangenomen}</div>
                  <div className="text-xs font-medium text-emerald-800">aangenomen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Verworpen: {verworpen} stemmingen</p>
                    <p>De raad heeft deze voorstellen en moties verworpen. Klik op een voorstel voor de volledige stemming, de uitslag en de bron (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {verworpenLijst.slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-rose-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-rose-700">{verworpen}</div>
                  <div className="text-xs font-medium text-rose-800">verworpen</div>
                </div>
              </ClickTooltip>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Individuele stemmen bekend: {bekend} van de {VOORSTELLEN.length} voorstellen</p>
                    <p>Van deze voorstellen staat in het officiële raadsverslag hoe de afzonderlijke raadsleden stemden (voor of tegen; onthoudingen publiceert Rotterdam niet afzonderlijk). Daarop zijn de partijanalyse en de conformiteitsscores gebaseerd.</p>
                    <p>Van de overige {onbekendLijst.length} voorstellen volgen de uitslag en de stemverdeling zodra het raadsverslag is gepubliceerd.</p>
                    <p className="pt-1 text-xs font-semibold text-slate-700">Stemverdeling bekend voor (nieuwste eerst):</p>
                    <ul className="space-y-1">
                      {[...bekendLijst].sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 12).map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => onOpenVoorstel(v.id)}
                            className="text-left font-medium text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            {v.titel} <span className="font-normal text-slate-500">({fmtDatum(v.datum)})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              >
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-slate-700">{bekend}/{VOORSTELLEN.length}</div>
                  <div className="text-xs font-medium text-slate-600">stemverdeling per partij bekend</div>
                </div>
              </ClickTooltip>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>NHV-conformiteit van de voorstellen</span>
                <span>{conform} conform · {neutraal} neutraal · {strijdig} strijdig</span>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="group"
                aria-label={`NHV-conformiteit van ${VOORSTELLEN.length} voorstellen: per segment één voorstel (${conform} conform, ${neutraal} neutraal, ${strijdig} strijdig). Beweeg over een segment voor het voorstel; klik om het voorstel te openen.`}
              >
                {nhvVolgorde.map((v) => (
                  <div
                    key={v.id}
                    role="img"
                    tabIndex={0}
                    aria-label={`${v.titel}: NHV ${v.nhv.status}.`}
                    onMouseEnter={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setNhvTip({ id: v.id, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setNhvTip(null)}
                    onFocus={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setNhvTip({ id: v.id, x: r.left, y: r.top });
                    }}
                    onBlur={() => setNhvTip(null)}
                    onClick={() => onOpenVoorstel(v.id)}
                    className="h-3"
                    style={{ width: `${100 / Math.max(nhvVolgorde.length, 1)}%`, backgroundColor: v.nhv.status === "conform" ? THEME.voor : v.nhv.status === "strijdig" ? THEME.tegen : THEME.afwezig, cursor: "pointer", borderRight: "1px solid rgba(255,255,255,0.55)" }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Beweeg over een segment voor het voorstel; klik om het te openen in het tabblad Stemgedrag.</p>
              {aangenomenStrijdig > 0 && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-700">
                  <IconXmark className="h-3.5 w-3.5" /> {aangenomenStrijdig} aangenomen voorstel(len) strijdig met de Natuurherstelverordening
                </p>
              )}
            </div>
            <p className="text-xs text-slate-500">Filters, stemverdelingen per voorstel en klikbare profielen: tabblad{" "}<span className="font-semibold text-slate-700">Stemgedrag</span>.</p>
          </CardContent>
        </Card>

        {/* Bomen & groen */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconLeaf className="h-5 w-5 text-emerald-700" /> Bomen &amp; groen in Rotterdam</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(BOMEN_TREND[BOMEN_TREND.length - 1].stand)}</div>
                <div className="text-xs font-medium text-emerald-800">bomen in beheer (2025)</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-2xl font-extrabold tabular-nums text-emerald-700">+{nf.format(NETTO_TOENAME_2025)}</div>
                <div className="text-xs font-medium text-emerald-800">netto toename 2025</div>
              </div>
              <ClickTooltip
                inhoud={
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Boomkroonoppervlakte</p>
                    <p>Het grondoppervlak dat van bovenaf door boomkronen wordt bedekt: de officiële maat van de Natuurherstelverordening (NHV) voor stedelijk groen, gemeten met luchtfoto-analyse (Klimaateffectatlas, meting april 2025).</p>
                    <p>Rotterdam: {nf.format(KROON_OPP_HA)} hectare boomkroon, {KROON_PCT_GEMEENTE}% van het gemeentegebied en {KROON_M2_PER_INWONER} m² per inwoner.</p>
                    <p className="text-slate-500">NHV-art. 8: tot 2030 geen nettoverlies van boomkroonbedekking, vanaf 1 januari 2031 elke zes jaar een aantoonbaar toenemende trend.</p>
                  </div>
                }
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-700">{nf.format(KROON_OPP_HA)} <span className="text-sm font-semibold text-emerald-600">ha</span></div>
                  <div className="text-xs font-medium text-emerald-800">boomkroonoppervlakte (2025)</div>
                </div>
              </ClickTooltip>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOMEN_TREND} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="jaar" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} domain={["dataMin - 2000", "dataMax + 500"]} tickFormatter={(w) => nf.format(Number(w))} width={52} />
                  <Tooltip
                    formatter={(w) => [nf.format(Number(w)), "Bomen in beheer"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="stand" stroke={THEME.primair} strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <IconMapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>Bomenspotter-meldingen:</span>
              <Badge className="bg-emerald-100 text-emerald-800">{spotterGeplant} geplant</Badge>
              <Badge className="bg-rose-100 text-rose-800">{spotterGekapt} gekapt</Badge>
              <Badge className="bg-amber-100 text-amber-800">{spotterZiek} ziek</Badge>
            </div>
            <p className="text-xs text-slate-500">Wijkkaart boomkroonoppervlakte, trendgrafiek en meldingenlijst: tabblad{" "}<span className="font-semibold text-slate-700">Bomen &amp; Groen</span>.</p>
          </CardContent>
        </Card>

        {/* Juridische uitspraken */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconGavel className="h-5 w-5 text-emerald-700" /> Juridische uitspraken</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-slate-800 text-white">Raad van State: {rvs}</Badge>
              <Badge className="bg-slate-800 text-white">Rechtbank: {rb}</Badge>
              <Badge className="bg-slate-800 text-white">EHRM: {ehrm}</Badge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconApartmentBuilding className="h-4 w-4 text-slate-400" /> Projectontwikkelaars in het gelijk</span>
                <span className="font-bold tabular-nums text-slate-800">{UITSPRAKEN.filter((u) => u.uitkomstOntwikkelaar === "wel").length}/{UITSPRAKEN.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700"><IconLeaf className="h-4 w-4 text-slate-400" /> Behoud of toevoeging van groen</span>
                <span className="font-bold tabular-nums text-slate-800">{behoudGroen + toevoegingGroen}/{UITSPRAKEN.length}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">Alle uitspraken met zaaknummer, samenvatting, filters en links naar de volledige tekst: tabblad{" "}<span className="font-semibold text-slate-700">Juridische uitspraken</span>.</p>
          </CardContent>
        </Card>

        {/* Zo werkt het */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><IconChart className="h-5 w-5 text-emerald-700" /> Zo werkt het dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5 text-sm text-slate-700">
              <li className="flex gap-2"><span className="font-bold text-emerald-700">1.</span><span><span className="font-semibold">Kerncijfers bovenaan:</span> beweeg over een KPI voor uitleg en de bron van het cijfer.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">2.</span><span><span className="font-semibold">Tabbladen:</span> per onderwerp alles over stemgedrag, bomen &amp; groen en juridische uitspraken.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">3.</span><span><span className="font-semibold">Drill-down:</span> via Details-knoppen en klikbare items open je volledige bronnen, zaaknummers en toelichtingen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">4.</span><span><span className="font-semibold">Filters:</span> in het tabblad Stemgedrag filter je op datum, onderwerp, partij, raadsperiode, raadslid/wethouder en voor/tegen.</span></li>
              <li className="flex gap-2"><span className="font-bold text-emerald-700">5.</span><span><span className="font-semibold">Klikbare profielen:</span> per raadslid en wethouder zie je het stemoverzicht over tijd met conformiteitsscores.</span></li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">Doel, databeheer en embedden: tabblad{" "}<span className="font-semibold text-slate-700">Over het dashboard</span>.</p>
          </CardContent>
        </Card>
      </div>
      {nhvTip && (() => {
        const v = VOORSTELLEN.find((x) => x.id === nhvTip.id);
        if (!v) return null;
        return (
          <KaartTip x={nhvTip.x} y={nhvTip.y}>
            <p className="font-bold text-slate-800">{v.titel}</p>
            <p className="mt-1">{fmtDatum(v.datum)} · {v.onderwerp}</p>
            <p className="mt-1">
              NHV:{" "}
              <span className={v.nhv.status === "conform" ? "font-bold text-emerald-700" : v.nhv.status === "strijdig" ? "font-bold text-red-700" : "font-bold text-slate-600"}>
                {v.nhv.status === "conform" ? "conform" : v.nhv.status === "strijdig" ? "strijdig" : "neutraal"}
              </span>
            </p>
            <p className="mt-1 text-slate-500">Klik om dit voorstel te openen.</p>
          </KaartTip>
        );
      })()}
    </div>
  );
}

/* ==========================================================================
   TAB: OVER HET DASHBOARD — doel, data, bronnen, toegankelijkheid, embedden
   ========================================================================== */
function OverTab({ onEmbed }: { onEmbed: () => void }) {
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

export default function App() {
  const strijdigeAangenomen = VOORSTELLEN.filter((v) => stemmenTelling(v).aangenomen === true && v.nhv.status === "strijdig");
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
