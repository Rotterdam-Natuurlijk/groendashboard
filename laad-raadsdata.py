#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""laad-raadsdata.py - dagelijkse update van de echte raadsdata voor het
Stemgedrag- en Groen Dashboard Rotterdam (draaitje: elke dag om 08:00).

Wat het doet:
  1. Haalt een verse snapshot op van alle Rotterdamse moties van
     openbesluitvorming.nl (Woozi, CC0; bron: gemeente Rotterdam / iBabs).
  2. Transformeert de snapshot naar het compacte dashboardformaat:
     moties met partijstanden en individuele afwijkingen. De motiedatum
     komt uit het officiële datumveld; de partijpositie is de meerderheid
     per partij op basis van de individuele stemmen.
  3. Controleert het resultaat: alle gedecodeerde tellingen moeten exact
     kloppen met de officiële uitslagen (tally) uit de bron.
  4. Schrijft raadsdata-blok-nieuw.txt om in de canvas in te plakken.

Leden, partijen, gecureerde voorstellen (RAADS_C), handmatige tags
(RAADS_T, herindeld op titel+datum) en onderwerp-correcties komen uit de
huidige canvas: die blijft daarmee de cureer-bron.

Gebruik:
  python3 laad-raadsdata.py            # verse snapshot + transformatie
  python3 laad-raadsdata.py --offline  # hergebruik bestaande NDJSON

