import { useEffect, useState, type FormEvent } from 'react';
import { capabilities, type Capability, type Facility, type RecordedState, type Verification } from '../domain/model';
import { makeLocalPackage, type ReadyPackage } from '../offline/package';
import { changeValue, digest, mutateSlot, readValue, selected, type Installed } from '../offline/store';
import { messageOf } from '../offline/useOffline';
import { capabilityLabels, stateLabels } from './presentation';

interface Draft {
  base: string;
  field: Capability;
  record: Verification;
  reason: string;
  note?: string;
  reviewed: boolean;
}
const sources = ['Local demo · inventory exercise', 'Local demo · capability review', 'Local demo · conflict review'];
const reasons = ['Synthetic record correction', 'Synthetic equipment check', 'Synthetic verification conflict'];
const states: RecordedState[] = ['available', 'unavailable', 'unknown', 'conflicting'];

export function RegistryEditor({ facility, item, notify, onClose }: { facility: Facility; item?: Installed; notify: () => Promise<void>; onClose?: () => void }) {
  const base = item?.active;
  if (!base || !item) return <section className="panel work-panel registry-editor" aria-label="Demo verification editor">
    <h2>Edit capability records</h2><p>Install a validated package for this dataset before editing its synthetic registry.</p>
    <a className="button subtle" href="/offline">Open offline packages</a>
  </section>;
  return <DraftEditor base={base} item={item} facility={facility} notify={notify} onClose={onClose} />;
}

