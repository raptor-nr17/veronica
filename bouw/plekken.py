# Tweede uittreksel uit een OpenStreetMap-bestand: voorzieningen, vaste snelheidscamera's, fietsknooppunten en fietsroutes, haltes en lijnen.
# De gegevens zijn van de bijdragers van OpenStreetMap en vallen onder de Open Database License (ODbL).
import sys, os, json, gzip
import osmium
BRON, UIT = sys.argv[1], sys.argv[2]
os.makedirs(UIT, exist_ok=True)
SOORT = [('supermarkt', 'shop', ('supermarket', 'convenience')), ('tankstation', 'amenity', ('fuel',)), ('eten', 'amenity', ('restaurant', 'cafe', 'fast_food', 'ice_cream', 'pub')),
         ('toilet', 'amenity', ('toilets',)), ('kringloop', 'shop', ('second_hand', 'charity')), ('aed', 'emergency', ('defibrillator',)), ('speeltuin', 'leisure', ('playground',)),
         ('visstek', 'leisure', ('fishing',)), ('water', 'amenity', ('drinking_water',)), ('laden', 'amenity', ('charging_station',)), ('fietsmaker', 'shop', ('bicycle',)), ('apotheek', 'amenity', ('pharmacy',)),
         ('pomp', 'amenity', ('bicycle_repair_station', 'compressed_air'))]
MEE = ('name', 'access', 'opening_hours', 'fee', 'brand', 'indoor', 'location', 'defibrillator:location', 'cuisine', 'wheelchair', 'changing_table', 'min_age', 'max_age', 'seasonal', 'bottle', 'disused', 'start_date', 'check_date')
HALTE = ('name', 'ref', 'ref:IFOPT', 'highway', 'railway', 'public_transport', 'bus', 'train', 'ferry', 'operator', 'network', 'disused', 'local_ref', 'direction', 'cxx:code', 'towards')
LIJN = ('type', 'route', 'name', 'ref', 'from', 'to', 'via', 'operator', 'network', 'colour', 'public_transport:version', 'state', 'roundtrip', 'opening_hours', 'service', 'duration', 'cycle_network', 'network:type')
def soort(t):
    for s, k, w in SOORT:
        if t.get(k) in w: return s
    return None
def kies(t, lijst): return {k: t.get(k) for k in lijst if t.get(k)}
def x(v): return round(v * 1e6)
def open_(naam): return gzip.open(UIT + '/' + naam + '.ndjson.gz', 'wt', encoding='utf8', compresslevel=9)
def schrijf(f, o): f.write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n')
lijnen, wegen, knopen, camera, vlak = [], set(), set(), [], {}
class Rel(osmium.SimpleHandler):
    def relation(self, r):
        t = r.tags; leden = [[m.type, m.ref, m.role] for m in r.members]
        if t.get('type') == 'route' and t.get('route') in ('bus', 'train', 'light_rail', 'ferry', 'bicycle'):
            lijnen.append({'id': r.id, 't': kies(t, LIJN), 'leden': leden})
            wegen.update(m[1] for m in leden if m[0] == 'w'); knopen.update(m[1] for m in leden if m[0] == 'n')
        elif t.get('type') == 'enforcement':
            camera.append({'id': r.id, 't': kies(t, ('enforcement', 'maxspeed', 'name', 'note')), 'leden': leden}); knopen.update(m[1] for m in leden if m[0] == 'n'); wegen.update(m[1] for m in leden if m[0] == 'w')
        elif t.get('type') == 'multipolygon' and soort(t):
            for m in r.members:
                if m.type == 'w' and m.role in ('outer', ''): vlak[m.ref] = [soort(t), kies(t, MEE), r.id]; break
Rel().apply_file(BRON)
tel = {}
def tik(k): tel[k] = tel.get(k, 0) + 1
fv, fh, fk, fw, fc = open_('voorzieningen'), open_('haltes'), open_('fietsknopen'), open_('lijnwegen'), open_('camera')
class Alles(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if not n.location.valid(): return
        p = {'id': n.id, 'x': x(n.location.lon), 'y': x(n.location.lat)}
        if len(t):
            s = soort(t)
            if s: tik('v:' + s); schrijf(fv, {**p, 's': s, 't': kies(t, MEE)})
            if t.get('highway') == 'speed_camera': tik('camera'); schrijf(fc, {**p, 't': kies(t, ('maxspeed', 'direction', 'name', 'check_date'))})
            if t.get('rcn_ref'): tik('fietsknoop'); schrijf(fk, {**p, 'nr': t.get('rcn_ref')})
        if n.id in knopen or t.get('highway') == 'bus_stop' or t.get('railway') in ('station', 'halt') or t.get('public_transport') in ('platform', 'stop_position', 'station'):
            tik('halte'); schrijf(fh, {**p, 't': kies(t, HALTE)})
    def way(self, w):
        t = w.tags; s = soort(t); v = vlak.get(w.id); nodig = w.id in wegen; halte = t.get('public_transport') in ('platform', 'station') or t.get('railway') == 'platform' or t.get('highway') == 'bus_stop'
        if not (s or v or nodig or halte): return
        c = [[n.ref, x(n.location.lon), x(n.location.lat)] for n in w.nodes if n.location.valid()]
        if not c: return
        mx, my = [(min(a[i] for a in c) + max(a[i] for a in c)) // 2 for i in (1, 2)]
        if s or v:
            o = {'id': -w.id, 'x': mx, 'y': my, 's': s or v[0], 't': kies(t, MEE) if s else v[1]}; tik('v:' + o['s']); schrijf(fv, o)
        if halte: tik('perron'); schrijf(fh, {'id': -w.id, 'x': mx, 'y': my, 't': kies(t, HALTE)})
        if nodig and len(c) > 1: tik('lijnweg'); schrijf(fw, {'id': w.id, 'n': c})
Alles().apply_file(BRON, locations=True)
for f in (fv, fh, fk, fw, fc): f.close()
json.dump({'lijnen': lijnen, 'camera': camera}, gzip.open(UIT + '/lijnen.json.gz', 'wt', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
for l in lijnen: tik('lijn:' + str(l['t'].get('route')))
h = osmium.io.Reader(BRON, osmium.osm.osm_entity_bits.NOTHING).header()
json.dump({'bron': 'OpenStreetMap', 'licentie': 'ODbL 1.0', 'stand': h.get('osmosis_replication_timestamp'), 'tellingen': tel}, open(UIT + '/over-plekken.json', 'w'), indent=1)
print(tel)
