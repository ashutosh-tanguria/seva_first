import type { ValidateFunction } from 'ajv';
import type { Scenario, Snapshot } from './model';
import type { Manifest } from '../offline/package';

export const snapshotShape: ValidateFunction<Snapshot>;
export const scenarioShape: ValidateFunction<Scenario>;
export const manifestShape: ValidateFunction<Manifest>;
