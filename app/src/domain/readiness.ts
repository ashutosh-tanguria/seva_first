import {
  capabilities, tiers, type EffectiveState, type Eligibility, type Facility, type FacilityStates,
  type Scenario, type Snapshot, type Tier, type Verification, type Capability,
} from './model';

export function effective(record: Verification, asOf: string, ttl: number): EffectiveState {
  if (record.state === 'unknown' || record.state === 'conflicting') return record.state;
  if (!record.verified_at || !record.source?.trim()) return 'unknown';
  const age = Date.parse(asOf) - Date.parse(record.verified_at);
  if (!Number.isFinite(age) || age < 0) throw new Error('Invalid or future verification date');
  return age > ttl * 86_400_000 ? 'stale' : record.state;
}

export function facilityStates(snapshot: Snapshot, facility: Facility, scenario: Scenario, upgrades: readonly Capability[]): FacilityStates {
  const closed = scenario.closed_facilities?.includes(facility.id);
  const failures = Object.hasOwn(scenario.failed_capabilities ?? {}, facility.id)
    ? scenario.failed_capabilities![facility.id] : [];
  return Object.fromEntries(capabilities.map(key => {
    if (closed || failures.includes(key)) return [key, 'unavailable'];
    if (upgrades.includes(key)) return [key, 'available'];
    return [key, effective(facility.capabilities[key], snapshot.as_of, snapshot.freshness_days[key])];
  })) as FacilityStates;
}

export function eligibility(states: FacilityStates, tier: Tier): Eligibility {
  const required = tiers[tier].map(key => states[key]);
  if (required.includes('unavailable')) return 'ineligible';
  return required.every(state => state === 'available') ? 'confirmed' : 'uncertain';
}
