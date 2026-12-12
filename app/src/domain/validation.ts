import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import schema from '../../../schemas/snapshot.schema.json';
import { capabilities, type Scenario, type Snapshot } from './model';

const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv, { mode: 'full' });
const structurallyValid = ajv.compile<Snapshot>(schema);
const scenarioShape = ajv.compile(schema.properties.scenarios.items);

function uniqueIds(rows: readonly { id: string }[], name: string) {
  const ids = new Set(rows.map(row => row.id));
  if (ids.size !== rows.length || rows.some(row => !row.id.trim())) {
    throw new Error(`${name}: missing or duplicate identifier`);
  }
  return ids;
}

export function assertScenario(snapshot: Snapshot, scenario: Scenario) {
  if (!scenarioShape(scenario)) {
    throw new Error(`Invalid scenario: ${ajv.errorsText(scenarioShape.errors)}`);
  }
  const edges = new Set(snapshot.edges.map(edge => edge.id));
  const groups = new Set(snapshot.edges.map(edge => edge.risk_group).filter(Boolean));
  const facilities = new Set(snapshot.facilities.map(facility => facility.id));
  const targets = [
    [scenario.closed_edges ?? [], edges], [scenario.closed_risk_groups ?? [], groups],
    [scenario.closed_facilities ?? [], facilities], [Object.keys(scenario.speed_factors ?? {}), groups],
    [Object.keys(scenario.failed_capabilities ?? {}), facilities],
  ] as const;
  for (const [ids, valid] of targets) {
    for (const id of ids) if (!valid.has(id)) throw new Error(`Unknown scenario target: ${id}`);
  }
}

export function validateSnapshot(value: unknown): Snapshot {
  if (!structurallyValid(value)) {
    throw new Error(`Invalid synthetic snapshot: ${ajv.errorsText(structurallyValid.errors)}`);
  }
  const nodes = uniqueIds(value.nodes, 'Road nodes');
  uniqueIds(value.edges, 'Road edges');
  uniqueIds(value.villages, 'Villages');
  const facilities = uniqueIds(value.facilities, 'Facilities');
  uniqueIds(value.candidates ?? [], 'Candidates');
  const scenarios = uniqueIds(value.scenarios ?? [], 'Scenarios');
  if (scenarios.has('baseline')) throw new Error('Scenario ID baseline is reserved');
  for (const { id, x, y } of value.nodes) {
    if ([x, y].some(position => position < 0 || position > 100)) throw new Error(`Invalid schematic coordinate for ${id}`);
  }
  for (const edge of value.edges) {
    if (!nodes.has(edge.from) || !nodes.has(edge.to) || edge.from === edge.to) throw new Error(`Invalid endpoints for edge ${edge.id}`);
    if (!Number.isSafeInteger(edge.seconds * 1000)) throw new Error(`Invalid travel weight for ${edge.id}`);
  }
  for (const entity of [...value.villages, ...value.facilities]) {
    if (!nodes.has(entity.node)) throw new Error(`Missing road node for ${entity.id}`);
  }
  const population = value.villages.reduce((total, village) => total + village.population, 0);
  if (!Number.isSafeInteger(population) || population <= 0) throw new Error('A positive, safe total population is required');
  if (!Number.isFinite(Date.parse(value.as_of))) throw new Error('Invalid snapshot timestamp');
  for (const facility of value.facilities) {
    for (const key of capabilities) {
      const { state, verified_at, source } = facility.capabilities[key];
      if (verified_at && (!Number.isFinite(Date.parse(verified_at)) || Date.parse(verified_at) > Date.parse(value.as_of))) {
        throw new Error(`Invalid or future observation for ${facility.id} / ${key}`);
      }
      if ((state === 'available' || state === 'unavailable') && (!verified_at || !source?.trim())) {
        throw new Error(`Dated provenance required for ${facility.id} / ${key}`);
      }
    }
  }
  const upgraded = new Set<string>();
  for (const candidate of value.candidates ?? []) {
    if (!facilities.has(candidate.facility_id) || upgraded.has(candidate.facility_id)) {
      throw new Error(`Candidate ${candidate.id} needs a distinct facility in the registry`);
    }
    if (!Number.isSafeInteger(candidate.cost_units * 15)) throw new Error(`Invalid cost for ${candidate.id}`);
    upgraded.add(candidate.facility_id);
  }
  for (const scenario of value.scenarios ?? []) assertScenario(value, scenario);
  return value;
}
