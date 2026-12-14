import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { baseline, capabilities, type Facility, type FacilityStates, type Village } from '../domain/model';
import { buildGraph, dijkstra } from '../domain/graph';
import { facilityStates } from '../domain/readiness';
import { capabilityLabels, Icon, stateLabels } from '../planner/presentation';
import { RegistryEditor } from '../planner/RegistryEditor';
import type { useConnection } from '../offline/connection';
import type { Offline } from '../offline/useOffline';
import {
  capabilityBn, capabilityHi, facilityName, readPreference, savePreference,
  stateBn, stateHi, textFor, villageName, type CardLanguage, type Language,
} from './content';
import { clinicalSource, emergencySource, journeyText } from './journeys';
import { SpeechControl } from './SpeechControl';
import './community.css';

const Geography = lazy(() => import('../geography/GeoWorkspace').then(module => ({ default: module.GeoWorkspace })));
const RegionPreview = lazy(() => import('../geography/RegionPreview'));
const views = { home: 'home', map: 'map', facilities: 'facilities', help: 'info' } as const;
type View = keyof typeof views;

function activeView(): View {
  const fragment = location.hash.slice(1);
  return Object.hasOwn(views, fragment) ? fragment as View : 'home';
}

interface Entry { facility: Facility; states: FacilityStates; seconds?: number }
const cardFields = ['antivenom', 'ventilation', 'dialysis'] as const;
const localeFor = (language: Language) => language === 'bn' ? 'bn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
const observation = (value: string | null, language: Language) => value
  ? new Intl.DateTimeFormat(localeFor(language), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
  : textFor(language, 'undated');
const estimate = (entry: Entry, language: Language) => entry.seconds === undefined ? textFor(language, 'noRoute')
  : `${new Intl.NumberFormat(localeFor(language), { maximumFractionDigits: 1 }).format(entry.seconds / 60)} ${textFor(language, 'min')}`;
const capabilityLabel = (key: (typeof capabilities)[number], lang: Language) =>
  lang === 'bn' ? capabilityBn[key] : lang === 'hi' ? capabilityHi[key] : capabilityLabels[key];
const stateLabel = (state: FacilityStates[(typeof capabilities)[number]], lang: Language) =>
  lang === 'bn' ? stateBn[state] : lang === 'hi' ? stateHi[state] : stateLabels[state];

export function Community({ offline, connection, field = false }: { offline: Offline; connection: ReturnType<typeof useConnection>; field?: boolean }) {
  const [view, setView] = useState(activeView);
  const [area, setArea] = useState(() => readPreference('real-area') ?? '');
  const [focusId, setFocusId] = useState<string>();
  const [large, setLarge] = useState(() => readPreference('large-text') === 'yes');
  const [feedback, setFeedback] = useState('');
  const [recordQuery, setRecordQuery] = useState('');
  const [quick, setQuick] = useState(false);
  const [editingFacilityId, setEditingFacilityId] = useState<string>();
  const sectionHeading = useRef<HTMLElement>(null);
  const fieldStatus = useRef(false);
  const [language, setLanguage] = useState<Language>(() => {
    const saved = readPreference('language');
    return saved === 'bn' || saved === 'hi' ? saved : 'en';
  });
  const [villageId, setVillageId] = useState(() => readPreference('village') ?? '');
  const [query, setQuery] = useState('');
  const [showMatches, setShowMatches] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [cardLanguage, setCardLanguage] = useState<CardLanguage>('both');
  const [paper, setPaper] = useState<'A4' | 'A5'>('A4');
  const [generated, setGenerated] = useState(() => new Date().toISOString());
  const item = offline.packages['atlas-45'];
  const pack = item?.active;
  const snapshot = pack?.snapshot;
  const village = snapshot?.villages.find(row => row.id === villageId);
  const t = (key: Parameters<typeof textFor>[1]) => textFor(language, key);
  const j = (key: Parameters<typeof journeyText>[1]) => journeyText(language, key);
  const normalized = query.trim().toLocaleLowerCase();
  const matches = snapshot?.villages.filter(row =>
    [row.name, villageName(row, 'bn'), villageName(row, 'hi'), row.id].some(value => value.toLocaleLowerCase().includes(normalized))) ?? [];
  const entries = useMemo<Entry[]>(() => {
    if (!snapshot) return [];
    const paths = village ? dijkstra(buildGraph(snapshot, baseline), village.node) : undefined;
    return [...snapshot.facilities].sort((a, b) => a.name.localeCompare(b.name, 'en')).map(facility => ({
      facility, states: facilityStates(snapshot, facility, baseline, []), seconds: paths?.get(facility.node)?.seconds,
    }));
  }, [snapshot, village]);
  useEffect(() => {
    const prior = document.documentElement.lang;
    document.documentElement.lang = language;
    document.title = language === 'bn' ? 'রেডিনেস অ্যাটলাস | গ্রামের স্বাস্থ্যসেবা তথ্য'
      : language === 'hi' ? 'रेडीनेस एटलस | गाँव स्वास्थ्य तैयारी निर्देशिका'
        : 'Readiness Atlas | Village readiness directory';
    return () => { document.documentElement.lang = prior; };
  }, [language]);

  useEffect(() => {
    if (field) return;
    const update = () => {
      if (location.hash === '#main') return;
      setView(activeView());
      window.scrollTo(0, 0);
      requestAnimationFrame(() => sectionHeading.current?.focus({ preventScroll: true }));
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, [field]);

  function go(next: View) {
    if (next !== view) location.hash = next === 'home' ? '' : next;
  }
  function chooseArea(value: string) { setArea(value); savePreference('real-area', value); }

  function openCard(compact = false) {
    setGenerated(new Date().toISOString());
    setFeedback('');
    setQuick(compact);
    setPaper(compact ? 'A5' : 'A4');
    setCardLanguage(language === 'hi' ? 'en-hi' : 'both');
    setCardOpen(true);
    requestAnimationFrame(() => document.getElementById('card-options')?.focus());
  }

  async function copyNumber() {
    try { await navigator.clipboard.writeText('112'); setFeedback(j('copied')); }
    catch { setFeedback(j('copyFailed')); }
  }

  function exportAudit() {
    if (!item?.audit.length) return;
    const payload = JSON.stringify({
      mode: 'synthetic',
      notice: 'Local browser field verification log only. Not remotely synchronized.',
      dataset_id: 'atlas-45',
      exported_at: new Date().toISOString(),
      revisions: item.audit,
    }, null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: 'synthetic-field-audit-atlas-45.json' }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function pick(value: Village) {
    setVillageId(value.id);
    setShowMatches(false);
    setQuery('');
    savePreference('village', value.id);
  }

  const statusKey = {
    reachable: 'online', reachable_slow: 'slow', checking: 'checking', offline_hint: 'offline',
    unverified_response: 'unexpected', unreachable: 'unavailable', not_supported: 'unavailable',
  } as const;

  const realArea = language === 'bn' ? ({ Ghatal: 'ঘাটাল', Daspur: 'দাসপুর' } as Record<string, string>)[area] || area
    : language === 'hi' ? ({ Ghatal: 'घाटाल', Daspur: 'दासपुर' } as Record<string, string>)[area] || area : area;
  const visibleView = field ? 'field' : view;
  const facilityMatches = entries.filter(row => [row.facility.name, facilityName(row.facility, language), row.facility.id]
    .some(value => value.toLowerCase().includes(recordQuery.trim().toLowerCase())));
  const editedFacility = editingFacilityId ? snapshot?.facilities.find(f => f.id === editingFacilityId) : undefined;
  const appTitle = language === 'bn' ? 'রেডিনেস অ্যাটলাস' : language === 'hi' ? 'रेडीनेस एटलस' : 'Readiness Atlas';

  return <div className={`community-shell ${large ? 'community-large' : ''}`} lang={language}>
    <div className="community-interface">
      <a className="skip" href="#main">{language === 'en' ? 'Skip to content' : language === 'bn' ? 'মূল তথ্যে যান' : 'मुख्य सामग्री पर जाएँ'}</a>
      <header className="community-appbar">
        <div className="community-appbar-inner">
          <a className="brand" href="/community"><span className="brand-mark"><Icon name="logo" size={21} /></span><strong>{appTitle}</strong></a>
          <span className="community-demo"><i /> {t('synthetic')}</span>
          <div className="segmented language-choice" aria-label={language === 'bn' ? 'ভাষা' : language === 'hi' ? 'भाषा' : 'Language'}>
            {([['en', 'English'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']] as const).map(([key, label]) => <button key={key} lang={key} aria-pressed={language === key}
              onClick={() => { setLanguage(key); savePreference('language', key); setFeedback(''); }}>{label}</button>)}
          </div>
        </div>
      </header>
      <nav className="community-nav" aria-label={language === 'bn' ? 'কমিউনিটি মেনু' : language === 'hi' ? 'समुदाय मेनू' : 'Community menu'}>
        {(Object.entries(views) as [View, (typeof views)[View]][]).map(([name, icon]) =>
          <a href={field ? `/community#${name === 'home' ? '' : name}` : `#${name === 'home' ? '' : name}`} key={name} aria-current={visibleView === name ? 'page' : undefined}
            onClick={() => { if (name === 'map') setFocusId(undefined); }}>
            <span><Icon name={icon} size={21} /></span>{j(name)}
          </a>)}
      </nav>
      <main className="community-content" id="main" ref={sectionHeading} tabIndex={-1}>
        {visibleView === 'home' && <header className="community-home-heading">
          <div><span className="community-area-tag"><Icon name="locate" size={16} />{j('localMap')}</span>
            <h1>{j('homeTitle')}</h1><p>{j('intro')}</p>
          </div>
          <button className="button subtle" onClick={() => go('map')}><Icon name="villages" /> {realArea || j('choose')}</button>
        </header>}
        {field && <header className="community-heading">
          <div className="eyebrow">{j('field')}</div><h1>{t('title')}</h1><p>{t('subtitle')}</p>
        </header>}
        <section className="community-alert" aria-label={j('emergency')}>
          <span className="urgent-symbol"><Icon name="info" size={23} /></span>
          <div>
            <strong>{t('urgency')}</strong>
            <p>{t('urgencyDetail')}</p>
            <SpeechControl text={`${t('urgency')} ${t('urgencyDetail')}`} language={language} />
          </div>
          <a className="emergency-cta" href="tel:112" title={j('emergency')}><Icon name="phone" size={19} />{j('dial')}</a>
        </section>
        {visibleView === 'home' && <>
          <div className="community-launch">
            <section className="community-actions" aria-label={language === 'en' ? 'Local information' : language === 'bn' ? 'স্থানীয় তথ্য' : 'स्थानीय जानकारी'}>
              <a className="community-action" href="#facilities"><span className="action-icon"><Icon name="facilities" size={25} /></span>
                <span><strong>{j('openFacilities')}</strong><small>{j('facilityNote')}</small></span><Icon name="arrow" /></a>
              <a className="community-action" href="#map"><span className="action-icon"><Icon name="map" size={25} /></span>
                <span><strong>{j('explore')}</strong><small>{j('mapNote')}</small></span><Icon name="arrow" /></a>
              <a className="community-action" href="/field"><span className="action-icon"><Icon name="villages" size={25} /></span>
                <span><strong>{j('sampleStepTitle')}</strong><small>{j('fieldNote')}</small></span><Icon name="arrow" /></a>
              <a className="community-action" href="#help"><span className="action-icon"><Icon name="info" size={25} /></span>
                <span><strong>{t('awareness')}</strong><small>{j('simpleStatus')}</small></span><Icon name="arrow" /></a>
            </section>
            <div className="community-preview">
              <a href="#map" className="community-preview-link" aria-label={j('explore')}><Suspense fallback={null}><RegionPreview language={language === 'hi' ? 'en' : language} /></Suspense>
                <span><Icon name="map" size={17} /> {j('localMap')}</span></a>
              <a className="community-preview-credit" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a>
            </div>
          </div>
          <section className="panel community-readiness-guide" aria-label={j('readinessTitle')}>
            <h2>{j('readinessTitle')}</h2>
            <p className="small">{j('readinessIntro')}</p>
            <ul className="readiness-legend-list">
              <li className="state-available"><strong>{stateLabel('available', language)}</strong><span>{j('statusConfirmedDesc')}</span></li>
              <li className="state-unavailable"><strong>{stateLabel('unavailable', language)}</strong><span>{j('statusUnavailableDesc')}</span></li>
              <li className="state-unknown"><strong>{stateLabel('unknown', language)}</strong><span>{j('statusUnknownDesc')}</span></li>
              <li className="state-stale"><strong>{stateLabel('stale', language)}</strong><span>{j('statusStaleDesc')}</span></li>
            </ul>
          </section>
          <section className="community-saved">
            <span className="action-icon"><Icon name={offline.shellReady ? 'offline' : 'download'} size={23} /></span>
            <div><strong>{offline.shellReady ? j('ready') : j('save')}</strong><p>{offline.shellReady ? j('prepared') : j('waiting')}</p></div>
            <a href="/offline" className="button subtle">{j('offlineCenter')} <Icon name="arrow" size={16} /></a>
          </section>
          <a className="community-field-link" href="/field"><span><Icon name="reports" size={20} /><strong>{j('field')}</strong><small>{j('fieldNote')}</small></span><Icon name="arrow" /></a>
        </>}
        {(visibleView === 'map' || visibleView === 'facilities') && <Suspense fallback={<p role="status">{t('pending')}</p>}>
          <Geography key={visibleView} language={language} mode={visibleView} area={realArea} onArea={chooseArea} focusId={focusId}
            onMap={id => { setFocusId(id); go('map'); }} />
        </Suspense>}
        {visibleView === 'help' && <div className="community-help">
          <section className="panel community-details" id="awareness">
            <div className="eyebrow">{j('help')}</div><h1>{t('awareness')}</h1>
            <SpeechControl text={`${t('awarenessText')} ${t('breathing')} ${t('unsafe')} ${t('prevention')}`} language={language} />
            <p>{t('awarenessText')}</p><p>{t('breathing')}</p><p>{t('unsafe')}</p><p>{t('prevention')}</p>
            <p className="small">{t('draft')} <a href={clinicalSource}>WHO</a></p>
          </section>
          <section className="panel community-details">
            <h2>{j('emergency')} · 112</h2><p>{j('callHelp')} {j('voice')}</p>
            <div className="export-actions"><a className="button primary" href="tel:112"><Icon name="phone" /> {j('dial')}</a>
              <button className="button subtle" onClick={() => void copyNumber()}>{j('copy')}</button></div>
            {feedback && <p role="status">{feedback}</p>}<a className="official-source" href={emergencySource}>{j('official')}</a>
          </section>
          <section className="panel community-details" id="fallback">
            <h2>{j('simpleStatus')}</h2><p>{offline.shellReady ? j('prepared') : j('waiting')}</p>
            <p role="status">{t(statusKey[connection.status])}</p>
            <p>{t('noInternet')}</p><p>{t('noVoice')}</p><p>{t('noGps')}</p><p>{t('physical')}</p>
            <div className="export-actions"><button className="button subtle" onClick={() => go('map')}>{j('explore')}</button>
              <a className="button subtle" href="/field">{j('field')}</a>
              <a className="button subtle" href="/offline">{j('offlineCenter')}</a></div>
          </section>
          <section className="panel community-details">
            <label className="text-setting"><input type="checkbox" checked={large}
              onChange={e => { setLarge(e.target.checked); savePreference('large-text', e.target.checked ? 'yes' : 'no'); }} /> {j('larger')}</label>
          </section>
        </div>}
        {field &&
        <div className="community-grid">
          <section className="panel community-directory" id="directory">
            <div className="community-section-title"><Icon name="villages" size={20} /><h2>{t('directory')}</h2></div>
            {pack && snapshot ? <>
              <div className={`field-sync-bar ${item?.usingLocal ? 'local-active' : ''}`} role="status">
                <span><Icon name={item?.usingLocal ? 'reports' : 'offline'} size={16} />{' '}
                  {item?.usingLocal ? j('syncLocalOnly') : j('syncPublisherOnly')}
                  {item && item.audit.length > 0 ? ` · ${item.audit.length} local ${item.audit.length === 1 ? 'revision' : 'revisions'}` : ''}</span>
                {item && item.audit.length > 0 && <button type="button" className="button subtle" onClick={exportAudit}>{j('exportAudit')}</button>}
              </div>
              <label htmlFor="village-search">{t('search')}</label>
              <input id="village-search" type="search" placeholder={t('placeholder')} value={query}
                onFocus={() => setShowMatches(true)} onChange={event => { setQuery(event.target.value); setShowMatches(true); }}
                onKeyDown={event => { if (event.key === 'Escape') setShowMatches(false); if (event.key === 'Enter' && matches.length) pick(matches[0]); }} />
              {showMatches && <div className="village-choices">
                {matches.length ? matches.map(row => <button type="button" className="button subtle" key={row.id} onClick={() => pick(row)}>
                  {villageName(row, language)} <span>{row.id}</span></button>) : <p role="status">{t('noResults')}</p>}
              </div>}
              <div className="community-selection">
                <strong>{village ? villageName(village, language) : t('choose')}</strong>
                {village && <div className="field-card-actions">
                  <button className="button primary" onClick={() => openCard(true)}><Icon name="reports" size={16} /> {j('quick')}</button>
                  <button className="button subtle" onClick={() => openCard()}>{t('card')}</button>
                </div>}
              </div>
              <p className="small">{t('directoryHelp')}</p>
              <label htmlFor="sample-facility-search">{j('fieldSearch')}</label>
              <input id="sample-facility-search" type="search" value={recordQuery} onChange={e => setRecordQuery(e.target.value)} />
              <div className="directory-records">
                {!facilityMatches.length && <p role="status">{j('emptyFacilities')}</p>}
                {facilityMatches.map(entry => <details key={entry.facility.id} className="directory-entry" data-facility={entry.facility.id}>
                  <summary><span>{facilityName(entry.facility, language)}</span>{village && <span>{estimate(entry, language)}</span>}</summary>
                  <p className="small">{t('records')} · {entry.facility.id}</p>
                  {capabilities.every(key => entry.states[key] !== 'available') && <p className="small">{t('allUncertain')}</p>}
                  <dl>{capabilities.map(key => {
                    const record = entry.facility.capabilities[key];
                    return <div key={key}>
                      <dt>{capabilityLabel(key, language)}</dt>
                      <dd><strong>{stateLabel(entry.states[key], language)}</strong>
                        <small>{observation(record.verified_at, language)}{record.source ? ` · ${t(record.source.startsWith('Local demo') ? 'local' : 'seed')}` : ''}</small></dd>
                    </div>;
                  })}</dl>
                  <p className="small">{t('noContact')}</p>
                  <div className="field-entry-actions">
                    <button type="button" className="button subtle" onClick={() => setEditingFacilityId(entry.facility.id)}>
                      {j('recordVerification')}
                    </button>
                  </div>
                </details>)}
              </div>
              {editedFacility && <RegistryEditor key={editedFacility.id} facility={editedFacility} item={item} notify={offline.notify} onClose={() => setEditingFacilityId(undefined)} />}
            </> : <div className="community-empty" role="status"><strong>{t(!offline.loaded ? 'pending' : offline.storageFailed ? 'storageIssue' : 'noPack')}</strong>
              {offline.loaded && <p>{t('download')}</p>}
              {offline.loaded && !offline.storageFailed && <button className="button primary" disabled={Boolean(offline.status.busy)}
                onClick={() => { fieldStatus.current = true; void offline.sync('atlas-45'); }}>
                <Icon name="download" /> {j('savedField')}
              </button>}
              {fieldStatus.current && offline.status.busy && <p role="status">{j('waiting')}</p>}
              {fieldStatus.current && offline.status.error && <p role="alert">{t('download')}</p>}
              <a className="button subtle" href="/offline">{t('packages')}</a></div>}
          </section>
          <aside className="community-aside">
            <section className="panel community-details" aria-label={t('packages')}>
              <div className="community-section-title"><Icon name="offline" size={19} /><h2>{t('packages')}</h2></div>
              <p role="status">{t(statusKey[connection.status])}</p>
              {pack && <>
                <strong>{t(offline.shellReady ? 'ready' : 'shellPending')}</strong>
                <p className="small">{pack.manifest.dataset_id} · v{pack.manifest.version}{item?.usingLocal ? ` · ${t('local')}` : item?.rolledBack ? ` · ${t('rollback')}` : ''}<br />
                  {t('snapshot')} {observation(pack.manifest.as_of, language)}<br />{t('saved')} {observation(pack.syncedAt, language)}</p>
              </>}
              {item?.issue && <p className="error" role="alert">{t('corrupt')}</p>}
              <p className="small">{t('cached')}</p>
              <a href="/offline">{t('packages')} <Icon name="arrow" size={14} /></a>
            </section>
            <section className="panel community-details" id="awareness">
              <h2>{t('awareness')}</h2>
              <SpeechControl text={`${t('awarenessText')} ${t('breathing')} ${t('unsafe')} ${t('prevention')}`} language={language} />
              <p>{t('awarenessText')}</p><p>{t('breathing')}</p><p>{t('unsafe')}</p><p>{t('prevention')}</p>
              <p className="small">{t('draft')}</p>
            </section>
            <section className="panel community-details" id="fallback">
              <h2>{t('fallback')}</h2>
              <p>{t('noInternet')}</p><p>{t('noVoice')}</p><p>{t('noGps')}</p><p>{t('physical')}</p>
              <h3>{t('emergency')}</h3><p>{t('emergencyDetail')}</p>
            </section>
          </aside>
        </div>}
        <footer className="workspace-foot"><Icon name="lock" size={14} /> <span>{t('locked')}</span> <a href="/planner">{t('planner')}</a></footer>
      </main>
    </div>
    {cardOpen && village && pack && <div className={`card-sheet paper-${paper.toLowerCase()}`}>
      <section className="card-options panel work-panel" id="card-options" tabIndex={-1} aria-label={t('printTitle')}>
        <h2>{t('printTitle')}</h2>
        <div className="export-actions">
          <label>{t('cardLanguage')} <select aria-label={t('cardLanguage')} value={cardLanguage} onChange={event => setCardLanguage(event.target.value as CardLanguage)}>
            <option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option>
            <option value="both">{t('bilingual')}</option><option value="en-hi">{t('bilingualHi')}</option></select></label>
          <label>{t('paper')} <select aria-label={t('paper')} value={paper} onChange={event => { setQuick(false); setPaper(event.target.value as 'A4' | 'A5'); }}>
            <option>A4</option><option>A5</option></select></label>
          <button className="button primary" onClick={() => window.AtlasAndroid ? window.AtlasAndroid.printPage(paper) : window.print()}>{t('print')}</button>
          <button className="button subtle" onClick={async () => {
            const summary = `${t('printWarning')}\n${villageName(village, language)} · atlas-45 v${pack.manifest.version}\n${t('urgency')}\n${j('emergency')} 112\n${t('cached')}`;
            try {
              if (window.AtlasAndroid) window.AtlasAndroid.share(summary);
              else if (navigator.share) await navigator.share({ title: t('printTitle'), text: summary });
              else {
                await navigator.clipboard.writeText(summary);
                setFeedback(language === 'bn' ? 'সারাংশ কপি হয়েছে।' : language === 'hi' ? 'कार्ड सारांश कॉपी हो गया।' : 'Card summary copied.');
              }
            } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setFeedback(j('shareFailed')); }
          }}>{j('share')}</button>
          <button type="button" className="button subtle" onClick={() => setCardOpen(false)}>{j('closeCard')}</button>
          {feedback && <span role="status">{feedback}</span>}
        </div>
      </section>
      <Card village={village} entries={entries} language={cardLanguage} paper={paper} published={pack.manifest.as_of}
        version={pack.manifest.version} digest={pack.manifest.entries[0].sha256} local={Boolean(item?.usingLocal)} generated={generated} quick={quick} />
    </div>}
  </div>;
}

function Card({ village, entries, language, paper, published, version, digest, local, generated, quick }: {
  village: Village; entries: Entry[]; language: CardLanguage; paper: 'A4' | 'A5'; published: string;
  version: number; digest: string; local: boolean; generated: string; quick: boolean;
}) {
  const languages: readonly Language[] = language === 'both' ? ['en', 'bn'] : language === 'en-hi' ? ['en', 'hi'] : [language];
  const secondaryLang: Language | undefined = languages.find(l => l !== 'en');
  const perPage = paper === 'A5' ? 2 : 4;
  const pages = Array.from({ length: quick ? 1 : Math.ceil(entries.length / perPage) || 1 },
    (_, i) => entries.slice(i * perPage, (i + 1) * perPage));
  return <>
    <style media="print">{`@page { size: ${paper}; margin: 11mm; }`}</style>
    {pages.map((rows, i) => <article className="referral-card" key={i} data-page={i + 1} aria-label={`Village card ${i + 1}`}>
      <header>
        <div className="card-watermark">DEMONSTRATION — NOT FOR CLINICAL USE
          {secondaryLang && <span lang={secondaryLang}>{textFor(secondaryLang, 'printWarning')}</span>}</div>
        {languages.map(lang => <div key={lang} lang={lang}><h2>{villageName(village, lang)}</h2>
          <small>{textFor(lang, 'printTitle')} · {village.id} · atlas-45 · v{version} · {local ? textFor(lang, 'local') : textFor(lang, 'seed')}<br />
            {textFor(lang, 'snapshot')} {observation(published, lang)} · {textFor(lang, 'generated')} {observation(generated, lang)}</small></div>)}
      </header>
      <div className="card-urgent">{languages.map(lang => <p key={lang} lang={lang}><strong>{textFor(lang, 'urgency')}</strong> {textFor(lang, 'urgencyDetail')}<br />
        <strong>{journeyText(lang, 'emergency')} · 112</strong></p>)}</div>
      {rows.map(entry => <section className="card-record" key={entry.facility.id}>
        {languages.map(lang => <div lang={lang} key={lang}>
          <h3>{facilityName(entry.facility, lang)} <small>{estimate(entry, lang)}</small></h3>
          <div className="card-fields">{cardFields.map(field => {
            const record = entry.facility.capabilities[field];
            return <div key={field}><strong>{capabilityLabel(field, lang)}</strong>
              <span>{stateLabel(entry.states[field], lang)}</span>
              <small>{observation(record.verified_at, lang)}</small></div>;
          })}</div>
        </div>)}
      </section>)}
      <footer>{languages.map(lang => <p key={lang} lang={lang}>{textFor(lang, 'cached')}{' '}
        {quick ? journeyText(lang, 'quickFooter') : `${textFor(lang, 'noContact')} ${textFor(lang, 'directoryHelp')}`}</p>)}
        <small>SHA-256 {digest.slice(0, 16)} · {i + 1}/{pages.length}</small>
      </footer>
    </article>)}
  </>;
}