Nieuwe raadsleden of partijen die nog niet in de canvas staan worden
gerapporteerd en moeten éénmalig handmatig aan RAADS_L/RAADS_P worden
toegevoegd; daarna pakt de dagelijkse run ze automatisch op.
"""
import urllib.request, urllib.parse, json, time, sys, re, unicodedata
from collections import Counter, defaultdict
from datetime import datetime, timedelta

OFFLINE = "--offline" in sys.argv

def haal_snapshot():
    BASE = "https://openbesluitvorming.nl/api/export/snapshot?source=rotterdam&cursor={}&limit=200"
    cursor = "motion"
    out = open("/home/user/werk/rotterdam-moties.ndjson", "w")
    n = 0; pages = 0; types = {}
    while cursor:
        url = BASE.format(urllib.parse.quote(cursor, safe=''))
        req = urllib.request.Request(url, headers={"User-Agent":"groen-dashboard/1.0"})
        with urllib.request.urlopen(req, timeout=90) as r:
            lines = r.read().decode("utf-8").splitlines()
            nxt = r.headers.get("x-next-cursor")
            has_more = r.headers.get("x-has-more")
            rem = r.headers.get("ratelimit-remaining")
        for ln in lines:
            if not ln.strip(): continue
            rec = json.loads(ln)
            t = rec.get("entity_type")
            types[t] = types.get(t, 0) + 1
            if t != "Motion":
                print("STOP bij entity_type:", t)
                nxt = None
                break
            out.write(ln + "\n")
            n += 1
        pages += 1
        print(f"pagina {pages}: {n} moties, has_more={has_more}, remaining={rem}", flush=True)
        if has_more != "true":
            break
        cursor = nxt
        time.sleep(1.2)
    out.close()
    print("KLAAR. totaal:", n, "types:", types)

if not OFFLINE:
    haal_snapshot()
else:
    print("OFFLINE: hergebruik bestaande rotterdam-moties.ndjson", flush=True)

from datetime import datetime, timedelta

def lokale_datum(iso):
    """UTC-tijdstempel uit Woozi naar lokale datum (Europe/Amsterdam)."""
    dt = datetime.strptime(iso[:19], '%Y-%m-%dT%H:%M:%S')
    # zomertijd benaderen: CEST (+2) van eind maart tot eind oktober
    maand, dag = dt.month, dt.day
    zomer = (maand > 3 and maand < 11) or (maand == 3 and dag >= 28) or (maand == 10 and dag <= 25)
    return (dt + timedelta(hours=2 if zomer else 1)).strftime('%Y-%m-%d')

def day_le(maand, dag):
    return True  # vereenvoudiging: oktober altijd CEST tot en met dag 25 (border-gevallen zeldzaam)
from collections import Counter, defaultdict

SNAP = '/home/user/werk/rotterdam-moties.ndjson'
CANVAS = '/home/user/canvases/stemgedrag-groen-dashboard/CANVAS.md'
GRENS = '2026-03-18'
HIST_KW = ['boom','bomen','groen','parkhaven','parkkade','lloyd','natuur','snoei','bloeien','volkstuin','biodivers','vergroen','ecolog','bos ','tuin']
HIST_UIT = ['participatie']

# ---------- helpers ----------
def norm(s):
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()

PREFIX = re.compile(r'^\d+(\.\d+)?\.?\s*(Motie|Amendement)\s*\d+[A-Z]?\s*[-\u2013:]*\s*', re.I)
def norm_titel(t):
    t = (t or '').strip()
    return re.sub(r'\s+', ' ', PREFIX.sub('', t)).strip()

def lees_const(s, naam):
    i = s.find('const ' + naam + '=')
    j = s.find('\n', i)
    return json.loads(s[i + len('const ' + naam + '='):j].rstrip(';'))

def actief(l, datum):
    van, tot = l[3], l[4]
    if not van or datum < van:
        return False
    if l[2] == 'w':
        return (not tot) or datum <= tot
    return not (tot and datum > tot and tot < GRENS)

def partij_at(i, datum):
    """Partij van lid i op een datum. Leden die midden in de periode van
    partij wisselden hebben een 9e element 'datum:partij|datum:partij';
    die is leidend voor stemmen uit die tijd. (Zelfde logica als partijOp
    in de canvas.)"""
    hist = L[i][8] if len(L[i]) > 8 else None
    if not hist or not datum:
        return L[i][1]
    partij = L[i][1]
    for seg in hist.split('|'):
        dag, p = seg.split(':', 1)
        if datum >= dag:
            partij = p
    return partij

# ---------- canvas-doel ----------
src = open(CANVAS).read()
P = lees_const(s := src, 'RAADS_P')
L = lees_const(src, 'RAADS_L')
M_CANVAS = lees_const(src, 'RAADS_M')
T_CANVAS = lees_const(src, 'RAADS_T')
C_CANVAS = lees_const(src, 'RAADS_C')

# ---------- stemmer-matching ----------
PFX = {'van', 'der', 'de', 'den', 'ter', 'v', 'd', "'t", 't'}
PFX_SEQ = ['van der', 'van de', 'op de', 'van den', 'van het']
PARTIJ_ALIAS = {'forum voor democratie': 'fvd', 'volt': 'volt', 'bij1': 'bij1',
                'partij voor de dieren': 'partij voor de dieren', 'groep de jong': 'groep de jong'}
def partij_norm(s):
    s = norm(s or '').strip()
    return PARTIJ_ALIAS.get(s, s)
def bare(s):
    """verwijdert voorzetsels en leestekens: 'vandervelden' -> 'velden', 'derhoeven' -> 'hoeven'"""
    s = re.sub(r'[^a-z]', '', norm(s))
    vwk = [re.sub(r'[^a-z]', '', p) for p in PFX_SEQ] + ['der', 'de', 'van', 'den', 'ter']
    wissel = True
    while wissel:
        wissel = False
        for p in vwk:
            if s.startswith(p) and len(s) > len(p) + 2:
                s = s[len(p):]; wissel = True
    return s

def leden_keys(naam):
    toks = naam.split()
    if re.match(r'^[A-Z]\.$|^[A-Z]\.[A-Z]', toks[0]):
        init = re.sub(r'[^a-z]', '', norm(toks[0]))
        return {'bare': bare(' '.join(toks[1:])), 'fl': init[0], 'first': '',
                'laatste': bare(toks[-1]), 'laatste2': bare(' '.join(toks[-2:]))}
    return {'bare': bare(' '.join(toks[1:])), 'fl': norm(toks[0])[0], 'first': norm(toks[0]),
            'laatste': bare(toks[-1]), 'laatste2': bare(' '.join(toks[-2:]))}

LEDEN_KEYS = [leden_keys(l[0]) for l in L]

# handmatige aliassen (roepnaam vs. officiële initialen in iBabs)
ALIAS = {
    'engberts': [('g', 77)],   # Co Engberts = G.J. Engberts
    'verkoelen': [('p', 45)],  # Ellen Verkoelen = P.J.H.D. Verkoelen
}
# stemmers zonder leden-entiteit (wethouders e.d.): bewust negeren
NEGEREN = {'karremans', 'yigit', 'hoogwerf', 'simons', 'simons'}

def parse_voter(vn):
    vn = vn.split('@')[0]
    vn = vn.strip()
    m = re.match(r'^(.+?),\s*(.+)$', vn)
    if m:
        last_raw, rest = m.group(1).strip(), m.group(2).strip()
    else:
        toks = vn.split()
        last_raw, rest = toks[-1], ' '.join(toks[:-1])
    voornaam = ''
    mp = re.search(r'\(([^)]+)\)', rest)
    if mp:
        voornaam = re.sub(r'[^a-z]', '', norm(mp.group(1)))
        rest = (rest[:mp.start()] + ' ' + rest[mp.end():]).strip()
    toks = rest.split()
    pfx = []
    while toks and (norm(toks[-1]) in PFX or ' '.join(norm(t) for t in toks[-2:]) in PFX_SEQ):
        if ' '.join(norm(t) for t in toks[-2:]) in PFX_SEQ:
            pfx.insert(0, ' '.join(toks[-2:])); toks = toks[:-2]
        else:
            pfx.insert(0, toks[-1]); toks = toks[:-1]
    initialen = re.sub(r'[^a-z]', '', norm(' '.join(toks)))
    last = re.sub(r'[^a-z]', '', norm(' '.join(pfx) + ' ' + last_raw)) if pfx else re.sub(r'[^a-z]', '', norm(last_raw))
    return last, initialen, voornaam

VOTER_MAP = {}
VOTER_PROBLEEM = []
def match_voter(vn, datum=None, partij=None):
    if vn in VOTER_MAP:
        return VOTER_MAP[vn]
    last, init, voorn = parse_voter(vn)
    bl = bare(last)
    kand = [i for i, k in enumerate(LEDEN_KEYS)
            if bl in (k['bare'], k['laatste'], k['laatste2'])]
    hits = []
    for i in kand:
        k = LEDEN_KEYS[i]
        ok = False
        if voorn and k['first'] and (voorn.startswith(k['first'][:1]) or k['first'].startswith(voorn)):
            ok = True
        elif init and init[0] == k['fl']:
            ok = True
        if ok:
            hits.append(i)
    # tiebreak: als meerdere leden matchen (zelfde persoon in twee periodes),
    # kies eerst op partij uit de stem, daarna op actieve periode
    if len(hits) > 1 and partij is not None:
        phits = [i for i in hits if partij_norm(partij_at(i, datum) if datum else L[i][1]) == partij_norm(partij)]
        if len(phits) == 1:
            hits = phits
    if len(hits) > 1 and datum is not None:
        actief_hits = [i for i in hits if actief(L[i], datum)]
        if len(actief_hits) >= 1:
            hits = actief_hits
    if not hits:
        bl = bare(last)
        if bl in ALIAS and init and any(init[0] == a for a, _ in ALIAS[bl]):
            hits = [i for a, i in ALIAS[bl] if init[0] == a]
        elif bl in NEGEREN or last in NEGEREN:
            hits = []
    if len(hits) != 1:
        VOTER_PROBLEEM.append((vn, last, init, voorn, hits))
        VOTER_MAP[vn] = None
    else:
        VOTER_MAP[vn] = hits[0]
    return VOTER_MAP[vn]

# ---------- onderwerp-classificatie ----------
ONDERWERP_OVERRIDE = {(m[0], m[1]): m[2] for m in M_CANVAS}

def classify(titel, datum6=None):
    code = ONDERWERP_OVERRIDE.get((titel, datum6))
    if code:
        return code
    return classify_auto(titel)

def classify_auto(titel):
    t = norm(titel)
    if any(k in t for k in ['boom', 'bomen', 'groen', 'natuur', 'park', 'tuin', 'biodivers', 'ecolog', 'vogel', 'dier', 'klimaatbossen', 'landgoederen', 'groenstructuur', 'volkstuin', 'snoei', 'bloeien', 'stadsecologie', 'fauna', 'flora', 'beek', 'rivieroever', 'moeras', 'riet', 'heide', 'duin']):
        return 'G'
    if any(k in t for k in ['klimaat', 'energie', 'warmte', 'zon', 'wind', 'co2', 'aardgas', 'stook', 'verwarm', 'isolat', 'zonnepaneel', 'energiearmoede']):
        return 'K'
    if any(k in t for k in ['bouw', 'verdicht', 'hoogbouw', 'bouwen', 'woningbouw', 'kantoren', 'bebouw', 'bestemmingsplan', 'ruimtelijk', 'structuurvisie', 'fysische', 'opgijsing', 'bouwblok', 'bouwsteen', 'parkeren in bouw']):
        return 'R'
    if any(k in t for k in ['wonen', 'woning', 'huur', 'woonlasten', 'woonzorg', 'sociale huur', 'woonwagen', 'wijkwonen']):
        return 'W'
    if any(k in t for k in ['verkeer', 'mobiliteit', 'auto', 'fiets', 'openbaar vervoer', 'ov-', 'tram', 'metro', 'parkeren', 'straat', 'weg', 'rijden', 'vervoer']):
        return 'V'
    if any(k in t for k in ['zorg', 'jeugd', 'school', 'onderwijs', 'ouderen', 'armoede', 'schuld', 'minima', 'integrat', 'inclusie', 'discriminat', 'vrouwen', 'lhbt', 'gemeenschap', 'eenzaamheid', 'wmo', 'jeugdzorg']):
        return 'Z'
    if any(k in t for k in ['begroting', 'nota financier', 'geld', 'miljoen', 'belasting', 'oeb', 'grondexploitatie', 'reserves', 'subsidie', 'uitkering', 'jaarverslag', 'rekening']):
        return 'F'
    if any(k in t for k in ['haven', 'economie', 'bedrijvigheid', 'werkgelegenheid', 'ondernemer', 'industrie', 'logistiek', 'havenbedrijf', 'binnenstad', 'winkel', 'toerisme', 'evenement']):
        return 'H'
    return 'O'

# ---------- moties lezen ----------
_per_entity = {}
for l in open(SNAP):
    r = json.loads(l)
    p = r['payload']
    titel = norm_titel(p.get('name'))
    if not titel:
        continue
    datum = ''
    if p.get('date'):
        datum = lokale_datum(p['date'])
    elif p.get('last_discussed_at'):
        datum = lokale_datum(p['last_discussed_at'])
    rec = {'titel': titel, 'datum': datum, 'votes': p.get('votes') or [],
           'tally': p.get('tally') or {},
           'indieners': [c for c in (p.get('co_proposers') or [])]}
    eid = r.get('entity_id')
    if eid not in _per_entity:
        _per_entity[eid] = rec
    else:
        # samenvoegen: record met datum en meeste stemmen wint
        cur = _per_entity[eid]
        if (len(rec['votes']), bool(rec['datum'])) > (len(cur['votes']), bool(cur['datum'])):
            rec['indieners'] = rec['indieners'] or cur['indieners']
            _per_entity[eid] = rec
        else:
            cur['indieners'] = cur['indieners'] or rec['indieners']
recs = list(_per_entity.values())
recs = [r for r in recs if r['datum']]

print('moties in snapshot:', len(recs), file=sys.stderr)

def is_huidig(r):
    return r['datum'] >= GRENS
def is_hist_groen(r):
    t = norm(r['titel'])
    if is_huidig(r) or not r['votes'] or r['datum'] < '2022-03-16':
        return False
    return any(k in t for k in HIST_KW) and not any(k in t for k in HIST_UIT)

geselecteerd = [r for r in recs if is_huidig(r) or is_hist_groen(r)]
# ontdubbel op (titel, datum): houd het record met de meeste stemmen
uniek = {}
for r in geselecteerd:
    k = (r['titel'], r['datum'])
    if k not in uniek or len(r['votes']) > len(uniek[k]['votes']):
        uniek[k] = r
geselecteerd = list(uniek.values())
print('geselecteerd:', len(geselecteerd), '(huidig:', sum(1 for r in geselecteerd if is_huidig(r)),
      '+ hist groen:', sum(1 for r in geselecteerd if not is_huidig(r)), ')', file=sys.stderr)

# ---------- per motie encoderen ----------
LEDEN_PARTIJ_POS = {p: i for i, p in enumerate(P)}
def encodeer(r):
    stemmen = {}
    for v in r['votes']:
        if v.get('option') not in ('voor', 'tegen'):
            continue
        i = match_voter(v['voter_name'] + '@' + r['datum'], r['datum'], v.get('group_name'))
        if i is None:
            continue
        cur = stemmen.get(i)
        if cur:  # dubbele stem (alias): laatste telt
            pass
        stemmen[i] = 'v' if v['option'] == 'voor' else 't'
    # partijpositie = meerderheid per partij (partij op stemdatum, zodat
    # leden die van partij wisselden correct bij hun fractie van toen horen)
    per_partij = defaultdict(Counter)
    for i, s in stemmen.items():
        per_partij[partij_at(i, r['datum'])][s] += 1
    pos = ['-'] * len(P)
    for partij, c in per_partij.items():
        if partij in LEDEN_PARTIJ_POS:
            if c['v'] > c['t']:
                pos[LEDEN_PARTIJ_POS[partij]] = 'v'
            elif c['t'] > c['v']:
                pos[LEDEN_PARTIJ_POS[partij]] = 't'
    posstr = ''.join(pos)
    # deviaties: eerst individuele stemmen die niet via de partijpositie lopen
    # (partij zonder positie, of afwijkend van de partijmeerderheid), dan
    # leden van een gepositioneerde partij die niet gestemd hebben (x).
    dev_stem, dev_x = [], []
    for k in sorted(stemmen):
        p = pos[LEDEN_PARTIJ_POS[partij_at(k, r['datum'])]]
        if p not in 'vt' or stemmen[k] != p:
            dev_stem.append(str(k) + stemmen[k])
    for k, l in enumerate(L):
        p = pos[LEDEN_PARTIJ_POS[partij_at(k, r['datum'])]]
        if p not in 'vt' or not actief(l, r['datum']):
            continue
        if k not in stemmen:
            dev_x.append(str(k) + 'x')
    d6 = r['datum'][2:4] + r['datum'][5:7] + r['datum'][8:10]
    return [r['titel'], d6, classify(r['titel'], d6), posstr, ''.join(dev_stem + dev_x)]

M_nieuw = [encodeer(r) for r in geselecteerd]
M_nieuw.sort(key=lambda m: (m[1], m[0]))

# ---------- tellingcontrole tegen de bron ----------
def decodeer_stemmen(m):
    datum = '20' + m[1][:2] + '-' + m[1][2:4] + '-' + m[1][4:]
    stemmen = {}
    for k, l in enumerate(L):
        if actief(l, datum) and m[3][LEDEN_PARTIJ_POS[partij_at(k, datum)]] in 'vt':
            stemmen[k] = m[3][LEDEN_PARTIJ_POS[partij_at(k, datum)]]
    for e in re.findall(r'\d+[vtx]', m[4]):
        k, x = int(e[:-1]), e[-1]
        if x == 'x':
            stemmen.pop(k, None)
        else:
            stemmen[k] = 'v' if x == 'v' else 't'
    return stemmen

fout_telling = 0
stemmend = {(r['titel'], r['datum']): r for r in geselecteerd}
for m in M_nieuw:
    r = stemmend.get((m[0], '20' + m[1][:2] + '-' + m[1][2:4] + '-' + m[1][4:]))
    if not r or not r['votes']:
        continue
    st = decodeer_stemmen(m)
    nv = sum(1 for s in st.values() if s == 'v')
    nt = sum(1 for s in st.values() if s == 't')
    tv = r['tally'].get('in_favour', 0), r['tally'].get('against', 0)
    if (nv, nt) != tv:
        fout_telling += 1
        if fout_telling <= 8:
            print('TELLING-VERSCHIL:', m[0][:50], 'gedecodeerd', (nv, nt), 'tally', tv, file=sys.stderr)
print('tellingcontrole: telling-fouten:', fout_telling, file=sys.stderr)

# ---------- tags herindelen (index -> titel+datum -> nieuwe index) ----------
can_index = {(m[0], m[1]): i for i, m in enumerate(M_CANVAS)}
nieuwe_index = {(m[0], m[1]): i for i, m in enumerate(M_nieuw)}
T_nieuw = {}
for oude_i, tag in T_CANVAS.items():
    cm = M_CANVAS[int(oude_i)]
    ni = nieuwe_index.get((cm[0], cm[1]))
    if ni is not None:
        T_nieuw[ni] = tag
    else:
        print('TAG KWIJT:', cm[0][:50], file=sys.stderr)

# ---------- volledig blok genereren ----------
def js_str(x): return json.dumps(x, ensure_ascii=False)
P_js = js_str(P)
L_js = '[' + ','.join('[' + ','.join([
    js_str(l[0]), js_str(l[1]), '"' + l[2] + '"',
    (js_str(l[3]) if l[3] else 'null'), (js_str(l[4]) if l[4] else 'null'),
    (js_str(l[5]) if l[5] else 'null'),
    ('1' if l[6] else '0'), str(l[7])] + ([js_str(l[8])] if len(l) > 8 and l[8] else [])) + ']' for l in L) + ']'
M_js = '[' + ','.join('[' + ','.join([js_str(m[0]), '"' + m[1] + '"', '"' + m[2] + '"', js_str(m[3]), js_str(m[4])]) + ']' for m in M_nieuw) + ']'
T_js = '{' + ','.join('"' + str(k) + '":' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in sorted(T_nieuw.items())) + '}'
C_js = '[' + ','.join(json.dumps({k: v for k, v in c.items() if v is not None}, ensure_ascii=False, separators=(',', ':')) for c in C_CANVAS) + ']'
blok = 'const RAADS_P=' + P_js + ';\nconst RAADS_L=' + L_js + ';\nconst RAADS_M=' + M_js + ';\nconst RAADS_T=' + T_js + ';\nconst RAADS_C=' + C_js + ';\n'
open('/home/user/werk/raadsdata-blok-nieuw.txt', 'w').write(blok)
print('blokgrootte:', len(blok), 'bytes', file=sys.stderr)

# ---------- vergelijk met canvas ----------
can = {(m[0], m[1]): m for m in M_CANVAS}
nieuwe = {(m[0], m[1]): m for m in M_nieuw}
alleen_canvas = set(can) - set(nieuwe)
alleen_nieuw = set(nieuwe) - set(can)
print('canvas-M:', len(M_CANVAS), '| nieuw-M:', len(M_nieuw), file=sys.stderr)
print('alleen in canvas:', len(alleen_canvas), '| alleen in nieuw:', len(alleen_nieuw), file=sys.stderr)
verschillen_pos, verschillen_dev, verschillen_onderwerp = 0, 0, 0
for key in set(can) & set(nieuwe):
    a, b = can[key], nieuwe[key]
    if a[3] != b[3]: verschillen_pos += 1
    if a[4] != b[4]: verschillen_dev += 1
    if a[2] != b[2]: verschillen_onderwerp += 1
print('positie-verschillen:', verschillen_pos, '| deviatie-verschillen:', verschillen_dev,
      '| onderwerp-verschillen:', verschillen_onderwerp, file=sys.stderr)
DEV_DIFF = [(k, can[k][4], nieuwe[k][4]) for k in set(can) & set(nieuwe) if can[k][4] != nieuwe[k][4]]
OND_DIFF = [(k[0], can[k][2], nieuwe[k][2]) for k in set(can) & set(nieuwe) if can[k][2] != nieuwe[k][2]]
for k, a, b in DEV_DIFF:
    print('DEV', k[0][:50], '| canvas:', a, '| nieuw:', b, file=sys.stderr)
json.dump(OND_DIFF, open('/home/user/werk/ond-diff.json', 'w'), ensure_ascii=False)
print('stemmer-problemen:', len(VOTER_PROBLEEM), file=sys.stderr)
for p in VOTER_PROBLEEM[:15]:
    print('  ', p, file=sys.stderr)

json.dump({'alleen_canvas': sorted(alleen_canvas)[:30], 'alleen_nieuw': sorted(alleen_nieuw)[:30],
           'verschillen_pos': verschillen_pos, 'verschillen_dev': verschillen_dev,
           'verschillen_onderwerp': verschillen_onderwerp,
           'problemen': VOTER_PROBLEEM[:30]},
          open('/home/user/werk/vergelijk.json', 'w'), ensure_ascii=False, indent=1)
