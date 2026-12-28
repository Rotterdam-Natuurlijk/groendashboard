import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/* Test voor de Wijk-KPI-pagina: alle kengetallen van Rotterdam West (CBS-wijk "03")
   worden gecheckt tegen de bron (app/src/data/bomen.json). */

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bomen = JSON.parse(readFileSync(join(root, "src/data/bomen.json"), "utf8"));

const KEY = "03"; // Rotterdam West
const info = bomen.WIJK_INFO[KEY];
const inwoners = bomen.WIJK_INWONERS[KEY];

// --- brondata ---
assert.equal(info.naam, "Rotterdam West", "wijknaam");
assert.equal(info.ha, 100, "boomkroon ha");
assert.equal(info.pct, 16.8, "bedekkingspercentage");
assert.equal(info.opp, "6,0 km2", "wijkoppervlak");
assert.equal(inwoners, 76883, "inwoners");

// --- afgeleide KPI's (zelfde formules als WijkTab/App) ---
const kroonM2 = info.ha * 10000;
assert.equal(kroonM2, 1000000, "kroon in m2");

const perInwoner = kroonM2 / inwoners;
assert.ok(Math.abs(perInwoner - 13.0) < 0.05, "kroon per inwoner ~13,0 m2, was " + perInwoner.toFixed(2));

const gem = bomen.KROON_OPP_M2 / bomen.INWONERS;
assert.ok(Math.abs(gem - 43.9) < 0.05, "Rotterdams gemiddelde ~43,9 m2");
assert.ok(perInwoner < gem, "Rotterdam West onder het stedelijk gemiddelde");

const bomenPerInwoner = perInwoner / bomen.GEM_KROON_PER_BOOM;
assert.ok(Math.abs(bomenPerInwoner - 0.30) < 0.01, "bomen per inwoner ~0,30, was " + bomenPerInwoner.toFixed(2));

const oppHa = parseFloat(info.opp.replace(",", ".")) * 100;
assert.equal(oppHa, 600, "wijkoppervlak 600 ha");

// --- NHV-statuslabel (3-30-300): 16,8% valt in 10-20% = "onderweg" ---
const pct = info.pct;
const label = pct >= 30 ? "voldoet" : pct >= 20 ? "richting 30%" : pct >= 10 ? "onderweg" : "vergroeningsopgave";
assert.equal(label, "onderweg", "NHV-statuslabel");

// --- consistentie met KROON_PER_WIJK-tabel ---
const rij = bomen.KROON_PER_WIJK.find((w) => w.wijk === "Rotterdam West");
assert.ok(rij, "rij in KROON_PER_WIJK");
assert.equal(rij.ha, info.ha, "ha consistent");
assert.equal(rij.pct, info.pct, "pct consistent");

console.log("OK: wijk-KPI test Rotterdam West geslaagd (100 ha, 16,8%, 76.883 inw., 13,0 m2/inw., 0,30 bomen/inw., status 'onderweg')");
