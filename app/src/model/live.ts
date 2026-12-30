/* Live-koppeling: officiële open data van de gemeente Rotterdam (ArcGIS),
   rechtstreeks in de browser op te halen; beide servers staan
   browserverbindingen toe.
   - Bomenregister: aantal aanwezige bomen in het openbare bomenbestand.
   - Kapvergunningenregister: alle kapvergunningen voor openbare bomen, met
     soort, maatregel, status en aanvraagdatum. */
export const LIVE_BOMEN_URL =
  "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0/query?where=AANWEZIGHEID%3D%27Aanwezig%27&returnCountOnly=true&f=json";
export const LIVE_KAP_URL =
  "https://services.arcgis.com/zP1tGdLpGvt2qNJ6/arcgis/rest/services/Kapvergunningen_bomen_openbaar/FeatureServer/0/query?where=1%3D1&outFields=BEHEEROBJECTOMSCHRIJVING%2CBOOMSORTIMENT%2CMAATREGEL%2CDatum_Kapvergunning_aangevraagd%2CStatus_kapvergunning%2CKV_geldig_vanaf&orderByFields=Datum_Kapvergunning_aangevraagd%20DESC&resultRecordCount=500&outSR=4326&f=json";
export const LIVE_KAP_KAART = "https://experience.arcgis.com/experience/e340ee1cba22404e815d26d963fcec41";
/* Officiële webmap "Kapvergunningen voor onveilige bomen" (GISSB Rotterdam) in een
   kaartvullende viewer: de ArcGIS-Experience van de gemeente reserveert zelf maar
   ~71% breedte voor de kaart (legenda- en toelichtingspaneel rechts, kop van 75px),
   de Minimalist-viewer toont alleen de kaart op de volle breedte. */
export const LIVE_KAP_MINI = "https://www.arcgis.com/apps/instant/minimalist/index.html?webmap=986eda8d3c714e6cacbc6070be1bff1f";

export const LIVE_NIEUW_URL =
  "https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0/query?where=AANLEGJAAR%3D2026%20AND%20AANWEZIGHEID%3D%27Aanwezig%27&outFields=BOOMSORTIMENT_NEDERLANDS,AANLEGJAAR,ELEMENTNUMMER&returnGeometry=true&outSR=4326&f=json";

/* Omrekening van WGS84 (lon/lat) naar de SVG-kaart van het dashboard (640x280),
   bepaald met kleinste-kwadraten via de wijkcentra van de bekende meldingen (17-11-2026). */
export const KAP_SVG = { ax: 951.2355, bx: 26.3105, cx: -5109.2663, ay: 25.8251, by: -1394.3266, cy: 72424.4326 };
