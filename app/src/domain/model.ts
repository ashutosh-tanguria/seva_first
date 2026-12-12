export const capabilities = [
  'antivenom', 'ventilation', 'dialysis', 'trained_staff', 'emergency_24h',
  'oxygen', 'airway_support', 'power', 'receiving', 'ambulance',
] as const;

export type Capability = typeof capabilities[number];
export type RecordedState = 'available' | 'unavailable' | 'unknown' | 'conflicting';
export type EffectiveState = RecordedState | 'stale';
export type Eligibility = 'confirmed' | 'uncertain' | 'ineligible';
export interface Verification {
  readonly state: RecordedState;
  readonly verified_at: string | null;
  readonly source: string | null;
}
export interface RoadNode { readonly id: string; readonly x: number; readonly y: number }
export interface RoadEdge {
  readonly id: string; readonly from: string; readonly to: string;
  readonly seconds: number; readonly risk_group: string;
}
export interface Village {
  readonly id: string; readonly name: string; readonly node: string;
  readonly population: number; readonly priority_group: boolean;
}
export interface Facility {
  readonly id: string; readonly name: string; readonly node: string;
  readonly type: string; readonly contact: null;
  readonly capabilities: Readonly<Record<Capability, Verification>>;
}
export interface Scenario {
  readonly id: string;
  readonly closed_edges?: readonly string[];
  readonly closed_risk_groups?: readonly string[];
  readonly closed_facilities?: readonly string[];
  readonly failed_capabilities?: Readonly<Record<string, readonly Capability[]>>;
  readonly speed_factors?: Readonly<Record<string, number>>;
}
export interface Candidate {
  readonly id: string; readonly facility_id: string;
  readonly cost_units: number; readonly feasible: boolean;
  readonly upgrades: readonly Capability[];
}
export interface Snapshot {
  readonly schema_version: 1;
  readonly dataset_id: string;
  readonly mode: 'synthetic';
  readonly coordinate_system: 'schematic_xy';
  readonly as_of: string;
  readonly description: string;
  readonly freshness_days: Readonly<Record<Capability, number>>;
  readonly nodes: readonly RoadNode[];
  readonly edges: readonly RoadEdge[];
  readonly villages: readonly Village[];
  readonly facilities: readonly Facility[];
  readonly candidates?: readonly Candidate[];
  readonly scenarios?: readonly Scenario[];
}
export interface DatasetVersion {
  readonly snapshot: Snapshot;
  readonly version: number;
  readonly digest?: string;
  readonly source?: 'bundled fixture' | 'publisher package' | 'local synthetic publication';
}

const core = ['antivenom', 'trained_staff', 'emergency_24h', 'oxygen', 'airway_support', 'power', 'receiving'] as const;
export const tiers = {
  asv: core,
  advanced: [...core, 'ventilation'],
  renal: [...core, 'dialysis'],
} as const;
export type Tier = keyof typeof tiers;
export const statuses = [
  'confirmed_within', 'uncertain_within', 'no_confirmed_within', 'no_road_route', 'no_facility_records',
] as const;
export type AccessStatus = typeof statuses[number];
export type FacilityStates = Readonly<Record<Capability, EffectiveState>>;
export interface Path {
  readonly seconds: number; readonly edge_ids: readonly string[]; readonly node_ids: readonly string[];
}
export interface FacilityRoute extends Path {
  readonly facility_id: string; readonly eligibility: Eligibility;
}
export interface AccessRow {
  readonly village_id: string; readonly population: number; readonly priority_group: boolean;
  readonly status: AccessStatus; readonly reason: string;
  readonly nearest_confirmed: FacilityRoute | null; readonly nearest_potential: FacilityRoute | null;
  readonly confirmed_alternatives: readonly FacilityRoute[];
  readonly reachable_facilities: number;
  readonly routes: readonly FacilityRoute[];
}
export interface Accessibility {
  readonly dataset_id: string; readonly as_of: string; readonly tier: Tier;
  readonly threshold_minutes: number; readonly scenario_id: string;
  readonly selected_candidates: readonly string[];
  readonly total_population: number; readonly total_villages: number;
  readonly confirmed_population: number; readonly potential_population: number;
  readonly population_without_confirmed_coverage: number;
  readonly counts_by_status: Readonly<Partial<Record<AccessStatus, number>>>;
  readonly population_by_status: Readonly<Partial<Record<AccessStatus, number>>>;
  readonly priority_population: number; readonly priority_covered: number;
  readonly facility_effective_states: Readonly<Record<string, FacilityStates>>;
  readonly rows: readonly AccessRow[];
}

export const baseline: Scenario = Object.freeze({ id: 'baseline' });
