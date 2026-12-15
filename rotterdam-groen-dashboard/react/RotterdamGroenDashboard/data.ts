// Dataset voor het Rotterdam Groen Dashboard (React-component).
// Bronnen per item in het veld "bron". Bewerken? Pas dit bestand aan of gebruik de import in de component.
const DASHBOARD_DATA = {
  meta: {
    titel: "Rotterdam Groen Dashboard",
    ondertitel: "Stemgedrag, bomenteller en rechterlijke uitspraken rond groen in Rotterdam",
    gemeente: "Rotterdam",
    laatstBijgewerkt: "2026",
    disclaimer:
      "Samenstelling op basis van openbare bronnen (RotterdamRaad iBabs, gemeente Rotterdam, Raad van State, Rechtbank Rotterdam, Stichting Rotterdam Natuurlijk!, Cobra Groeninzicht). " +
      "Per-fractie- en per-persoonstemmen worden alleen getoond waar publiek gedocumenteerd; importeer aanvullende uitslagen via de data-import."
  },

  
  partijen: [
    { id: "GL-PvdA",  naam: "GroenLinks-PvdA",  kleur: "#2e8b57", zetels: 11, stance: { groen: 5 }, bron: "Gemeenteraadsverkiezingen maart 2026 (voorlopige uitslag, rijnmond.nl); partijprogramma GL-PvdA Rotterdam" },
    { id: "LR",       naam: "Leefbaar Rotterdam", kleur: "#e30613", zetels: 11, stance: { groen: 2 }, bron: "Gemeenteraadsverkiezingen maart 2026 (voorlopige uitslag, rijnmond.nl); partijprogramma Leefbaar Rotterdam" },
    { id: "VVD",      naam: "VVD",              kleur: "#f08c1e", zetels: 5,  stance: { groen: 2 }, bron: "iBabs fractielijst RotterdamRaad; programma VVD Rotterdam" },
    { id: "D66",      naam: "D66",              kleur: "#19c37d", zetels: 5,  stance: { groen: 4 }, bron: "iBabs fractielijst RotterdamRaad; programma D66 Rotterdam" },
    { id: "DENK",     naam: "DENK",             kleur: "#00a0dc", zetels: 4,  stance: { groen: 3 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "CDA",      naam: "CDA",              kleur: "#3aaa35", zetels: 1,  stance: { groen: 3 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "CU",       naam: "ChristenUnie",     kleur: "#0077c8", zetels: 1,  stance: { groen: 4 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "PvdD",     naam: "Partij voor de Dieren", kleur: "#8e44ad", zetels: 2, stance: { groen: 5 }, bron: "iBabs fractielijst RotterdamRaad; motie 'Naambordjes voor vooroorlogse bomen' (3 okt 2024)" },
    { id: "SP",       naam: "SP",               kleur: "#ee2e24", zetels: 1,  stance: { groen: 4 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "Volt",     naam: "Volt",             kleur: "#5b2d8e", zetels: 2,  stance: { groen: 5 }, bron: "iBabs fractielijst RotterdamRaad; volt{nederland} Rotterdam: 'Rotterdam is nog lang niet groen genoeg'" },
    { id: "BIJ1",     naam: "BIJ1",             kleur: "#f5c518", zetels: 1,  stance: { groen: 4 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "50PLUS",   naam: "50PLUS",           kleur: "#7a2e8e", zetels: 1,  stance: { groen: 3 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "FvD",      naam: "Forum voor Democratie", kleur: "#1a3a6b", zetels: 1, stance: { groen: 1 }, bron: "iBabs fractielijst RotterdamRaad" },
    { id: "GroepDeJong", naam: "Groep De Jong",  kleur: "#666666", zetels: 1,  stance: { groen: 2 }, bron: "iBabs fractielijst RotterdamRaad" }
  ],

  
  leden: [
    { id: "morkoc",   naam: "M.Y. Morkoç",        party: "GL-PvdA", rol: "raadslid", bron: "Schriftelijke vragen bomenkap Zuiderpark/Vreewijk, 13 feb 2025 (RotterdamRaad)" },
    { id: "vandervelden", naam: "R.T.J. van der Velden", party: "PvdD", rol: "raadslid", bron: "Schriftelijke vragen bomenkap Zuiderpark/Vreewijk, 13 feb 2025 (RotterdamRaad)" },
    { id: "engberts", naam: "G.J. Engberts",     party: "GL-PvdA", rol: "raadslid", bron: "Schriftelijke vragen bomenkap Zuiderpark/Vreewijk, 13 feb 2025 (RotterdamRaad)" }
  ],

  
  college: [
    { id: "schouten",  naam: "Carola Schouten",   functie: "Burgemeester (voorzitter)", party: "ChristenUnie", portefeuilles: ["Openbare orde & veiligheid", "Bestuur"], bron: "rotterdam.nl/college-van-b-en-w" },
    { id: "biesheuvel", naam: "Sabine Biesheuvel", functie: "Wethouder", party: "PRO", portefeuilles: ["Klimaat", "Circulair", "Buitenruimte (groen)"], bron: "rotterdam.nl — 'Rotterdam heeft nieuw college: wethoudersploeg compleet'" },
    { id: "zeegers",   naam: "Chantal Zeegers",   functie: "Wethouder", party: "D66", portefeuilles: ["Bouwen", "Mobiliteit"], bron: "rotterdam.nl — 'Rotterdam heeft nieuw college: wethoudersploeg compleet'" },
    { id: "versnel",   naam: "Tim Versnel",       functie: "Wethouder", party: "Leefbaar Rotterdam", portefeuilles: ["Haven", "Economie"], bron: "openrotterdam.nl — wethouders van Rotterdam bekend" },
    { id: "dekkers",   naam: "Luuc Dekkers",      functie: "Wethouder", party: "VVD", portefeuilles: ["Digitalisering", "Dienstverlening", "Bestuur", "Europese zaken"], bron: "rotterdam.nl/college-van-b-en-w" },
    { id: "vandommelen", naam: "Diederik van Dommelen", functie: "Wethouder", party: "VVD", portefeuilles: ["Financiën", "Organisatie", "Vastgoed", "Handhaving"], bron: "rotterdam.nl/college-van-b-en-w" }
  ],

  
  referenties: {
    RN: {
      id: "RN",
      naam: "Stichting Rotterdam Natuurlijk!",
      kleur: "#1f7a3d",
      standpoint: "Tegen bomenkap zonder directe, aantoonbare compensatie; de gemeente heeft een zorgplicht voor ecosysteemdiensten; naleving van de NHV (geen nettoverlies van boomkroonbedekking en groene ruimte).",
      richtingGroen: "voor",
      bron: "rotterdamnatuurlijk.nl/standpunten en /leven-zonder-bomen; /project/rotterdam-kapt (2.959 kapvergunningen geteld in 2025)"
    },
    NHV: {
      id: "NHV",
      naam: "EU-Natuurherstelverordening (NHV), artikel 8",
      kleur: "#0b5cad",
      standpoint: "Geen nettoverlies van stedelijke groene ruimte en boomkroonbedekking binnen stedelijke ecosystemen (nulmeting 2024, geen verlies tot en met 2030); vanaf 2031 een stijgende trend.",
      richtingGroen: "voor",
      bron: "cobra-groeninzicht.nl/producten/natuurherstelverordening; kaartviewers.cobra360.nl/natuurherstelverordening; PBL Monitoring groen en boomkronen (2026)"
    }
  },

  
  moties: [
    {
      id: "M2014-babyboom",
      titel: "Motie 'Babyboom' (14bb3348)",
      datum: "2014-07-15",
      gremium: "raad",
      onderwerp: "bomen",
      indiener: "Gemeenteraad Rotterdam",
      status: "aangenomen",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Vanaf 2015 wordt voor iedere 100ste geboren baby in Rotterdam een boom geplant (max. 80/jaar, later opgeheven).",
      bron: "RotterdamRaad, jaarlijkse bomenbalans 2024 (Document 81a7e53e)",
      link: "https://rotterdamraad.bestuurlijkeinformatie.nl/"
    },
    {
      id: "M2016-groenfonds",
      titel: "Motie 'Groenfonds' (CU-SGP)",
      datum: "2016-11-10",
      gremium: "raad",
      onderwerp: "groen",
      indiener: "ChristenUnie-SGP",
      status: "aangenomen",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Groenfonds voor stimulering van groeninitiatieven, vergroening van versteende wijken en ondersteuning van bestaande initiatieven.",
      bron: "eetbaarrotterdam.nl — 'Golf van Groenmoties' (nov 2016)",
      link: "https://www.eetbaarrotterdam.nl/2017/10/golf-van-groenmoties/"
    },
    {
      id: "M2016-groeninitiatieven",
      titel: "Motie 'Groeninitiatieven in de stad' (NME)",
      datum: "2016-11-10",
      gremium: "raad",
      onderwerp: "groen",
      indiener: "NME",
      status: "aangenomen",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Aangenomen in dezelfde raadsvergadering als de Groenfonds- en Groenmakelaar-motie.",
      bron: "eetbaarrotterdam.nl — 'Golf van Groenmoties' (nov 2016)",
      link: "https://www.eetbaarrotterdam.nl/2017/10/golf-van-groenmoties/"
    },
    {
      id: "M2016-groenmakelaar",
      titel: "Motie 'Groenmakelaar'",
      datum: "2016-11-10",
      gremium: "raad",
      onderwerp: "groen",
      indiener: "Gemeenteraad Rotterdam",
      status: "aangenomen",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Groenmakelaar koppelt groeninitiatieven aan de juiste dienst en budgetten.",
      bron: "eetbaarrotterdam.nl — 'Golf van Groenmoties' (nov 2016)",
      link: "https://www.eetbaarrotterdam.nl/2017/10/golf-van-groenmoties/"
    },
    {
      id: "M2023-babyboom2",
      titel: "Motie 'Bomen voor een babyboom' (23bb004905)",
      datum: "2023-07-06",
      gremium: "raad",
      onderwerp: "bomen",
      indiener: "Gemeenteraad Rotterdam",
      status: "aangenomen",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Schrapt het maximum van 80 babybomen per jaar; in 2024 zijn 122 babybomen geplant.",
      bron: "RotterdamRaad, jaarlijkse bomenbalans 2024 (Document 81a7e53e)",
      link: "https://rotterdamraad.bestuurlijkeinformatie.nl/"
    },
    {
      id: "M2024-compensatie",
      titel: "Motie 'Compensatie van gekapte bomen'",
      datum: "2024-10-03",
      gremium: "raad",
      onderwerp: "bomenkap",
      indiener: "Gemeenteraad Rotterdam",
      status: "aangenomen",
      richting: "groen",
      votes: "unaniem",
      unaniem: true,
      notitie: "Unaniem aangenomen; college handelt in overeenstemming met de geest van deze motie bij bomenkap Zuiderpark/Vreewijk.",
      bron: "Collegebrief 13 feb 2025, 'Bomen kappen (Zuiderpark en Vreewijk)' (Document 4339ebfa)",
      link: "https://rotterdamraad.bestuurlijkeinformatie.nl/Document/View/4339ebfa-1d73-4198-b284-956f2f999c13"
    },
    {
      id: "M2024-naambordjes",
      titel: "Motie 'Naambordjes voor vooroorlogse bomen' (Partij voor de Dieren)",
      datum: "2024-10-03",
      gremium: "raad",
      onderwerp: "bomen",
      indiener: "Partij voor de Dieren",
      status: "in iBabs",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Ingediend tijdens het debat over het Rekenkamerrapport 'Zorg voor groen' (3 okt 2024). Fractiestemmen raadpleegbaar in iBabs.",
      bron: "rotterdam.partijvoordedieren.nl; rekenkamer.rotterdam.nl/onderzoek/zorg-voor-groen",
      link: "https://rotterdam.partijvoordedieren.nl/moties/motie-naambordjes-voor-vooroorlogse-bomen"
    },
    {
      id: "M2025-natuur-loze-belofte",
      titel: "Motie 'Natuur is geen loze belofte' (Ontwikkelperspectief NOVEX-haven)",
      datum: "2025-04-10",
      gremium: "raad",
      onderwerp: "natuur",
      indiener: "Van Wifferen e.a.",
      status: "in iBabs",
      richting: "groen",
      votes: null,
      unaniem: false,
      notitie: "Natuurwaarden bij havenontwikkeling NOVEX; fractiestemmen raadpleegbaar in iBabs.",
      bron: "rotterdamraad.bestuurlijkeinformatie.nl/Reports/Item/a3cf5acd-4e0b-432a-bd1b-719bade1d18e",
      link: "https://rotterdamraad.bestuurlijkeinformatie.nl/Reports/Item/a3cf5acd-4e0b-432a-bd1b-719bade1d18e"
    },
    {
      id: "B2023-parkhaven",
      titel: "Bestemmingsplan 'Parkhaven' — 650 woningen in 8 woontorens bij de Euromast/Parkkade",
      datum: "2023-02-02",
      gremium: "raad",
      onderwerp: "bouwen",
      indiener: "College van B&W",
      status: "vastgesteld (gewijzigd 15 feb 2024; onherroepelijk na RvS-einduitspraak)",
      richting: "bouw",
      votes: null,
      unaniem: false,
      notitie: "Maakt acht woontorens met 650 woningen mogelijk. RvS deed op 9 juli 2025 (ECLI:NL:RVS:2025:3076) een tussenuitspraak (herstel gebreken, o.a. groene inrichting); na herstelbesluit van 4 dec 2025 is het plan onherroepelijk en uitvoerbaar. Zie sectie Uitspraken.",
      bron: "stab.nl (ECLI:NL:RVS:2025:3076); raadvanstate.nl 202301565/4/R3",
      link: "https://www.raadvanstate.nl/uitspraken/@157433/202301565-4-r3/"
    },
    {
      id: "C2024-kapvergunning-parkkade",
      titel: "Collegebesluit: kapvergunning bomen Parkkade (Euromast)",
      datum: "2024-10-16",
      gremium: "college",
      onderwerp: "bomenkap",
      indiener: "College van B&W",
      status: "vergunning verleerd; bezwaar ongegrond (rechtbank)",
      richting: "bouw",
      votes: null,
      unaniem: false,
      notitie: "Bezwaar van Stichting Rotterdam Natuurlijk! op 16 okt 2024 ongegrond verklaard; voorlopige voorziening afgewezen; kap ging door. Gemeente: bomen gaan van 350 naar 550 ('ruimschoots gecompenseerd').",
      bron: "openrotterdam.nl (okt 2024); rijnmond.nl; ECLI:NL:RBROT-za(e)n) — zie sectie Uitspraken",
      link: "https://openrotterdam.nl/bomen-aan-parkkade-mogen-toch-gekapt-worden-natuurwaarden-worden-niet-erkend/"
    },
    {
      id: "C2025-bomenbalans",
      titel: "Mededeling: jaarlijkse bomenbalans 2024 — 3.050 nieuwe bomen aangeplant",
      datum: "2025-01-01",
      gremium: "college",
      onderwerp: "bomen",
      indiener: "College van B&W",
      status: "mededeling aan commissieleden",
      richting: "groen",
      votes: null,
      unemann: false,
      notitie: "In 2024 zijn 3.050 nieuwe bomen aangeplant (2021: 3.210; 2022: 2.946). Geen Bomenfonds-aanvragen in 2024.",
      bron: "RotterdamRaad, bomenbalans 2024 (Document 81a7e53e); bomenbalans 2021-2022 (Document ed57edc7)",
      link: "https://rotterdamraad.bestuurlijkeinformatie.nl/"
    }
  ],

  
  bomen: {
    totaal: { waarde: 172500, bron: "www.rotterdam.nl/bomen — 'In de stad staan 172.500 bomen' (incl. particulier; +450.000 in natuurlijke stroken)" },
    inBeheer: { waarde: 168597, peildatum: "1-1-2025", bron: "Bomenbalans 2024, tabel 3 (Document 81a7e53e) — totaal aantal bomen in openbaar gebied (OG), beheerd door Stadsbeheer" },
    collegetarget: { waarde: 20, eenheid: "ha extra groen (collegetarget)", bron: "RotterdamRaad, toekomstvisie Groene Waterstad 2050 (Document 5b4b7f87)" },
    jaren: [
      { jaar: 2021, aanplant: 3210, kap: 2491, kapVergunningen: 509, totaalBeheer: 164082, netto: 704, bron: "Bomenbalans 2021–2022 (Doc ed57edc7, M2306-1391, 7-11-2023): 3.210 aangeplant (tabel 1); 2.491 gerooid via inboetprogramma, 2.306 vervangen (tabel 2); 509 kapvergunning-beschikkingen, waarvan 273 gemeente + 236 particulier (tabel 4); totaal OG 163.378 (1-1-2021) → 164.082 (1-1-2022), +704 (tabel 3)" },
      { jaar: 2022, aanplant: 2946, kap: 2781, kapVergunningen: 465, totaalBeheer: 165972, netto: 1890, bron: "Bomenbalans 2021–2022 (Doc ed57edc7, M2306-1391, 7-11-2023): 2.946 aangeplant (tabel 1); 2.781 gerooid via inboetprogramma, 2.407 vervangen (tabel 2); 465 kapvergunning-beschikkingen, waarvan 255 gemeente + 210 particulier (tabel 4); totaal OG 164.082 → 165.972 (1-1-2023), +1.890 (tabel 3)" },
      { jaar: 2023, aanplant: 2280, kap: 1381, kapVergunningen: 353, totaalBeheer: 168061, netto: 2089, bron: "Wethoudersbrief Bomenbalans 2023 [24bb005239] (M2406-1694 - 24bo006641, 16-7-2024, cie BWB 28-08-2024): 2.280 aangeplant (tabel 1; idem in Bomenbalans 2024, Doc 81a7e53e, tabel 1); 1.381 gerooid via inboetprogramma, 1.154 vervangen, 227 locaties geen herplant (tabel 2); 353 kapvergunning-beschikkingen, waarvan 255 gemeente + 98 particulier (tabel 4); totaal OG 165.972 → 168.061 (1-1-2024) = +2.089 (tabel 3; het narratief in de brief noemt abusievelijk +1.890 — uit tabel 3 en Bomenbalans 2024 tabel 3 (Doc 81a7e53e) volgt +2.089; consistent met 'ruim 166.000' peildatum 1-1-2023, Gemeenteblad 2024-170067)" },
      { jaar: 2024, aanplant: 3050, kap: 1223, kapVergunningen: 2445, totaalBeheer: 168597, netto: 536, bron: "Bomenbalans 2024 (Doc 81a7e53e): 3.050 aangeplant (tabel 1); 1.223 gerooid via inboetprogramma, 1.008 vervangen (tabel 2); 2.445 kapvergunning-beschikkingen, waarvan 1.926 gemeente + 519 particulier (tabel 4); totaal OG 168.061 → 168.597 (1-1-2025), +536 (tabel 3)" },
      { jaar: 2025, aanplant: null, kap: 2959, kapVergunningen: null, totaalBeheer: 169752, netto: 1155, bron: "netto +1.155 OG in 2025 (totaal 168.597 → 169.752, afgeleid) volgens De Havenloods 11-06-2026 o.b.v. bomenbalans 2025 (per gebied: Overschie +325, Hillegersberg/Schiebroek +290, Charlois +170, Kralingen/Crooswijk −80, Noord −44, Rozenburg −44; 177 dode/gevaarlijke bomen Kralingen/Crooswijk); kap 2.959 bomen via verleende kapvergunningen 2025 (minimum) volgens Stichting Rotterdam Natuurlijk! (/project/rotterdam-kapt; elders afgerond '3.000'). Aanplant 2025: tabel 1 bomenbalans 2025 — nog niet in dataset, importeerbaar" }
    ],
    arcgis: {
      bron: "diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0 - live query 15-12-2026 (AANWEZIGHEID='Aanwezig')",
      mapserver: "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0",
      gisweb: "https://www.gis.rotterdam.nl - Beheer Openbare Ruimte > Bomen > 'Bomen algemeen' (per-boom info; zie Wethoudersbrief Bomenbalans 2023 [24bb005239] en RvW 21bb000757 'Haal meer uit de Bomenbalans')",
      aanwezigRecords: 193681,
      nietAanwezigRecords: 5622,
      perBeheerder: { "Openbaar": 161626, "Vastgoed": 26019, "Begraafplaatsen": 5617, "Natuurmonumenten": 155, "Gemeenschappelijke Tuinen": 210, "RET": 35, "Aquisitie objecten": 6, "Div. opdrachtgevers en CK": 13 },
      perAanlegjaar: { "2021": 3340, "2022": 2967, "2023": 2682, "2024": 3682, "2025": 2348, "2026": 2714 },
      kanttekening: "AANLEGJAAR = aanlegjaar van de boom zoals nu AANWEZIG in het live beheerbestand. Dit is NIET hetzelfde als de officiele aanplant uit de bomenbalans tabel 1 (bv. 2023: 2.682 aanwezig met aanlegjaar 2023 vs 2.280 aangeplant volgens bomenbalans 2023). Voor 2025 geeft dit een live-indicatie (2.348); het officiele aanplantcijfer 2025 volgt in de bomenbalans 2025 (nog niet gepubliceerd).",
      kapvergunningen: "FeatureServer 'Kapvergunningen_bomen_openbaar' (services.arcgis.com/zP1tGdLpGvt2qNJ6) is sinds kort token-beveiligd; publiek alternatief: verleende kapvergunningen in het Gemeenteblad (RN! telde zo 2.959 bomen in 2025 - rotterdamnatuurlijk.nl/project/rotterdam-kapt)"
    },
    nhv: {
      nulmeting: 2024,
      doel: "Geen nettoverlies van boomkroonbedekking en stedelijke groene ruimte tot en met 2030 (nulmeting 2024); vanaf 2031 stijgende trend.",
      artikel: "Artikel 8 EU-Natuurherstelverordening",
      boomkroonbedekkingPct: null,
      boomkroonbedekkingBron: "Percentage boomkroonbedekking Rotterdam (nulmeting 2024) af te lezen in de Cobra gemeentemonitor NHV — zie Kaarten & bronnen",
      bron: "cobra-groeninzicht.nl/producten/natuurherstelverordening; PBL Monitoring groen en boomkronen (2026)"
    },
  },

  
  uitspraken: [
    {
      id: "RVS-2025-3076",
      datum: "2025-07-09",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "tussenuitspraak",
      zaak: "ECLI:NL:RVS:2025:3076 (202301565/1/R3 e.a.)",
      titel: "Bestemmingsplan 'Parkhaven' — raad moet gebreken herstellen",
      samenvatting: "De Afdeling droeg de raad op binnen 26 weken gebreken in het plan te herstellen; onder meer was een noodzakelijke groene inrichting ten onrechte niet planologisch geborgd. Plan maakt 650 woningen in 8 woontorens aan weerszijden van de Euromast mogelijk. Beroepen onder meer van Stichting Groen Parkhaven en Stichting Rotterdam Natuurlijk.",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "Uiteindelijk in voordeel van de projectontwikkeling (plan na herstel onherroepelijk — zie RVS-einduitspraak)",
      link: "https://uitspraken.rechtspraak.nl/details?id=ECLI%3ANL%3ARVS%3A2025%3A3076",
      bron: "stab.nl/2025/08/04/bestemmingsplan-rotterdam-5; raadvanstate.nl"
    },
    {
      id: "RVS-2026-parkhaven-eind",
      datum: "2026-01-01",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "einduitspraak",
      zaak: "202301565/4/R3 (na herstelbesluit raad 4 december 2025)",
      titel: "Bestemmingsplan 'Parkhaven' onherroepelijk — 650 woningen kunnen worden uitgevoerd",
      samenvatting: "Na het tweede herstelbesluit van 4 december 2025 is het bestemmingsplan 'Parkhaven' met de einduitspraak onherroepelijk en kan het worden uitgevoerd. De van rechtswege ontstane beroepen tegen het wijzigingsbesluit van 15 februari 2024 waren gegrond (art. 3:46 Awb) en dat besluit is vernietigd.",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van projectontwikkelaar/uitvoering plan (8 torens, 650 woningen bij de Parkkade)",
      link: "https://www.raadvanstate.nl/uitspraken/@157433/202301565-4-r3/",
      bron: "raadvanstate.nl, uitspraak 202301565/4/R3"
    },
    {
      id: "RBROT-2024-parkkade",
      datum: "2024-10-16",
      instantie: "Rechtbank Rotterdam (voorzieningenrechter)",
      type: "bezwaar + voorlopige voorziening — ongegrond",
      zaak: "Kapvergunning bomen Parkkade (mondelinge uitspraak; schriftlich later)",
      titel: "Bezwaar Stichting Rotterdam Natuurlijk! tegen kapvergunning Parkkade ongegrond",
      samenvatting: "De voorzieningenrechter verklaarde het bezwaar en het verzoek om een voorlopige voorziening tegen de kapvergunning ongegrond. De kap van bomen aan de Parkkade (voor de 8 woontorens) kon doorgaan; de gemeente stelde dat het verlies 'ruimschoots gecompenseerd' wordt (350 → 550 bomen).",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van gemeente/ontwikkelaar — kap mocht doorgaan",
      link: "https://openrotterdam.nl/bomen-aan-parkkade-mogen-toch-gekapt-worden-natuurwaarden-worden-niet-erkend/",
      bron: "openrotterdam.nl (okt 2024); rijnmond.nl 2168691; headliner.nl 119600"
    },
    {
      id: "RBROT-2025-13854",
      datum: "2025-09-23",
      instantie: "Rechtbank Rotterdam (voorzieningenrechter)",
      type: "voorlopige voorziening — afgewezen",
      zaak: "ECLI:NL:RBROT:2025:13854 (ROT 25/8728, ROT 25/9459, ROT 25/9461, ROT 25/9463)",
      titel: "Kapvergunning Schiestraat — verzoek om stillegging afgewezen",
      samenvatting: "Verzoekers (bewoners) vroegen een voorlopige voorziening tegen de omgevingsvergunning voor het vellen/verplaatsen van bomen ten behoeve van project Schiestraat Ontwikkeling B.V. De voorzieningenrechter wijst het verzoek af: geen weigeringsgrond uit artikel 4:11b APV van toepassing. Wel waarschuwt de rechter dat zonder flora- en fauna-vergunning niet mag worden gekapt.",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van projectontwikkelaar (Schiestraat Ontwikkeling B.V.)",
      link: "https://uitspraken.rechtspraak.nl/details?id=ECLI%3ANL%3ARBROT%3A2025%3A13854",
      bron: "uitspraken.rechtspraak.nl ECLI:NL:RBROT:2025:13854"
    },
    {
      id: "RVS-2025-riva",
      datum: "2025-03-05",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "hoger beroep — plan blijft in stand",
      zaak: "202400045/1/R3",
      titel: "Woningbouwproject 'RIVA' (Scheepmakershaven/Bierstraat) blijft in stand",
      samenvatting: "Het bestemmingsplan en de omgevingsvergunning voor RIVA — een woontoren met 56 woningen, kantoorruimte en winkels — blijven in stand.",
      impact: ["ontwikkelaar", "extra_gebouwen"],
      voordeel: "In voordeel van projectontwikkelaar",
      link: "https://www.raadvanstate.nl/uitspraken/@148858/202400045-1-r3/",
      bron: "raadvanstate.nl, uitspraak 202400045/1/R3 (5 maart 2025)"
    },
    {
      id: "RVS-2025-schiekadeblok",
      datum: "2025-06-18",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "hoger beroep — plan blijft in stand",
      zaak: "ECLI:NL:RVS:2025:2292 (202207029/1/R3 en 202207068/1/R3)",
      titel: "Schiekadeblok — herontwikkeling met 110.000–140.000 m² bvo en twee woontorens",
      samenvatting: "Het bestemmingsplan Schiekadeblok, dat herontwikkeling van het gebied tussen Schiekade, Delftsestraat, Delftseplein en het spooremplacement met twee nieuwe woontorens mogelijk maakt, is onaangetast gebleven.",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van projectontwikkeling",
      link: "https://uitspraken.rechtspraak.nl/details?id=ECLI%3ANL%3ARVS%3A2025%3A2292",
      bron: "uitspraken.rechtspraak.nl ECLI:NL:RVS:2025:2292"
    },
    {
      id: "RVS-2024-zalmhaventoren",
      datum: "2024-12-19",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "planschade — hoogbouw blijft mogelijk",
      zaak: "ECLI:NL:RVS:2024:5378",
      titel: "Gedempte Zalmhaven — Zalmhaventoren (215 m) en Kaantorens blijven planologisch mogelijk",
      samenvatting: "Het nieuwe bestemmingsplan Gedempte Zalmhaven maakte de Zalmhaventoren (ca. 215 m) en twee Kaantorens (70 m) mogelijk; in de planschadeprocedure bleef de hoogbouwbepaling in stand.",
      impact: ["extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van de planologische ruimte voor extra (hoog)bouw",
      link: "https://uitspraken.rechtspraak.nl/details?id=ECLI%3ANL%3ARVS%3A2024%3A5378",
      bron: "lexboost.com/rechtspraak/ECLI:NL:RVS:2024:5378"
    },
    {
      id: "RVS-2026-feijenoord",
      datum: "2026-01-01",
      instantie: "Raad van State (Afdeling bestuursrechtspraak)",
      type: "hoger beroep — actualiserend plan in stand",
      zaak: "ECLI:NL:RVS:2026:489 (202400068/1/R3)",
      titel: "Feijenoord: 'De Kaai' (transformatie naar woongebied) en 'Mallegat' (woontoren) mogelijk",
      samenvatting: "Het actualiserende bestemmingsplan Feijenoord bleef overeind; op een aantal locaties (o.a. De Kaai, Mallegat) zijn woningen/een woontoren planologisch mogelijk.",
      impact: ["ontwikkelaar", "extra_gebouwen", "groen_impact"],
      voordeel: "In voordeel van projectontwikkeling/extra woningen",
      link: "https://uitspraken.rechtspraak.nl/details?id=ECLI%3ANL%3ARVS%3A2026%3A489",
      bron: "uitspraken.rechtspraak.nl ECLI:NL:RVS:2026:489"
    }
  ],

  
  integraties: {
    bomenspotter: {
      naam: "BomenSpotter (Cobra) — alle bomen van Nederland op één open kaart",
      url: "https://bomenspotter.nl/",
      embedUrl: "https://bomenspotter.nl/",
      beschrijving: "Per boom: kenmerken, ecosysteemdiensten en waarde in euro's. Meldingen via de BomenSpotter stromen door in de BomenMonitor.",
      bron: "cobra-groeninzicht.nl/producten/bomenspotter"
    },
    cobraNhvProduct: {
      naam: "Cobra Groeninzicht — Natuurherstelverordening (NHV)",
      url: "https://cobra-groeninzicht.nl/producten/natuurherstelverordening/",
      beschrijving: "Uitleg artikel 8 NHV: nulmeting 2024 boomkroonbedekking en groene ruimte, geen nettoverlies tot 2030, groei vanaf 2031.",
      bron: "cobra-groeninzicht.nl"
    },
    cobraNhvViewer: {
      naam: "Cobra kaartviewer NHV — boomkroonbedekking en groen per gemeente (incl. Rotterdam)",
      url: "https://kaartviewers.cobra360.nl/natuurherstelverordening/",
      embedUrl: "https://kaartviewers.cobra360.nl/natuurherstelverordening/",
      beschrijving: "Per gemeente het % boomkroonbedekking en groen+water binnen het stedelijk ecosysteem; schakelen tussen Copernicus en BomenMonitor.",
      bron: "kaartviewers.cobra360.nl"
    },
    rotterdamBomen: {
      naam: "Open data bomen gemeente Rotterdam (ArcGIS MapServer)",
      url: "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer",
      beschrijving: "Alle gemeentelijke bomen met soort, leeftijd en Standort — o.a. gebruikt door de Bomenspotter 010-app.",
      bron: "data.overheid.nl/dataset/6098-bomen-rotterdam; nationaaalgeoregister.nl"
    },
    iBabs: {
      naam: "RotterdamRaad iBabs — moties, stemmingen en raadsleden",
      url: "https://rotterdamraad.bestuurlijkeinformatie.nl/",
      beschrijving: "Publieksportaal met moties per partij, stemmingen en notulen. Gebruik dit als bron om per-fractie/per-persoonstemmen in te laden.",
      bron: "rotterdamraad.bestuurlijkeinformatie.nl"
    },
    rn: {
      naam: "Stichting Rotterdam Natuurlijk! — standpunten en 'Rotterdam kapt'",
      url: "https://rotterdamnatuurlijk.nl/standpunten/",
      beschrijving: "Standpunten en tellingen van verleende kapvergunningen (2025: 2.959 bomen).",
      bron: "rotterdamnatuurlijk.nl"
    }
  },

  bronnen: [
    "www.rotterdam.nl/bomen — 172.500 bomen in de stad",
    "rotterdamraad.bestuurlijkeinformatie.nl — Bomenbalans 2021–2022 (Doc ed57edc7): aanplant 2021=3.210, 2022=2.946; totaal OG 163.378→164.082→165.972",
    "rotterdamraad.bestuurlijkeinformatie.nl — Bomenbalans 2024 (Doc 81a7e53e, 30-04-2025): aanplant 2023=2.280 en 2024=3.050 (tabel 1); gerooid/inboet 2024=1.223 (tabel 2); totaal OG 168.061→168.597 (tabel 3); kapbeschikkingen 2024=2.445 (tabel 4); Wethoudersbrief Bomenbalans 2023 [24bb005239]",
    "zoek.officielebekendmakingen.nl gmb-2024-170067 — Nota Onderhoud Kapitaalgoederen: 'ruim 166.000 bomen in openbaar gebied', peildatum 1-1-2023",
    "De Havenloods 11-06-2026 — 'In 2025 kwamen er 1.155 bomen bij' (o.b.v. jaarlijkse bomenbalans; per gebied; 177 dode/gevaarlijke bomen)",
    "rotterdamnatuurlijk.nl/project/rotterdam-kapt — 2.959 bomen gekapt via verleende kapvergunningen in 2025 (minimum)",
    "www.rotterdam.nl/college-van-b-en-w — samenstelling college van B&W",
    "rotterdamraad.bestuurlijkeinformatie.nl (iBabs) — moties, stemmingen, bomenbalans 2024 (Doc. 81a7e53e), bomenbalans 2021–2022 (Doc. ed57edc7), collegebrief bomenkap Zuiderpark/Vreewijk (Doc. 4339ebfa)",
    "rekenkamer.rotterdam.nl/onderzoek/zorg-voor-groen — Rekenkamerrapport 'Zorg voor groen' (raad 3 okt 2024)",
    "rotterdam.partijvoordedieren.nl — motie naambordjes vooroorlogse bomen",
    "eetbaarrotterdam.nl — Groenmoties november 2016",
    "rotterdamnatuurlijk.nl — standpunten; /project/rotterdam-kapt (2.959 gekapte bomen in 2025); /leven-zonder-bomen (NHV)",
    "cobra-groeninzicht.nl/producten/natuurherstelverordening en /producten/bomenspotter; kaartviewers.cobra360.nl/natuurherstelverordening",
    "raadvanstate.nl — ECLI:NL:RVS:2025:3076; 202301565/4/R3; 202400045/1/R3; ECLI:NL:RVS:2025:2292; ECLI:NL:RVS:2024:5378; ECLI:NL:RVS:2026:489",
    "uitspraken.rechtspraak.nl — ECLI:NL:RBROT:2025:13854 (Schiestraat); Parkkade-zaak (okt 2024) via openrotterdam.nl",
    "openrotterdam.nl — Parkkade-kap: bezwaar ongegrond, bomen gekapt",
    "rijnmond.nl — voorlopige uitslag GR2026 (GL-PvdA en Leefbaar Rotterdam 11 zetels); Euromast-bomenkap",
    "De Havenloods — 'In 2025 kwamen er 1.155 bomen bij in onze stad' (netto, gemeente)",
    "diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer — open bomendata Rotterdam",
    "PBL — Monitoring groen en boomkronen (2026), in opdracht van VRO m.b.t. artikel 8 NHV"
  ]
};

export type DashboardData = typeof DASHBOARD_DATA;
export default DASHBOARD_DATA;
