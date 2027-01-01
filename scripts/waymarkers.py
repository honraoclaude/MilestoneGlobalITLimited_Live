"""Builds lib/geo/waymarkers.json and public/map/lights.bin from the four national heritage lists.

Usage: python3 -I scripts/waymarkers.py FOLDER   (needs pyproj). FOLDER holds four downloads, all Open Government Licence:
  lb.csv      https://files.planning.data.gov.uk/dataset/listed-building.csv  (Historic England)
  wales.json  datamap.gov.wales WFS, inspire-wg:Cadw_ListedBuildings, as GeoJSON in EPSG:4326, names like %mile% or %guide%
  can*.json   inspire.hes.scot, CANMORE/Canmore_Points query on SITETYPE for milestones, mileposts, mileplates and guide posts, outSR 4326
  nil.json    admin.opendatani.gov.uk, listed-buildings-northern-ireland, GeoJSON (Irish Grid)
"""
import csv, glob, json, math, os, re, struct, sys
from collections import Counter
from pyproj import Transformer

src, root = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORD = r'(?:mile ?-?(?:stone|post|plate|marker)|way ?marker|guide ?-?(?:stone|post)|finger ?-?post)s?'
NOT_ONE = re.compile(WORD + r"'?s?,? (house|cottages?|farm\w*|inn|barn|lodge|public|hotel|hill|lane|close|stables|terrace|villa|green|grange|garage)\b", re.I)
SMALL = {'of', 'to', 'at', 'on', 'the', 'and', 'in', 'by', 'near', 'with', 'from', 'for', 'a', 'an', 'about', 'approximately', 'circa', 'opposite', 'outside', 'metres', 'yards', 'miles', 'mile', 'north', 'south', 'east', 'west', 'side', 'junction', 'road', 'corner', 'entrance', 'adjacent', 'number', 'set', 'into', 'wall', 'front', 'is', 'kilometres', 'approx', 'between', 'just', 'opp', 'end', 'grid', 'reference', 'its', 'verge', 'kerb'}

def is_marker(name):
    if not re.search(WORD, name, re.I): return False
    if re.search(r'canal', name, re.I) and not re.search(r'cottage|house|bridge over', name, re.I): return True
    if re.match(r'\W*(?:\w+ ){0,3}' + WORD, name, re.I) and not NOT_ONE.match(name): return not NOT_ONE.search(name.split(',')[0]) or bool(re.match(WORD + ' (at|near|outside|opposite|by|on|to|in|\\d)', name, re.I))
    return False

def tidy(name):
    """Plain sentence case without map references, which mean nothing to most visitors."""
    n = re.sub(r'\s+', ' ', re.sub(r'\(not included\)', '', name, flags=re.I)).strip()
    n = re.sub(r',?\s*\(?(?:\b(?:at|ngr|grid ref(?:erence)?|os|map ref)\b[ .:]*)*\b(?:[HJNOSTU][A-Z] ?\d[\d/ ]{3,}\d|[HJNOSTU][A-Z]\d{2,}/\d+|\d{3,5}[ /]\d{3,5})\)?', '', n, flags=re.I)
    n = re.sub(r'\b(at )?(NGR|OS)\b\s*$', '', n, flags=re.I).strip(' ,.-')
    if n.upper() == n:
        words = []
        for i, w in enumerate(n.split(' ')):
            bare = re.sub(r'\W', '', w).lower()
            if re.search(r'\d', w): words.append(re.sub(r'(?<=\d)(M|KM|YDS)\b', lambda m: m[0].lower(), w))
            elif bare in ('ne', 'nw', 'se', 'sw'): words.append(w.upper())
            elif i and bare in ('yds', 'm', 'km', 'approx'): words.append(w.lower())
            elif i and (bare in SMALL or re.fullmatch(r'(north|south)-?(east|west)?', bare) or re.fullmatch(WORD, bare)): words.append(w.lower())
            else: words.append(re.sub(r"(^|[-( ])(\w)", lambda m: m[1] + m[2].upper(), w.lower()))
        n = ' '.join(words)
    return re.sub(r'\b(Mile)(stone|post)\b', lambda m: m[0], n) or 'Milestone'

R = 6371 * 0.9996
def project(lat, lon):
    la, dl = math.radians(lat), math.radians(lon + 2)
    return R * math.atanh(math.cos(la) * math.sin(dl)), R * (math.atan2(math.tan(la), math.cos(dl)) - math.radians(49))

out, left = [], []
def add(kind, lat, lon, url, name, **more):
    x, y = project(lat, lon)
    out.append({'x': round(x, 3), 'y': round(y, 3), 'kind': kind, 'url': url, 'name': name, **{k: v for k, v in more.items() if v}})
year = lambda iso: iso[:4] if re.match(r'\d{4}', iso or '') else None

