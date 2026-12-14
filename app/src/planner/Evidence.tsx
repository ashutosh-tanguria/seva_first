import { datasets } from '../datasets';
import { Icon } from './presentation';

export function Evidence() {
  return <div className="utility-shell">
    <header className="utility-top">
      <a className="brand" href="/planner"><span className="brand-mark"><Icon name="logo" size={22} /></span><strong>Readiness Atlas</strong></a>
      <a href="/community">Community</a><a href="/field">Field tools</a><a href="/planner">Planner</a><a href="/offline">Offline</a>
      <span className="synthetic"><i /> Synthetic demonstration</span>
    </header>
    <main className="utility-content">
      <span className="eyebrow">Snakebite Referral Readiness Map · West Bengal proposal</span>
      <h1>Sources and limits</h1>
      <section className="panel work-panel evidence-section">
        <h2>Demonstration data</h2>
        <p>All four datasets are independent, invented inputs. Their schematic coordinates carry no real geographic reference. The final proposal’s historical research and prior prototype are separate from these calculations.</p>
        <dl className="offline-facts">{datasets.map(({ label, snapshot }) =>
          <div key={snapshot.dataset_id}><dt>{label} · <code>{snapshot.dataset_id}</code></dt><dd>{snapshot.description}</dd></div>)}</dl>
        <h3>Readiness rules</h3>
        <p>Capability observations carry source and date. Missing, stale or conflicting evidence cannot establish confirmed capability. Thresholds describe modelled road access and serve planning only. The model excludes time to recognize a bite, arrange transport, receive care or wait for treatment.</p>
      </section>
      <section className="panel work-panel evidence-section">
        <h2>Review before a pilot</h2>
        <p>Ghatal is the proposed pilot area. A pilot requires district and block approval, authorized facility records, licensed geography, timed journeys, clinic-approved wording, and native-speaker review.</p>
        <ul>
          <li><a href="https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment" target="_blank" rel="noreferrer">WHO snakebite treatment and general safety reference</a></li>
          <li><a href="https://elifesciences.org/articles/54076" target="_blank" rel="noreferrer">eLife historical mortality study cited in the proposal</a></li>
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6409390/" target="_blank" rel="noreferrer">Historical hospital cohort cited for Ghatal</a></li>
        </ul>
      </section>
      <footer className="workspace-foot"><Icon name="lock" size={15} /> Clinical distribution locked · Demo registry edits are synthetic and local to this browser.</footer>
    </main>
  </div>;
}
