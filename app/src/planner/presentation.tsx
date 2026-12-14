import type { AccessStatus, Capability, EffectiveState, Tier } from '../domain/model';

export const number = new Intl.NumberFormat('en-IN');
export const percent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 });
export const date = new Intl.DateTimeFormat('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const minutes = (seconds: number) => `${Number((seconds / 60).toFixed(1))} min`;
export const tierLabels: Record<Tier, string> = { asv: 'Antivenom', advanced: 'Ventilation', renal: 'Dialysis' };
export const tierDefaults: Record<Tier, number> = { asv: 30, advanced: 60, renal: 60 };
export const capabilityLabels: Record<Capability, string> = {
  antivenom: 'Antivenom', ventilation: 'Functional ventilation', dialysis: 'Dialysis', trained_staff: 'Trained staff',
  emergency_24h: '24-hour emergency service', oxygen: 'Oxygen', airway_support: 'Airway support', power: 'Power',
  receiving: 'Receiving capacity', ambulance: 'Ambulance',
};
export const statusLabels: Record<AccessStatus, string> = {
  confirmed_within: 'Confirmed within limit', uncertain_within: 'Uncertain within limit',
  no_confirmed_within: 'Outside confirmed coverage', no_road_route: 'No road route', no_facility_records: 'No facility records',
};
export const stateLabels: Record<EffectiveState, string> = {
  available: 'Recorded available', unavailable: 'Recorded unavailable', unknown: 'Unknown', stale: 'Stale', conflicting: 'Conflicting',
};

const icons = {
  logo: 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8 M12 3v5 M9.5 5.5h5',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
  facilities: 'M4 21V7l8-4 8 4v14z M9 11h6 M12 8v6 M9 21v-3h6v3',
  villages: 'M3 11l6-5 6 5v8H3z M15 12l3-3 3 3v7h-3 M7 19v-4h4v4',
  scenarios: 'M12 22V4m0 10l-6-6m6 6l6-6 M3 10V5h5m8 0h5v5 M9 7l3-3 3 3',
  optimize: 'M3 6h18 M3 12h18 M3 18h18 M8 4v4 M16 10v4 M11 16v4',
  reports: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 16v2 M12 13v5 M15 11v7',
  offline: 'M3 9a15 15 0 0118 0 M6 13a10 10 0 0112 0 M9 17a5 5 0 016 0 M12 21h.01',
  lock: 'M6 10h12v11H6z M8 10V7a4 4 0 118 0v3 M12 14v3',
  compass: 'M12 2l5 17-5-3-5 3z M12 2v14',
  reset: 'M4 11a8 8 0 111 6 M4 5v6h6',
  plus: 'M5 12h14 M12 5v14',
  minus: 'M5 12h14',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  search: 'M16 16l5 5 M18 11a7 7 0 11-14 0 7 7 0 0114 0z',
  info: 'M12 11v5 M12 8h.01 M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  download: 'M12 3v12 M8 11l4 4 4-4 M4 16v4h16v-4',
  layers: 'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  locate: 'M12 3v3m0 12v3m-9-9h3m12 0h3M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M12 12h.01',
  phone: 'M4 4h5l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v5h-3C10 20 4 14 4 7z',
  home: 'M3 10l9-7 9 7v10h-6v-6H9v6H3z',
  close: 'M6 6l12 12 M18 6L6 18',
};
export type IconName = keyof typeof icons;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export function scenarioLabel(id: string) {
  if (id === 'baseline') return 'Baseline';
  if (id === 'custom') return 'Custom disruption';
  return id.replaceAll('-', ' ').replace(/(^|\s)\S/g, match => match.toUpperCase());
}