for r in csv.DictReader(open(f'{src}/lb.csv')):
    if r['end-date'] or not r['point']: continue
    if is_marker(r['name']):
        lon, lat = map(float, re.findall(r'-?[\d.]+', r['point']))
        add('england', lat, lon, r['documentation-url'], tidy(r['name']), listed=year(r['start-date']))
    elif re.search(WORD, r['name'], re.I): left.append(r['name'])
for f in json.load(open(f'{src}/wales.json'))['features']:
    p = f['properties']
    if is_marker(p['Name']):
        lon, lat = f['geometry']['coordinates'][0]
        add('wales', lat, lon, p['Report'], tidy(p['Name']), listed=year(p['DesignationDate']))
    elif re.search(WORD, p['Name'], re.I): left.append(p['Name'])
for path in glob.glob(f'{src}/can*.json'):
    for f in json.load(open(path))['features']:
        a = f['attributes']
        when = re.search(r'(?:MILE\w+|GUIDE POST)[^(]*\((?:LATE |EARLY )?(\d+)(ST|ND|RD|TH) CENTURY\)', a['SITETYPE'])
        if 'ROMAN' in a['SITETYPE'] or a['ACCURACY'].endswith(('100m', '1km')): continue
        g = f['geometry']; lon, lat = g['points'][0] if 'points' in g else (g['x'], g['y'])
        add('scotland', lat, lon, a['URL'], f"Milestone, {tidy(a['NMRSNAME'])}", date=when and f'{when[1]}{when[2].lower()} century')
irish = Transformer.from_crs('EPSG:29902', 'EPSG:4326', always_xy=True)
pc = {}
for f in json.load(open(f'{src}/nil.json'))['features']:
    if not (f['geometry'] and f['geometry']['coordinates']): continue
    p = f['properties']; lon, lat = irish.transform(*f['geometry']['coordinates'])
    if re.search('mile ?(stone|post)', f"{p['CurrentUse']} {p['FormerUse']}", re.I):
        add('northern-ireland', lat, lon, 'https://www.communities-ni.gov.uk/services/buildings-database', tidy(', '.join(s.strip(' ,') for s in re.split(r'[\r\n]+', p['Address'])[:3])), date=(p['Date_Const'] or '').strip() or None)
    for sector in re.findall(r'\b(BT\d{1,2} ?\d)[A-Z]{2}\b', p['Address'] or ''): pc.setdefault(re.sub(r'(\d)$', r' \1', sector.replace(' ', '')), []).append((lat, lon, p))

# Northern Irish postcode areas: averaged from the addresses in the same open list, because the
# national postcode directory needs a paid licence for commercial use of BT postcodes.
geo = json.load(open(f'{root}/lib/geo/sectors.json'))
geo['sectors'] = {k: v for k, v in geo['sectors'].items() if not k.startswith('BT')}
TOWNS = 'Belfast|Derry|Londonderry|Lisburn|Newry|Armagh|Bangor|Craigavon|Lurgan|Portadown|Ballymena|Newtownabbey|Carrickfergus|Coleraine|Omagh|Larne|Banbridge|Enniskillen|Strabane|Limavady|Cookstown|Dungannon|Ballymoney|Magherafelt|Downpatrick|Newtownards|Holywood|Antrim|Ballyclare|Ballycastle|Portrush|Portstewart|Ballynahinch|Crumlin|Dromore|Hillsborough|Newcastle|Castlederg|Clogher|Augher|Fivemiletown|Aughnacloy|Caledon|Maghera|Bushmills'.split('|')
import statistics
def entry(rows):
    c = Counter(t for _, _, p in rows for t in TOWNS if re.search(rf'\b(?<!Co )(?<!Co\. )(?<!County ){t}\b', (p['Address'] or '').replace('\n', ' '), re.I))
    t = c.most_common(1)[0][0] if c else None
    if t and t not in geo['towns']: geo['towns'].append(t)
    return [round(statistics.median(r[0] for r in rows), 3), round(statistics.median(r[1] for r in rows), 3), geo['towns'].index(t) if t else -1]
for k, rows in pc.items(): geo['sectors'][k] = entry(rows)
for d in {k.split(' ')[0] for k in pc}: geo['sectors'][d] = entry([r for k, rows in pc.items() if k.startswith(d + ' ') for r in rows])
json.dump(geo, open(f'{root}/lib/geo/sectors.json', 'w'), ensure_ascii=False, separators=(',', ':'))

out.sort(key=lambda m: (m['y'], m['x']))
json.dump(out, open(f'{root}/lib/geo/waymarkers.json', 'w'), ensure_ascii=False, separators=(',', ':'))
with open(f'{root}/public/map/lights.bin', 'wb') as f:
    for m in out: f.write(struct.pack('<HH', round((m['x'] + 440) * 80), round(m['y'] * 40)))
print(len(out), Counter(m['kind'] for m in out), 'left out', len(left), 'BT areas', len(pc))
if '-v' in sys.argv: print('\n'.join(left[::6])); import random; random.seed(3); print('\n'.join(m['kind'] + ' | ' + m['name'] + ' | ' + str(m.get('listed') or m.get('date')) for m in random.sample(out, 45)))
