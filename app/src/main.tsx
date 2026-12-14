import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { datasets } from './datasets';
import { baseline, type AccessStatus, type Scenario, type Tier } from './domain/model';
import type { OptimizationResult } from './domain/optimization';
import type { ReportJob } from './domain/planner.worker';
import { eligibility } from './domain/readiness';
import { Inspector, type Report } from './planner/Inspector';
import { OptimizationPanel } from './planner/OptimizationPanel';
import { initialView, MapLegend, RoadMap, type Selection } from './planner/RoadMap';
import { ScenarioLab } from './planner/ScenarioLab';
import { ReportPanel } from './planner/ReportPanel';
import { date, Icon, number, percent, scenarioLabel, statusLabels, tierDefaults, tierLabels } from './planner/presentation';
import { usePlannerJob } from './usePlannerJob';
import { useOffline } from './offline/useOffline';
import { useConnection } from './offline/connection';
import { OfflinePage } from './offline/OfflinePage';
import { Evidence } from './planner/Evidence';
import { RegistryEditor } from './planner/RegistryEditor';
import type { Installed } from './offline/store';
import '@fontsource-variable/dm-sans/wght.css';
import './styles.css';

const Community = lazy(() => import('./community/Community').then(module => ({ default: module.Community })));
const Geography = lazy(() => import('./geography/GeoWorkspace').then(module => ({ default: module.GeoWorkspace })));

const tabs = {
  geography: 'Ghatal geography', map: 'Coverage map', facilities: 'Facilities', villages: 'Villages', scenarios: 'Scenario lab',
  optimize: 'Optimizer', reports: 'Reports',
} as const;
type Tab = keyof typeof tabs;
type SelectedTab = 'map' | 'facilities' | 'villages' | 'scenarios';
function initialTab(): Tab {
  const match = location.hash.slice(1);
  if (match === 'coverage') return 'map';
  if (Object.hasOwn(tabs, match)) return match as Tab;
  return location.pathname === '/planner' ? 'geography' : 'map';
}
type Dataset = (typeof datasets)[number];
const noUpgrades: readonly string[] = [];

