import catalog from './ghatal.json';

export type Point = [number, number];
export type Bounds = [number, number, number, number];
export type Place = { id: string; kind: 'settlement' | 'hospital' | 'clinic' | 'doctors'; name: string; bn: string; aliases: string[]; point: Point };
export type Road = { id: string; kind: 'road'; road: string; refs: string[]; direction: -1 | 0 | 1; bridge: boolean; modelled: boolean };
export type Feature = Road | { id: string; kind: 'water' | 'river'; points: Point[] };
export interface Region {
  schema: 1; id: 'ghatal'; version: number; bounds: Bounds; source: string; sourceDate: string; license: 'ODbL-1.0';
  nodes: Record<string, Point>; features: Feature[]; places: Place[];
}

export const ghatal = catalog;
export const regionSlot = 'geography:ghatal';
export function validPoint(value: unknown): value is Point {
  return Array.isArray(value) && value.length === 2
    && value.every(x => typeof x === 'number' && Number.isFinite(x))
    && Math.abs(value[0]) <= 90 && Math.abs(value[1]) <= 180;
}
export function covers([s, w, n, e]: Bounds, [lat, lng]: Point) {
  return lat >= s && lat <= n && lng >= w && lng <= e;
}

export async function verifyRegion(bytes: ArrayBuffer): Promise<Region> {
  if (bytes.byteLength !== ghatal.bytes) throw new Error('Unexpected Ghatal map size.');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map(x => x.toString(16).padStart(2, '0')).join('');
  if (hash !== ghatal.sha256) throw new Error('Ghatal map checksum failed.');
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as Region;
  if (data.schema !== 1 || data.id !== 'ghatal' || data.version !== ghatal.version || data.license !== 'ODbL-1.0'
    || !Number.isFinite(Date.parse(data.sourceDate)) || !validPoint(data.bounds.slice(0, 2))
    || !validPoint(data.bounds.slice(2)) || data.bounds[0] >= data.bounds[2] || data.bounds[1] >= data.bounds[3]
    || !Object.values(data.nodes).every(validPoint)
    || !data.places.every(p => validPoint(p.point) && covers(data.bounds, p.point))
    || !data.features.every(f => f.kind === 'road' ? f.refs.length > 1 && f.refs.every(id => Object.hasOwn(data.nodes, id))
      : f.points.length > 1 && f.points.every(validPoint))) throw new Error('Invalid Ghatal geography.');
  return data;
}

export async function fetchRegion() {
  const response = await fetch(ghatal.file, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Ghatal map could not be downloaded.');
  const bytes = await response.arrayBuffer();
  return { bytes, data: await verifyRegion(bytes) };
}

const localNames: Record<string, string> = { Ghatal: 'ঘাটাল', Daspur: 'দাসপুর' };
export function placeName(place: Place, language: 'en' | 'bn') {
  return language === 'bn' ? place.bn || localNames[place.name] || place.name : place.name;
}

const normalized = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
export function searchPlaces(places: readonly Place[], query: string) {
  const term = normalized(query);
  return places.filter(place => !term || [place.name, placeName(place, 'bn'), ...place.aliases]
    .some(name => normalized(name).includes(term)));
}
