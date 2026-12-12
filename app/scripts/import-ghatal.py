#!/usr/bin/env python3
"""Build the allow-listed ODbL Ghatal geography package from a bounded Overpass response."""
import argparse
from collections import Counter
from datetime import datetime
from hashlib import sha256
import json
import math
from pathlib import Path
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen

BBOX = (22.605, 87.635, 22.735, 87.785)
ROADS = ("trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street")
FACILITIES = ("hospital", "clinic", "doctors")
SERVICES = (
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
)
QUERY = f"""[out:json][timeout:22][bbox:{",".join(map(str, BBOX))}];
(way["highway"~"^({'|'.join(ROADS)})$"];way["waterway"~"^(river|canal)$"];
nwr["natural"="water"];node["place"~"^(town|village|hamlet|suburb)$"]["name"];
nwr["amenity"~"^({'|'.join(FACILITIES)})$"]["name"];);out geom;"""
ROOT = Path(__file__).resolve().parents[1]


def point(element):
    lat, lon = element['lat'], element['lon']
    if not (isinstance(lat, (int, float)) and isinstance(lon, (int, float))
            and math.isfinite(lat) and math.isfinite(lon) and -90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("Invalid coordinate in Overpass response.")
    return [round(lat, 7), round(lon, 7)]


def within(p, padding=0):
    s, w, n, e = BBOX
    return s - padding <= p[0] <= n + padding and w - padding <= p[1] <= e + padding


def clean(value):
    return " ".join(value.split())[:140] if isinstance(value, str) else ""


def pack(source, endpoint, version):
    if source.get('remark'):
        raise ValueError(source['remark'])
    stamp = source['osm3s']['timestamp_osm_base']
    datetime.fromisoformat(stamp.replace('Z', '+00:00'))
    places, features, nodes = [], [], {}
    for row in source['elements']:
        tags = row.get('tags', {})
        osm_type, osm_id = row['type'], row['id']
        if not isinstance(osm_id, int) or osm_id < 1:
            raise ValueError("Invalid OSM identifier.")
        key = f"{osm_type}/{osm_id}"
        coords = [point(p) for p in row.get('geometry', []) if p is not None]
        name = clean(tags.get('name'))
        road, water = tags.get('highway'), tags.get('waterway')
        if osm_type == 'way' and road in ROADS:
            refs = [str(n) for n in row['nodes']]
            if len(refs) != len(coords) or len(coords) < 2:
                raise ValueError(f"Incomplete road geometry for {key}.")
            direction = tags.get('oneway')
            direction = -1 if direction == '-1' else 1 if direction in ('yes', '1', 'true') or (
                tags.get('junction') == 'roundabout' and direction != 'no') else 0
            vehicle = tags.get('motorcar', tags.get('motor_vehicle', tags.get('vehicle', tags.get('access'))))
            modelled = vehicle not in ('no', 'private', 'destination', 'delivery', 'customers', 'agricultural', 'forestry')
            for ref, coord in zip(refs, coords):
                if ref in nodes and nodes[ref] != coord:
                    raise ValueError(f"Inconsistent node {ref}.")
                nodes[ref] = coord
            features.append(dict(id=key, kind='road', road=road, refs=refs, direction=direction,
                                 bridge=tags.get('bridge') not in (None, 'no'), modelled=modelled))
        elif osm_type == 'way' and len(coords) > 1 and (water in ('river', 'canal') or tags.get('natural') == 'water'):
            kind = 'water' if coords[0] == coords[-1] and tags.get('natural') == 'water' else 'river'
            features.append(dict(id=key, kind=kind, points=coords))
        if name and (tags.get('place') in ('town', 'village', 'hamlet', 'suburb') or tags.get('amenity') in FACILITIES):
            if osm_type == 'node':
                position = point(row)
            elif coords:
                position = [round(sum(p[i] for p in coords) / len(coords), 7) for i in range(2)]
            else:
                continue
            if within(position):
                places.append(dict(id=key, name=name, bn=clean(tags.get('name:bn')), aliases=sorted(set(
                    n for k in ('name:en', 'alt_name', 'loc_name', 'short_name') if (n := clean(tags.get(k))) and n != name)),
                    kind=tags.get('amenity', 'settlement'), point=position))
    if not any(f['kind'] == 'road' for f in features) or not any(p['kind'] == 'settlement' for p in places):
        raise ValueError("The extract is incomplete. The published package was preserved.")
    return dict(schema=1, id='ghatal', version=version, bounds=BBOX, source=endpoint, sourceDate=stamp,
                license='ODbL-1.0', nodes=nodes, features=sorted(features, key=lambda f: f['id']),
                places=sorted(places, key=lambda p: p['id']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw', type=Path, help='Read a previously downloaded response.')
    parser.add_argument('--endpoint', choices=SERVICES, default=SERVICES[0])
    parser.add_argument('--version', type=int, required=True)
    args = parser.parse_args()
    if not 1 <= args.version <= 999:
        parser.error('version must be in 1..999')
    if args.raw:
        source = json.loads(args.raw.read_bytes())
    else:
        req = Request(f"{args.endpoint}?{urlencode({'data': QUERY})}",
                      headers={'User-Agent': 'ReadinessAtlas/1.0 (github.com/ashutosh-tanguria/seva_first)'})
        with urlopen(req, timeout=50) as response:
            source = json.loads(response.read(8_000_001))
    data = pack(source, args.endpoint, args.version)
    content = (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    folder = ROOT / 'public' / 'regions'
    folder.mkdir(exist_ok=True)
    filename = f"ghatal-v{args.version}.json"
    target = folder / filename
    if target.exists() and target.read_bytes() != content:
        raise ValueError(f"{filename} is immutable. Use a new version.")
    target.write_bytes(content)
    catalog = dict(file=f"/regions/{filename}", sha256=sha256(content).hexdigest(), bytes=len(content), version=args.version)
    (ROOT / 'src' / 'geography' / 'ghatal.json').write_text(json.dumps(catalog, indent=2) + '\n')
    print(f"{filename} · {len(content):,} bytes · {dict(Counter(f['kind'] for f in data['features']))} · "
          f"{dict(Counter(p['kind'] for p in data['places']))} · source {data['sourceDate']}")


if __name__ == '__main__':
    main()
