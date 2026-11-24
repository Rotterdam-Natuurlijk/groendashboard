/**
 * Extracts data constants from RotterdamGroenDashboard.tsx into JSON files
 * under app/src/data/. Run from the groendashboard/ root:
 *
 *   node tools/extract-data.mjs
 *
 * The TSX keeps derived values (LEDEN, VOORSTELLEN are computed from the
 * raw RAADS_* blocks); everything that is pure data moves to JSON.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TSX = path.join(ROOT, "RotterdamGroenDashboard.tsx");
const OUT = path.join(ROOT, "app", "src", "data");

const src = fs.readFileSync(TSX, "utf8");
const lines = src.split("\n");

// Locate every top-level `const NAME` declaration.
const decls = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^const ([A-Za-z_][A-Za-z0-9_]*)\s*[:=]/);
  if (m) decls.push({ name: m[1], line: i });
}

function bodyOf(name) {
  const idx = decls.findIndex((d) => d.name === name);
  if (idx < 0) throw new Error(`const ${name} not found`);
  const startLine = decls[idx].line;
  const startChar = lines[startLine].indexOf(name);
  const start =
    lines.slice(0, startLine).join("\n").length +
    (startLine > 0 ? 1 : 0) +
    startChar;

  // Scan forward from the '=' tracking bracket depth outside strings and
  // comments. The declaration ends when depth returns to 0 (after having
  // opened) and the next non-space char is ';' or a line end.
  const eq = src.indexOf("=", start);
  let i = eq + 1;
  let depth = 0;
  let opened = false;
  let inStr = null;
  let inLineComment = false;
  let inBlockComment = false;
  for (; i < src.length; i++) {
    const c = src[i];
    const next = src[i + 1];
    if (inLineComment) {
      if (c === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (c === "*" && next === "/") {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inStr) {
      if (c === "\\") {
        i++;
        continue;
      }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === "/" && next === "/") {
      inLineComment = true;
      i++;
      continue;
    }
    if (c === "/" && next === "*") {
      inBlockComment = true;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      inStr = c;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") {
      depth++;
      opened = true;
      continue;
    }
    if (c === ")" || c === "]" || c === "}") {
      depth--;
      if (depth === 0 && opened) {
        // Method chaining continues the expression: `.toFixed(...)` etc.
        let j = i + 1;
        while (j < src.length && /\s/.test(src[j])) j++;
        if (src[j] === ".") continue;
        if (src[j] === ";") j++;
        return src.slice(src.lastIndexOf("\n", start) + 1, j).trimEnd();
      }
      continue;
    }
    if (!opened && c === ";") {
      // Scalar declaration ends at the first ';' outside strings/comments.
      // Multi-line expressions (e.g. `const X = 1234 / 10000;\n  .toFixed(...)`
      // is actually one statement ending at the real ';') are handled because
      // we only stop at ';'.
      return src.slice(src.lastIndexOf("\n", start) + 1, i + 1).trimEnd();
    }
  }
  throw new Error(`Could not find end of const ${name}`);
}

/**
 * Remove a trailing `//` line comment from the LAST line only, and only when
 * it lies outside string literals (URLs like "https://…" contain `//` inside
 * quotes). Inline comments on earlier lines are valid JS and left alone.
 */
function stripTrailingLineComment(src) {
  const lastNl = src.lastIndexOf("\n");
  const head = src.slice(0, lastNl + 1);
  const lastLine = src.slice(lastNl + 1);
  let inStr = null; // "'", '"' or "`"
  for (let i = 0; i < lastLine.length; i++) {
    const c = lastLine[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === inStr) inStr = null;
    } else if (c === "'" || c === '"' || c === "`") {
      inStr = c;
    } else if (c === "/" && lastLine[i + 1] === "/") {
      return head + lastLine.slice(0, i);
    }
  }
  return src;
}

/**
 * Remove trailing whitespace, blank lines, `//` comment lines and
 * `/* ... *\/` comment blocks that sit between two top-level declarations.
 */
function stripTrailingComments(src) {
  let s = src.trimEnd();
  for (;;) {
    if (s.endsWith("*/")) {
      const open = s.lastIndexOf("/*");
      if (open < 0) return s;
      s = s.slice(0, open).trimEnd();
      continue;
    }
    // Whole-line `//` comments at the end (line starts with optional
    // whitespace then //)
    const m = s.match(/\n[ \t]*\/\/[^\n]*$/);
    if (m) {
      s = s.slice(0, m.index).trimEnd();
      continue;
    }
    const trimmed = s.replace(/\n\s*$/, "");
    if (trimmed !== s) {
      s = trimmed;
      continue;
    }
    return s;
  }
}

