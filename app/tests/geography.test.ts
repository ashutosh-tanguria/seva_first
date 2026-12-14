import { readFile } from 'node:fs/promises';
import { describe, expect, test } from 'vitest';
import { geographicPath, metres } from '../src/geography/paths';
import { covers, ghatal, placeName, searchPlaces, validPoint, verifyRegion, type Region } from '../src/geography/region';

const read = async () => (await readFile(new URL('../public' + ghatal.file, import.meta.url))).buffer as ArrayBuffer;

describe('Ghatal regional geography package', () => {
  test('validates the acquired extract with no capability or contact properties', async () => {
    const region = await verifyRegion(await read());
    expect(region.license).toBe('ODbL-1.0');
    expect(region.features.some(f => f.kind === 'road' && f.bridge)).toBe(true);
    expect(region.features.some(f => f.kind === 'river')).toBe(true);
    expect(region.places.find(p => p.name === 'Ghatal Sub Divisional Hospital')).toMatchObject({
      kind: 'hospital', point: [22.6569581, 87.7378364],
    });
    for (const place of region.places) {
      expect(Object.keys(place).sort()).toEqual(['aliases', 'bn', 'id', 'kind', 'name', 'point']);
    }
  });

  test('searches English punctuation variants and Bengali/Hindi place names', async () => {
    const region = await verifyRegion(await read());
    expect(searchPlaces(region.places, 'sub-divisional')).toHaveLength(1);
    const [ghatal] = searchPlaces(region.places, 'ঘাটাল');
    expect(ghatal.kind).toBe('settlement');
    expect(placeName(ghatal, 'bn')).toBe('ঘাটাল');
    expect(placeName(ghatal, 'hi')).toBe('घाटाल');
    expect(searchPlaces(region.places, 'घाटाल')[0].id).toBe(ghatal.id);
    expect(searchPlaces(region.places, 'no match')).toEqual([]);
  });

  test('rejects malformed coordinates and a same-size modified package', async () => {
    for (const point of [[100, 1], [0, 181], [NaN, 0], [0], ['22', '87']]) expect(validPoint(point)).toBe(false);
    expect(validPoint([22.6, 87.7])).toBe(true);
    const bytes = await read();
    new Uint8Array(bytes)[10] ^= 1;
    await expect(verifyRegion(bytes)).rejects.toThrow('checksum');
    await expect(verifyRegion(bytes.slice(1))).rejects.toThrow('size');
  });

  test('computes a nontrivial path on the acquired road topology', async () => {
    const region = await verifyRegion(await read());
    const a = region.places.find(p => p.name === 'Ghatal')!;
    const b = region.places.find(p => p.name === 'Daspur')!;
    const route = geographicPath(region, a.point, b.point);
    expect(route.status).toBe('ok');
    if (route.status !== 'ok') return;
    expect(route.points.length).toBeGreaterThan(20);
    expect(route.points.every(p => covers(region.bounds, p))).toBe(true);
    expect(route.distance).toBeGreaterThan(metres(route.points[0], route.points.at(-1)!));
    expect(route.offsets.every(offset => offset <= 750)).toBe(true);
  });

  test('preserves directed edges and rejects unsnappable or reversed routes', async () => {
    const region: Region = {
      schema: 1, id: 'ghatal', version: 1, license: 'ODbL-1.0', source: '', sourceDate: '', bounds: [22, 87, 23, 88],
      nodes: { '1': [22, 87], '2': [22.01, 87] }, places: [],
      features: [{ id: 'way/1', kind: 'road', road: 'primary', refs: ['1', '2'], direction: -1, bridge: false, modelled: true }],
    };
    expect(geographicPath(region, region.nodes[2], region.nodes[1]).status).toBe('ok');
    expect(geographicPath(region, region.nodes[1], region.nodes[2]).status).toBe('no-path');
    expect(geographicPath(region, [23, 88], region.nodes[2]).status).toBe('no-snap');
  });
});