function DraftEditor({ base, item, facility, notify, onClose }: {
  base: ReadyPackage; item: Installed; facility: Facility; notify: () => Promise<void>; onClose?: () => void;
}) {
  const [field, setField] = useState<Capability>('antivenom');
  const [state, setState] = useState<RecordedState>('available');
  const [date, setDate] = useState(() => base.manifest.as_of.slice(0, 10));
  const [source, setSource] = useState(sources[0]);
  const [reason, setReason] = useState(reasons[0]);
  const [note, setNote] = useState('');
  const [draft, setDraft] = useState<Draft>();
  const [feedback, setFeedback] = useState('');
  const [fault, setFault] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const datasetId = base.manifest.dataset_id;
  const draftKey = `draft:${datasetId}:${facility.id}`;
  const baseDigest = digest(base)!;
  const conflict = draft && draft.base !== baseDigest;
  const actualDate = new Date().toISOString().slice(0, 10);
  useEffect(() => {
    let alive = true;
    void readValue<Draft>(draftKey).then(value => {
      if (alive) { setDraft(value); setLoaded(true); }
    }).catch(error => { if (alive) setFault(messageOf(error)); });
    return () => { alive = false; };
  }, [draftKey]);

  async function operation(task: () => Promise<void>) {
    setSaving(true);
    setFault('');
    setFeedback('');
    try { await task(); } catch (error) { setFault(messageOf(error)); }
    finally { setSaving(false); }
  }

  function createDraft(event: FormEvent) {
    event.preventDefault();
    void operation(async () => {
      if (!date || date > actualDate) throw new Error('Select a valid observation date on or before today.');
      const trimmedNote = note.trim().slice(0, 160);
      const next: Draft = { base: baseDigest, field, reason, reviewed: false,
        ...(trimmedNote ? { note: trimmedNote } : {}),
        record: { state, source, verified_at: `${date}T00:00:00Z` } };
      const old = facility.capabilities[field];
      if (old.state === next.record.state && old.source === next.record.source && old.verified_at === next.record.verified_at && !trimmedNote) {
        throw new Error('This draft matches the published capability record.');
      }
      await buildVersion(next);
      await changeValue<Draft>(draftKey, previous => {
        if (previous) throw new Error('Another tab saved a draft for this facility. Reopen the facility to review it.');
        return next;
      });
      setDraft(next);
      setFeedback('Draft validated and saved.');
    });
  }

  async function buildVersion(value: Draft) {
    const previous = facility.capabilities[value.field];
    const asOf = Date.parse(value.record.verified_at!) > Date.parse(base.snapshot.as_of) ? value.record.verified_at! : base.snapshot.as_of;
    const version = Math.max(base.manifest.version, item.local?.manifest.version ?? 0,
      item.remote?.manifest.version ?? 0, ...item.audit.map(change => change.revision)) + 1;
    const snapshot = {
      ...base.snapshot, as_of: asOf, facilities: base.snapshot.facilities.map(row => row.id === facility.id
        ? { ...row, capabilities: { ...row.capabilities, [value.field]: value.record } } : row),
    };
    return { previous, version, pack: await makeLocalPackage(snapshot, version) };
  }

  function review() {
    if (!draft || conflict) return;
    void operation(async () => {
      const reviewed = { ...draft, reviewed: true };
      await buildVersion(reviewed);
      await changeValue<Draft>(draftKey, previous => {
        if (JSON.stringify(previous) !== JSON.stringify(draft)) throw new Error('Draft changed in another tab. Reopen this facility.');
        return reviewed;
      });
      setDraft(reviewed);
      setFeedback('Demo review recorded. Publish to create a new local version.');
    });
  }

  function publish() {
    if (!draft?.reviewed || conflict) return;
    void operation(async () => {
      const { pack, previous, version } = await buildVersion(draft);
      await mutateSlot(datasetId, slot => {
        const current = selected(slot);
        const highestRevision = Math.max(current?.manifest.version ?? 0,
          slot.local?.manifest.version ?? 0, slot.remote?.manifest.version ?? 0, ...((slot.audit ?? []).map(change => change.revision)));
        if (digest(current) !== draft.base || version <= highestRevision) throw new Error('Conflict: a new version was published. Review the latest record before resubmitting.');
        return { ...slot, local: { manifest: pack.manifest, content: pack.content, syncedAt: pack.syncedAt },
          localPrevious: slot.local, useLocal: true, audit: [...(slot.audit ?? []), {
            facility: facility.id, field: draft.field, before: previous, after: draft.record, revision: version,
            reviewedAt: pack.syncedAt, reason: draft.reason, ...(draft.note ? { note: draft.note } : {}),
          }] };
      });
      setDraft(undefined);
      setNote('');
      setFeedback(`Local synthetic version v${version} published (saved in this browser only).`);
      try {
        await changeValue<Draft>(draftKey, previous => JSON.stringify(previous) === JSON.stringify(draft) ? undefined : previous);
      } finally { await notify(); }
    });
  }

  return <section className="panel work-panel registry-editor" aria-label="Demo verification editor">
    <div className="work-heading">
      <div><h2>Demo verification editor</h2><p className="small">{facility.name} · Version {base.manifest.version} · Saved locally in this browser only (no remote sync)</p></div>
      {onClose && <button type="button" className="button subtle" onClick={onClose}>Close editor</button>}
    </div>
    {draft ? <div>
      <p><strong>{capabilityLabels[draft.field]}</strong> · {draft.reason} · <span className="sync-tag">Local draft (not published)</span></p>
      <p>Published: {stateLabels[facility.capabilities[draft.field].state]} · {facility.capabilities[draft.field].verified_at ?? 'Undated'}<br />
        Draft: {stateLabels[draft.record.state]} · {draft.record.verified_at} · {draft.record.source}{draft.note ? ` · Note: ${draft.note}` : ''}</p>
      {conflict && <p role="alert" className="error">Draft conflict. The active package has changed. Review the current record, then discard and recreate this draft.</p>}
      <div className="export-actions">
        {!draft.reviewed && !conflict && <button disabled={saving} className="button primary" onClick={review}>Approve demo review</button>}
        {draft.reviewed && !conflict && <button disabled={saving} className="button primary" onClick={publish}>Publish local snapshot</button>}
        <button disabled={saving} className="button subtle" onClick={() => void operation(async () => {
          await changeValue<Draft>(draftKey, previous => {
            if (JSON.stringify(previous) !== JSON.stringify(draft)) throw new Error('Draft changed in another tab. Reopen this facility.');
            return undefined;
          });
          setDraft(undefined);
        })}>Discard draft</button>
      </div>
    </div> : <form className="form-grid" onSubmit={createDraft}>
      <label>Capability<select aria-label="Edit capability" value={field} onChange={event => setField(event.target.value as Capability)}>
        {capabilities.map(key => <option key={key} value={key}>{capabilityLabels[key]}</option>)}</select></label>
      <label>Recorded status<select aria-label="Recorded status" value={state} onChange={event => setState(event.target.value as RecordedState)}>
        {states.map(key => <option key={key} value={key}>{stateLabels[key]}</option>)}</select></label>
      <label>Observation date<input aria-label="Observation date" type="date" value={date} max={actualDate} onChange={event => setDate(event.target.value)} required /></label>
      <label>Verification source<select aria-label="Verification source" value={source} onChange={event => setSource(event.target.value)}>
        {sources.map(option => <option key={option}>{option}</option>)}</select></label>
      <label>Review reason<select aria-label="Review reason" value={reason} onChange={event => setReason(event.target.value)}>
        {reasons.map(option => <option key={option}>{option}</option>)}</select></label>
      <label>Field observation note (optional, no patient details)<input aria-label="Field observation note" type="text" maxLength={160} placeholder="e.g. Demo stock check" value={note} onChange={event => setNote(event.target.value)} /></label>
      <button className="button primary" disabled={!loaded || saving} type="submit">Validate and save draft</button>
    </form>}
    {feedback && <p role="status">{feedback}</p>}
    {fault && <p role="alert" className="error">{fault}</p>}
    <details><summary>Publication history ({item.audit.filter(change => change.facility === facility.id).length})</summary>
      {item.audit.filter(change => change.facility === facility.id).reverse().map(change => <p key={change.revision} className="small">
        v{change.revision} · {change.field} · {change.reason} · {change.reviewedAt}<br />
        {stateLabels[(change.before as Verification).state]} → {stateLabels[(change.after as Verification).state]} · recorded {(change.after as Verification).verified_at}
        {change.note ? ` · Note: ${change.note}` : ''}
      </p>)}
      {!item.audit.some(change => change.facility === facility.id) && <p className="small">No local updates for this facility.</p>}
    </details>
  </section>;
}