function App() {
  const [index, setIndex] = useState(0);
  const [tab, updateTab] = useState<Tab>(initialTab);
  function setTab(next: Tab) {
    updateTab(next);
    history.replaceState(null, '', '#' + (next === 'map' ? 'coverage' : next));
    window.scrollTo(0, 0);
  }
  const offline = useOffline();
  const connection = useConnection(offline.recover);
  const seed = datasets[index];
  const item = offline.packages[seed.snapshot.dataset_id];
  const pack = item?.active;
  const dataset: Dataset = pack ? { label: seed.label, version: pack.manifest.version, snapshot: pack.snapshot,
    digest: pack.manifest.entries[0].sha256, source: item.usingLocal ? 'local synthetic publication' : 'publisher package' } : seed;
  if (location.pathname === '/community' || location.pathname === '/field') return <Suspense fallback={
    <main className="utility-content" role="status"><p className="small">Synthetic demonstration</p>
      <h1>Readiness Atlas</h1><p>Known or suspected snakebite requires urgent medical assessment. Seek help without waiting for the app.</p>
      <a href="tel:112">India emergency number · 112</a></main>}>
    <Community offline={offline} connection={connection} field={location.pathname === '/field'} />
  </Suspense>;
  if (location.pathname === '/evidence') return <Evidence />;
  if (location.pathname === '/offline') return <OfflinePage offline={offline} connection={connection} />;
  return <>
    <a className="skip" href={tab === 'geography' ? '#main' : '#planning-model'}>Skip to planner</a>
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/planner">
          <span className="brand-mark"><Icon name="logo" size={24} /></span>
          <span><strong>Readiness Atlas</strong><small>Snakebite referral planning</small></span>
        </a>
        <div className="nav-section">
          <span className="nav-caption">WORKSPACE</span>
          <nav aria-label="Planning workspace">
            {(Object.entries(tabs) as [Tab, string][]).map(([id, label]) =>
              <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                <Icon name={id === 'geography' ? 'compass' : id} /><span>{label}</span>{tab === id && <i aria-hidden="true" />}
              </button>)}
          </nav>
        </div>
        <div className="workspace-links">
          <a href="/community"><Icon name="villages" size={16} />Community</a>
          <a href="/field"><Icon name="reports" size={16} />Field tools</a>
          <a href="/offline"><Icon name="offline" size={16} />Offline packages</a>
          <a href="/evidence"><Icon name="info" size={16} />Sources and limits</a>
        </div>
        <div className="release-note"><Icon name="lock" size={16} /><div><strong>Clinical distribution locked</strong><br />Local exhibition build</div></div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span className="environment"><Icon name="map" size={16} /> Government planning <span>/</span> <strong>{tabs[tab]}</strong></span>
          <span className="topbar-right">
            <a href="/offline" className="build-state connection-link"><Icon name="offline" size={15} /> {connection.label}</a>
            <span className="synthetic"><i /> Synthetic demonstration</span>
          </span>
        </header>
        {tab === 'geography' && <main id="main" className="content geographic-content" tabIndex={-1}>
          <div className="geo-planner-heading"><div><div className="eyebrow">Proposed pilot area · Paschim Medinipur</div>
            <h1>Geographic overview</h1></div>
            <button className="button subtle" onClick={() => setTab('map')}><Icon name="layers" /> Open coverage model</button>
          </div>
          <Suspense fallback={<p role="status">Opening Ghatal geography…</p>}><Geography language="en" mode="planner" /></Suspense>
          <footer className="workspace-foot"><Icon name="lock" size={15} /> Clinical distribution locked · Operational readiness data pending.</footer>
        </main>}
        <div hidden={tab === 'geography'}>
        <Workspace key={`${dataset.snapshot.dataset_id}:${pack?.manifest.entries[0].sha256 ?? 'bundled'}`} dataset={dataset} index={index} setIndex={setIndex} tab={tab === 'geography' ? 'map' : tab} setTab={setTab} installed={item} notify={offline.notify} active={tab !== 'geography'} />
        </div>
      </div>
    </div>
  </>;
}

function Stats({ report, facilities }: { report: Report | null; facilities: number }) {
  const result = report?.current;
  const stale = report ? Object.values(report.base.facility_effective_states).flatMap(fields => Object.values(fields)).filter(state => state === 'stale').length : 0;
  const uncertainOnly = result ? result.potential_population - result.confirmed_population : 0;
  return <>
    <div className="metrics" aria-label="Coverage indicators">
      <div className="metric confirmed-metric"><span>Confirmed coverage</span>
        <strong>{result ? percent.format(result.confirmed_population / result.total_population) : '—'}</strong>
        <small>{result ? `${number.format(result.confirmed_population)} residents · ${result.counts_by_status.confirmed_within ?? 0} villages` : 'Calculating'}</small></div>
      <div className="metric gap-metric"><span>Outside confirmed coverage</span>
        <strong>{result ? number.format(result.population_without_confirmed_coverage) : '—'}</strong>
        <small>{result ? `${result.total_villages - (result.counts_by_status.confirmed_within ?? 0)} villages without confirmed access` : 'Calculating'}</small></div>
      <div className="metric uncertain-metric"><span>Uncertain within limit</span>
        <strong>{result ? number.format(uncertainOnly) : '—'}</strong>
        <small>{result ? `${result.counts_by_status.uncertain_within ?? 0} villages · ${result.counts_by_status.no_road_route ?? 0} with no road route` : 'Calculating'}</small></div>
      <div className="metric"><span>Synthetic population</span>
        <strong>{result ? number.format(result.total_population) : '—'}</strong>
        <small>{result ? `${result.total_villages} villages · ${facilities} facilities · ${stale} stale records` : 'Calculating'}</small></div>
    </div>
    {result && <p className="small coverage-summary">
      In plain words: <strong>{number.format(result.confirmed_population)}</strong> of {number.format(result.total_population)} synthetic residents
      have a modelled road route within {result.threshold_minutes} min to a facility with dated, confirmed {tierLabels[result.tier].toLowerCase()} readiness.
      {uncertainOnly > 0 && ` Another ${number.format(uncertainOnly)} residents can reach a facility whose readiness is unknown, stale, or conflicting — not confirmed ready.`}
    </p>}
  </>;
}

