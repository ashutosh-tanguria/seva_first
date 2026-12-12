import { describe, expect, it } from 'vitest';
import update from '../../fixtures/updates/atlas-45-v2.json';
import { datasets } from '../src/datasets';
import { validateSnapshot } from '../src/domain/validation';

describe('Schematic dataset validation', () => {
  it.each(datasets)('loads $label with a matching fixture manifest', ({ snapshot }) => {
    expect(validateSnapshot(snapshot)).toBe(snapshot);
  });
  it('validates the supplied update without pooling it with other fixtures', () => {
    expect(validateSnapshot(update).dataset_id).toBe('atlas-45');
  });
  it('rejects duplicate IDs and invalid coordinates', () => {
    const { snapshot } = datasets[0];
    expect(() => validateSnapshot({ ...snapshot, nodes: [...snapshot.nodes, snapshot.nodes[0]] })).toThrow(/duplicate/);
    expect(() => validateSnapshot({ ...snapshot, nodes: [{ ...snapshot.nodes[0], x: 101 }, ...snapshot.nodes.slice(1)] })).toThrow(/coordinate/);
  });
  it('rejects invalid weights, road references and population', () => {
    const { snapshot } = datasets[0];
    for (const change of [{ seconds: -1 }, { seconds: NaN }, { from: 'missing' }]) {
      expect(() => validateSnapshot({ ...snapshot, edges: [{ ...snapshot.edges[0], ...change }] })).toThrow(/seconds|endpoints/);
    }
    expect(() => validateSnapshot({ ...snapshot, villages: [{ ...snapshot.villages[0], population: -1 }] })).toThrow(/population/);
  });
  it('rejects synthetic phone numbers and missing dated provenance', () => {
    const { snapshot } = datasets[0];
    const facility = snapshot.facilities[0];
    expect(() => validateSnapshot({ ...snapshot, facilities: [{ ...facility, contact: '000' }] })).toThrow(/contact/);
    const capabilities = { ...facility.capabilities, antivenom: { state: 'available', source: ' ', verified_at: null } };
    expect(() => validateSnapshot({ ...snapshot, facilities: [{ ...facility, capabilities }], candidates: [], scenarios: [] })).toThrow(/provenance/);
  });
});
