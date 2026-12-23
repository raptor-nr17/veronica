# Maakt een klein uittreksel uit een OpenStreetMap-bestand: wegen en paden, wandelroutes, en water, bos en natuur.
# De gegevens zijn van de bijdragers van OpenStreetMap en vallen onder de Open Database License (ODbL).
import sys, os, json, gzip
import osmium
BRON, UIT = sys.argv[1], sys.argv[2]
os.makedirs(UIT, exist_ok=True)
WEG = ('highway', 'name', 'name:nl', 'name:fy', 'surface', 'smoothness', 'tracktype', 'access', 'foot', 'bicycle', 'vehicle', 'motor_vehicle', 'maxspeed',
       'sidewalk', 'sidewalk:left', 'sidewalk:right', 'sidewalk:both', 'footway', 'service', 'bridge', 'tunnel', 'ford', 'width', 'oneway:foot',
       'trail_visibility', 'sac_scale', 'lit', 'embankment', 'man_made', 'dog', 'opening_hours', 'seasonal', 'winter_service', 'cycleway', 'incline', 'layer', 'ref', 'route', 'motorroad', 'wheelchair', 'operator')
NATUUR = {'natural': {'water', 'wood', 'beach', 'heath', 'wetland', 'scrub', 'grassland', 'dune', 'sand', 'coastline', 'tree_row', 'reedbed'},
          'landuse': {'forest', 'meadow', 'farmland', 'residential', 'industrial', 'commercial', 'retail', 'farmyard', 'cemetery', 'recreation_ground'},
          'leisure': {'nature_reserve', 'park', 'garden', 'marina'},
          'waterway': {'river', 'canal', 'ditch', 'drain', 'stream', 'dock'},
          'man_made': {'dyke', 'embankment', 'pier', 'breakwater'},
          'boundary': {'protected_area', 'national_park'}}
def nat(t):
    for k, v in NATUUR.items():
        if t.get(k) in v: return [k, t.get(k)]
    return None
def coords(w):
    uit = []
    for n in w.nodes:
        if not n.location.valid(): return None
        uit.append([n.ref, round(n.location.lon * 1e6), round(n.location.lat * 1e6)])
    return uit
routes, leden, vlakleden = [], set(), {}
class Rel(osmium.SimpleHandler):
    def relation(self, r):
        t = r.tags
        if t.get('type') == 'route' and t.get('route') in ('hiking', 'foot', 'walking'):
            m = [x.ref for x in r.members if x.type == 'w']
            routes.append({'id': r.id, 'soort': t.get('route'), 'netwerk': t.get('network'), 'naam': t.get('name'), 'ref': t.get('ref'), 'staat': t.get('state'), 'van': t.get('operator'), 'kleur': t.get('osmc:symbol'), 'wegen': m})
            leden.update(m)
        elif t.get('type') in ('multipolygon', 'boundary'):
            n = nat(t)
            if n:
                for x in r.members:
                    if x.type == 'w' and x.role in ('outer', ''): vlakleden.setdefault(x.ref, []).append([n[0], n[1], t.get('name'), r.id])
Rel().apply_file(BRON)
tel = {'wegen': 0, 'natuur': 0, 'punten': 0}
fw = gzip.open(UIT + '/wegen.ndjson.gz', 'wt', encoding='utf8', compresslevel=9)
fn = gzip.open(UIT + '/natuur.ndjson.gz', 'wt', encoding='utf8', compresslevel=9)
fp = gzip.open(UIT + '/punten.ndjson.gz', 'wt', encoding='utf8', compresslevel=9)
def schrijf(f, o): f.write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n')
class Alles(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if not len(t): return
        k = {}
        for s in ('barrier', 'rwn_ref', 'lwn_ref', 'highway', 'railway', 'tourism', 'information', 'amenity', 'access', 'foot', 'locked', 'name', 'historic', 'man_made'):
            if t.get(s): k[s] = t.get(s)
        nodig = 'barrier' in k or 'rwn_ref' in k or 'lwn_ref' in k or k.get('highway') == 'crossing' or k.get('railway') in ('crossing', 'level_crossing') or k.get('tourism') in ('viewpoint', 'picnic_site', 'attraction', 'artwork') or k.get('amenity') in ('bench', 'shelter', 'ferry_terminal') or 'historic' in k or k.get('man_made') in ('windmill', 'lighthouse')
        if nodig and n.location.valid():
            tel['punten'] += 1; schrijf(fp, {'id': n.id, 'x': round(n.location.lon * 1e6), 'y': round(n.location.lat * 1e6), 't': k})
    def way(self, w):
        t = w.tags
        if t.get('highway') or w.id in leden or t.get('route') == 'ferry' or t.get('railway') == 'platform' or t.get('man_made') == 'pier':
            c = coords(w)
            if c and len(c) > 1:
                tel['wegen'] += 1; schrijf(fw, {'id': w.id, 't': {k: t.get(k) for k in WEG if t.get(k)}, 'n': c})
        n = nat(t); extra = vlakleden.get(w.id)
        if n or extra or t.get('railway') in ('rail', 'light_rail'):
            c = coords(w)
            if c and len(c) > 1:
                tel['natuur'] += 1
                schrijf(fn, {'id': w.id, 's': n or (['railway', 'rail'] if t.get('railway') else None), 'v': extra, 'naam': t.get('name'), 'dicht': w.is_closed(), 'n': [[a[1], a[2]] for a in c]})
Alles().apply_file(BRON, locations=True)
for f in (fw, fn, fp): f.close()
json.dump(routes, gzip.open(UIT + '/routes.json.gz', 'wt', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
h = osmium.io.Reader(BRON, osmium.osm.osm_entity_bits.NOTHING).header()
json.dump({'bron': 'OpenStreetMap, via Geofabrik', 'licentie': 'ODbL 1.0', 'stand': h.get('osmosis_replication_timestamp'), 'tellingen': tel, 'routes': len(routes)}, open(UIT + '/over.json', 'w'), indent=1)
print(tel, len(routes))