function Workspace({ dataset, index, setIndex, tab, setTab, installed, notify, active }: {
  dataset: Dataset; index: number; setIndex: (index: number) => void; tab: Tab; setTab: (tab: Tab) => void; installed?: Installed; notify: () => Promise<void>; active: boolean;
}) {
  const { snapshot, version } = dataset;
  const [tier, setTier] = useState<Tier>('asv');
  const [limit, setLimit] = useState(30);
  const [limitInput, setLimitInput] = useState('30');
  const [scenario, setScenario] = useState<Scenario>(baseline);
  const [optimization, setOptimization] = useState<Extract<OptimizationResult, { status: 'optimal' }>>();
  const [upgrades, setUpgrades] = useState<readonly string[]>([]);
  const [selections, setSelections] = useState<Partial<Record<SelectedTab, Selection>>>({});
  const [preview, setPreview] = useState(false);
  const area = tab === 'facilities' || tab === 'villages' || tab === 'scenarios' ? tab : 'map';
  const selection: Selection = selections[area] ?? (area === 'facilities'
    ? { kind: 'facility', id: snapshot.facilities[0]?.id ?? '' } : { kind: 'village', id: snapshot.villages[0].id });
  const [routes, setRoutes] = useState<Partial<Record<SelectedTab, string>>>({});
  const routeId = routes[area];
  const setRouteId = (id: string | undefined) => setRoutes(current => ({ ...current, [area]: id }));
  const [view, setView] = useState<'map' | 'list'>('map');
  const [mapViewport, setMapViewport] = useState(initialView);
  const [scenarioViewport, setScenarioViewport] = useState(initialView);
  const [showRoads, setShowRoads] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const analysisScenario = tab === 'scenarios' || tab === 'optimize' || tab === 'reports' || (tab === 'map' && preview) ? scenario : baseline;
  const analysisUpgrades = tab === 'reports' || (tab === 'map' && preview) ? upgrades : noUpgrades;
  const hypothetical = analysisScenario.id !== 'baseline' || analysisUpgrades.length > 0;
  const job = useMemo<ReportJob>(() => ({
    type: 'report', snapshot, tier, threshold: limit, scenario: analysisScenario, selected: analysisUpgrades,
  }), [snapshot, tier, limit, analysisScenario, analysisUpgrades]);
  const reply = usePlannerJob(active ? job : null);
  const report = reply?.type === 'report' ? reply.value : null;
  const editedFacility = tab === 'facilities' && selections.facilities && selection.kind === 'facility'
    ? snapshot.facilities.find(facility => facility.id === selection.id) : undefined;
  const activeRow = selection.kind === 'village' ? report?.current.rows.find(row => row.village_id === selection.id) : undefined;
  const route = activeRow?.routes.find(item => item.facility_id === routeId && item.eligibility !== 'ineligible')
    ?? activeRow?.nearest_confirmed ?? activeRow?.nearest_potential ?? undefined;

  function changeLimit(value: number) {
    setLimit(value);
    setOptimization(undefined);
    setLimitInput(String(value));
  }
  function submitLimit(event: FormEvent) {
    event.preventDefault();
    const value = Number(limitInput);
    if (Number.isInteger(value) && value >= 1 && value <= 240) changeLimit(value);
  }
  function select(value: Selection) {
    setSelections(current => ({ ...current, [area]: value }));
    setRouteId(undefined);
  }
  function selectScenario(value: Scenario) {
    setScenario(value);
    setPreview(false);
    setUpgrades([]);
    setOptimization(undefined);
    setRouteId(undefined);
  }

  return <main id="planning-model" tabIndex={-1} className={`content planner-${tab}`}>
    <div className="page-title">
      <div><span className="eyebrow"><span className="signal-dot" /> {hypothetical ? 'Hypothetical planning' : 'Baseline analysis'}</span>
        <h1>{tab === 'map' ? 'Referral readiness map' : tab === 'optimize' ? 'Optimization studio' : tabs[tab]}</h1>
        <p>Snapshot {snapshot.dataset_id} · v{version} <span>·</span> As of {date.format(new Date(snapshot.as_of))} (UTC) · {dataset.source}</p></div>
      <label className="dataset-field">Dataset<select aria-label="Dataset" value={index} onChange={event => setIndex(Number(event.target.value))}>
        {datasets.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>
    </div>

    {tab !== 'facilities' && <div className="filter-bar">
      <div className="tier-control"><span className="eyebrow">Capability layer</span>
        <div className="segmented" aria-label="Capability layer">
          {(Object.keys(tierLabels) as Tier[]).map(key => <button key={key} aria-pressed={tier === key} onClick={() => {
            if (tier !== key) { setTier(key); changeLimit(tierDefaults[key]); setRouteId(undefined); }
          }}>{tierLabels[key]}</button>)}
        </div>
      </div>
      <form className="limit-control" onSubmit={submitLimit}>
        <span className="eyebrow">Planning threshold</span>
        <div>
          <div className="segmented limits">
            {[20, 30, 45, 60].map(minute => <button key={minute} type="button" aria-pressed={minute === limit}
              onClick={() => changeLimit(minute)}>{minute} min</button>)}
          </div>
          <div className="custom-limit"><input aria-label="Custom limit in minutes" type="number" min="1" max="240" value={limitInput}
            onChange={event => setLimitInput(event.target.value)} required /><button type="submit" className="button subtle" aria-label="Apply custom threshold">Apply</button></div>
        </div>
      </form>
    </div>}
    {hypothetical && <div className="scenario-banner" role="status">
      <span><Icon name="scenarios" size={17} /> <strong>Hypothetical scenario</strong> · {scenarioLabel(analysisScenario.id)}{analysisUpgrades.length > 0 && ` · upgrades ${analysisUpgrades.join(' + ')}`}</span>
      <button className="text-button" onClick={() => selectScenario(baseline)}>Reset baseline <Icon name="reset" size={15} /></button>
    </div>}
    {(tab === 'map' || tab === 'reports') && <Stats report={report} facilities={snapshot.facilities.length} />}
    {tab === 'scenarios' && <ScenarioLab snapshot={snapshot} scenario={scenario} report={report} change={selectScenario}
      preview={() => { setPreview(true); setTab('map'); }} />}
    {tab === 'optimize' && <OptimizationPanel key={`${tier}:${limit}:${scenario.id}`} snapshot={snapshot} tier={tier} threshold={limit} scenario={scenario}
      apply={(next, selected, review) => { setScenario(next); setUpgrades(selected); setOptimization(review); setPreview(true); setTab('map'); }} />}
    {tab === 'reports' && report && <ReportPanel dataset={dataset} scenario={scenario} report={report} setLimit={changeLimit} optimization={optimization} exports />}
    {reply?.type === 'error' && <p role="alert" className="error loader">{reply.message}</p>}
    {!reply && <p role="status" className="loader">Calculating directed road access…</p>}
    {report && tab !== 'optimize' && tab !== 'reports' && <div className={`map-layout ${tab === 'scenarios' ? 'scenario-map-layout' : ''}`}>
      <section className="map-panel panel" aria-label={tab === 'facilities' ? 'Facility registry' : tab === 'villages' ? 'Village directory' : 'Planner map'}>
        <header className="map-heading">
          <div><h2>{tab === 'facilities' ? 'Facility registry' : tab === 'villages' ? 'Village directory' : tab === 'scenarios' ? 'Disruption footprint' : 'Road access & coverage'}</h2>
            <p>{tab === 'facilities' ? 'Published synthetic registry · browse dated capability records'
              : `${tierLabels[tier]} layer · ${limit}-minute planning limit`}</p></div>
          {tab === 'map' && <div className="segmented">
            <button aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button>
            <button aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
          </div>}
        </header>
        {(view === 'list' && tab !== 'scenarios') || tab === 'facilities' || tab === 'villages'
          ? <Directory key={tab} dataset={dataset} report={report} selection={selection} select={select} kind={tab === 'facilities' ? 'facility' : 'village'} />
          : <>
            <RoadMap snapshot={snapshot} analysis={report.current} scenario={analysisScenario} selected={selection} select={select} route={route}
              statusFilter={statusFilter} showRoads={showRoads} view={tab === 'scenarios' ? scenarioViewport : mapViewport} setView={tab === 'scenarios' ? setScenarioViewport : setMapViewport} />
            <MapLegend />
            <div className="map-footer">
              <label className="checkbox"><input type="checkbox" checked={showRoads} onChange={event => setShowRoads(event.target.checked)} /> Show road network</label>
              <label>Village markers <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as AccessStatus | '')}>
                <option value="">All statuses</option>
                {Object.entries(statusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select></label>
            </div>
          </>}
      </section>
      <Inspector snapshot={snapshot} report={report} selection={selection} route={route} selectRoute={setRouteId} published={tab === 'facilities'} manageScenarios={() => setTab('scenarios')} />
    </div>}
    {editedFacility && <RegistryEditor key={editedFacility.id} facility={editedFacility} item={installed} notify={notify} />}
    {tab === 'map' && report && <ReportPanel dataset={dataset} scenario={analysisScenario} report={report} setLimit={changeLimit} />}
    <footer className="workspace-foot"><Icon name="lock" size={15} /> Clinical distribution locked · Synthetic data and schematic roads for planning only.</footer>
  </main>;
}

function Directory({ dataset, report, selection, select, kind }: {
  dataset: Dataset; report: Report; selection: Selection; select: (selection: Selection) => void; kind: Selection['kind'];
}) {
  const [query, setQuery] = useState('');
  const snapshot = dataset.snapshot;
  const items = kind === 'facility' ? snapshot.facilities.map(item => ({
    ...item, note: item.type, status: eligibility(report.base.facility_effective_states[item.id], report.base.tier),
  })) : snapshot.villages.map(item => ({
    ...item, note: `${number.format(item.population)} residents`, status: statusLabels[report.current.rows.find(row => row.village_id === item.id)!.status],
  }));
  const visible = items.filter(item => `${item.name} ${item.id} ${item.note} ${item.status}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="directory" aria-label={kind === 'facility' ? 'Search facilities' : 'Search villages'}>
    <label className="search"><Icon name="search" size={18} /><input type="search" aria-label={kind === 'facility' ? 'Search facility records' : 'Search village records'}
      placeholder={kind === 'facility' ? 'Search facilities, type or status' : 'Search village name, ID or status'} value={query} onChange={event => setQuery(event.target.value)} /></label>
    <p className="small">{visible.length} of {items.length} records</p>
    {visible.length > 0 ? <ul>{visible.map(item => <li key={item.id}>
      <button aria-pressed={selection.kind === kind && selection.id === item.id} onClick={() => select({ kind, id: item.id })}>
        <span><strong>{item.name}</strong><small>{item.note}</small></span><span>{item.status}</span><Icon name="arrow" size={15} />
      </button>
    </li>)}</ul> : <p>No records match this search.</p>}
  </section>;
}

createRoot(document.getElementById('root')!).render(<App />);