/** Evaluate a TS/JS literal as JSON-ish data via a sandboxed Function. */
function evalLiteral(name, scope) {
  const body = bodyOf(name);
  const eq = body.indexOf("=");
  let valueSrc = body.slice(eq + 1);
  // Object getters are not JSON-serializable; evaluate them eagerly by
  // instantiating the object and spreading own enumerable properties.
  const hasGetter = /get\s+\w+\s*\(/.test(valueSrc);
  const wrap = (src) => (hasGetter ? `Object.assign({}, ${src})` : `(${src})`);
  const run = (src) => {
    // eslint-disable-next-line no-new-func
    return new Function(
      ...Object.keys(scope),
      `"use strict"; return ${wrap(src)};`,
    )(...Object.values(scope));
  };
  // Cleanup order matters: block comments between declarations, then a
  // trailing line comment on the final line, then the statement `;`.
  valueSrc = stripTrailingComments(valueSrc);
  valueSrc = stripTrailingLineComment(valueSrc).trim();
  if (valueSrc.endsWith(";")) valueSrc = valueSrc.slice(0, -1);
  // Strip TS type assertions like `"wel" as "wel" | "grensgeval"`.
  valueSrc = valueSrc.replace(
    /"([^"]*)"\s+as\s+("[^"]*"(?:\s*\|\s*"[^"]*")*)/g,
    '"$1"',
  );
  try {
    return run(valueSrc);
  } catch (e) {
    throw new Error(`Failed to evaluate ${name}: ${e.message}`);
  }
}

// ---- Which constants go to which JSON file ------------------------------
const FILES = {
  "raads.json": [
    "RAADS_GELADEN",
    "RAADS_P",
    "RAADS_L",
    "RAADS_M",
    "RAADS_T",
    "RAADS_C",
  ],
  "partijen.json": ["PARTIJKLEUR", "ZETELS", "COALITIE"],
  "bomen.json": [
    "BOMEN_TREND",
    "NETTO_TOENAME_2025",
    "NHV_NULPUNT",
    "BOMEN_KAP_2025",
    "BOMEN_TOTAAL_INCL_BOS",
    "INWONERS",
    "KROON_OPP_M2",
    "KROON_OPP_HA",
    "GEMEENTE_OPP_M2",
    "KROON_PCT_GEMEENTE",
    "KROON_BRON",
    "KROON_M2_PER_INWONER",
    "KROON_PER_TYPE",
    "KROON_PER_WIJK",
    "WIJK_INFO",
    "WIJK_INWONERS",
    "GEM_KROON_PER_BOOM",
    "BOMEN_REGISTER",
    "LIVE_SNAPSHOT",
    "KAP_2026_REG",
    "AANPLANT_REG",
    "AANPLANT_5JAAR",
    "ITREE",
    "PARKHAVEN",
    "BOOM_GROEI",
    "MONUMENTAAL",
  ],
  "kaart.json": [
    "WIJK_VIEWBOX",
    "WIJK_LABELS",
    "WIJK_PADEN",
    "WIJK_GEBIED",
    "STADSDEEL_VOLGORDE",
    "STADSDEEL_KLEUR",
    "WIJKEN",
    "WIJK_MIDDEN",
  ],
  "meldingen.json": ["MELDING_LABEL", "MELDING_WIJK", "MELDINGEN"],
  "uitspraken.json": ["UITSPRAKEN"],
  "config.json": [
    "THEME",
    "LAATST_BIJGEWERKT",
    "NHV_BRON",
    "NHV_KAARTVIEWER",
    "BOMENSPOTTER",
    "ONDERWERP_NL",
    "RAADSPERIODES",
    "UITKOMST_FILTERS",
    "ZOEK_SOORT_INFO",
  ],
};

// Constants that stay in TS (derived or code-like):
//   LEDEN, VOORSTELLEN            -> computed from RAADS_* at module load
//   RN_RE                         -> regex literal
//   LIVE_* URLs                   -> build/runtime config, kept in TS
//   STED_WIJKEN, KROON_HA_STED, KROON_KM2_STED, KROON_PCT_STED,
//   STADSDELEN, WIJK_TABEL        -> computed from WIJK_INFO/WIJK_GEBIED + wijkOppHa()
//   MELDING_KLEUR                 -> references THEME

fs.mkdirSync(OUT, { recursive: true });

let totalExtracted = 0;
const scope = {}; // previously evaluated constants, for derived values
for (const [file, names] of Object.entries(FILES)) {
  const obj = {};
  for (const name of names) {
    obj[name] = evalLiteral(name, scope);
    scope[name] = obj[name];
    totalExtracted++;
  }
  const outPath = path.join(OUT, file);
  fs.writeFileSync(outPath, JSON.stringify(obj, null, 1) + "\n");
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `${file.padEnd(18)} ${String(kb).padStart(8)} KB  (${names.length} constants)`,
  );
}

console.log(
  `\nExtracted ${totalExtracted} constants into ${Object.keys(FILES).length} JSON files.`,
);
