import { useState } from 'react';
import { datasets } from '../datasets';
import { Icon } from '../planner/presentation';
import type { useConnection } from './connection';
import type { Offline } from './useOffline';

function stamp(value?: string) {
  return value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(value)) : '—';
}

export function OfflinePage({ offline, connection }: { offline: Offline; connection: ReturnType<typeof useConnection> }) {
  const [datasetId, setDatasetId] = useState('atlas-45');
  const [installing, setInstalling] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const item = offline.packages[datasetId];
  const active = item?.active;
  const busy = Boolean(offline.status.busy);
  const observationDates = active?.snapshot.facilities.flatMap(row =>
    Object.values(row.capabilities).flatMap(value => value.verified_at ? [value.verified_at] : [])).sort();
  const detail = connection.result;
  const connected = ['reachable', 'reachable_slow'].includes(connection.status);
  function download() {
    if (!active) return;
    const name = `synthetic-${datasetId}-v${active.manifest.version}.atlas.json`;
    const content = JSON.stringify({ manifest: active.manifest, content: active.content });
    if (window.AtlasAndroid) { window.AtlasAndroid.saveJson(name, content); return; }
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="utility-shell">
    <header className="utility-top">
      <a className="brand" href="/planner"><span className="brand-mark"><Icon name="logo" size={22} /></span><strong>Readiness Atlas</strong></a>
      <a href="/community">Community</a><a href="/field">Field tools</a><a href="/planner">Planner</a><a href="/evidence">Sources</a>
      <span className="synthetic"><i /> Synthetic demonstration</span>
    </header>
    <main className="utility-content" id="main">
      <span className="eyebrow">Local reliability</span>
      <h1>Connection & offline packages</h1>
      <div className="offline-grid">
        <section className="panel work-panel">
          <h2>Backend connection</h2>
          <p className="connection-line" role="status"><Icon name="offline" size={18} /> {connection.label}</p>
          <dl className="offline-facts">
            <div><dt>Browser hint</dt><dd>{navigator.onLine ? 'Online' : 'Offline'}</dd></div>
            <div><dt>Last checked</dt><dd>{stamp(detail?.checked_at)}</dd></div>
            <div><dt>Last successful response</dt><dd>{stamp(connection.lastSuccess)}</dd></div>
            {detail && <div><dt>{connected ? 'Measured latency' : 'Last probe outcome'}</dt><dd>{connected ? `${detail.latency_ms} ms` : detail.reason.replaceAll('_', ' ')}</dd></div>}
            <div><dt>Cellular voice / SMS</dt><dd>Unknown to this browser</dd></div>
          </dl>
          {window.AtlasAndroid ? <p className="small">Android uses the bundled read-only publisher.</p> :
            <button className="button subtle" onClick={connection.check}>Check backend</button>}
        </section>
        <section className="panel work-panel">
          <h2>App shell</h2>
          <p role="status">{offline.shell}</p>
          <p className="small">{offline.storage}</p>
          {offline.waiting && <button className="button subtle" disabled={installing} onClick={() => { setInstalling(true); offline.updateShell(); }}>Activate app update</button>}
          {offline.changed && <button className="button subtle" onClick={() => location.reload()}>Reload updated app</button>}
          {!offline.shellReady && offline.shell.startsWith('Offline shell incomplete') &&
            <button className="button subtle" onClick={() => void offline.repairShell()}>Repair offline shell</button>}
          <p className="small">After the shell and package are saved, reopen this app in the same browser profile. A first visit without connectivity needs previously distributed physical information.</p>
        </section>
      </div>
      <section className="panel work-panel offline-packages">
        <div className="work-heading">
          <div><h2>Dataset packages</h2><p className="small">Each fixture has its own version and digest. Community uses Atlas / 45 villages.</p></div>
          <label className="dataset-field">Dataset<select aria-label="Package dataset" value={datasetId} onChange={event => setDatasetId(event.target.value)}>
            {datasets.map(({ label, snapshot }) => <option key={snapshot.dataset_id} value={snapshot.dataset_id}>{label}</option>)}
          </select></label>
        </div>
        {!offline.loaded ? <p role="status">Checking saved data…</p>
          : active ? <dl className="offline-facts package-facts">
            <div><dt>Active package</dt><dd>{datasetId} · v{active.manifest.version} · {item.usingLocal ? 'Local synthetic publication' : item.rolledBack ? 'Publisher rollback' : 'Publisher snapshot'}</dd></div>
            <div><dt>Offline status</dt><dd>{offline.shellReady ? 'Offline package ready' : 'Package saved · shell pending'}</dd></div>
            <div><dt>Snapshot as of</dt><dd>{stamp(active.manifest.as_of)}</dd></div>
            <div><dt>{item.usingLocal ? 'Published locally' : 'Last successful package save'}</dt><dd>{stamp(active.syncedAt)}</dd></div>
            <div><dt>Dated capability records</dt><dd>{observationDates?.length ? `${stamp(observationDates[0])} to ${stamp(observationDates.at(-1))}` : 'No dated observations'}</dd></div>
            <div><dt>Package size</dt><dd>{active.manifest.entries[0].bytes.toLocaleString()} bytes</dd></div>
          </dl> : <p role="status">No usable local package. Download it when the local backend is available, import a backup, or use previously distributed physical information.</p>}
        {item?.issue && <p className="error" role="alert">{item.issue}</p>}
        {offline.status.busy && <p role="status">{offline.status.busy}</p>}
        {offline.status.error && <p className="error" role="alert">{offline.status.error}{active ? ' Showing saved package.' : ''}</p>}
        {offline.status.feedback && <p role="status">{offline.status.feedback}</p>}
        <div className="export-actions">
          <button className="button primary" disabled={busy || offline.storageFailed} onClick={() => void offline.sync(datasetId)}>
            {active ? 'Check and sync package' : 'Download demo pack'}
          </button>
          {active && !item.usingLocal && <button className="button subtle" onClick={download}>Export package</button>}
          <label className="button subtle file-button">Import publisher backup<input aria-label="Import publisher backup" type="file" accept=".json" disabled={busy || offline.storageFailed}
            onChange={event => { const file = event.target.files?.[0]; if (file) void offline.restore(file, datasetId); event.target.value = ''; }} /></label>
          {item?.previous && !item.usingLocal && <button className="button subtle" disabled={busy} onClick={() => void offline.rollback(datasetId)}>Use previous publisher version</button>}
          {item?.localPrevious && item.usingLocal && <button className="button subtle" disabled={busy} onClick={() => void offline.restoreLocalRevision(datasetId)}>
            Use previous local publication</button>}
          {item?.local && item.remote && <button className="button subtle" disabled={busy} onClick={() => void offline.switchSource(datasetId, !item.usingLocal)}>
            {item.usingLocal ? 'Use publisher package' : 'Use local publication'}</button>}
        </div>
      </section>
      <details className="panel work-panel demo-reset" open={resetOpen} onToggle={event => setResetOpen(event.currentTarget.open)}>
        <summary>Reset local demonstration</summary>
        <p>This clears downloaded datasets, drafts, local publication history and community preferences in this browser. Save any publisher packages you need first.</p>
        <button className="button subtle" disabled={busy || offline.storageFailed} onClick={() => { setResetOpen(false); void offline.reset(); }}>Clear local demo data</button>
      </details>
      <footer className="workspace-foot"><Icon name="lock" size={15} /> Clinical distribution locked · Hashes check integrity. Readiness records remain dated synthetic observations.</footer>
    </main>
  </div>;
}
