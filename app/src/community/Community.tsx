import { useEffect, useMemo, useState } from 'react';
import { baseline, capabilities, type Facility, type FacilityStates, type Village } from '../domain/model';
import { buildGraph, dijkstra } from '../domain/graph';
import { facilityStates } from '../domain/readiness';
import { capabilityLabels, Icon, stateLabels } from '../planner/presentation';
import type { useConnection } from '../offline/connection';
import type { Offline } from '../offline/useOffline';
import { capabilityBn, facilityName, readPreference, savePreference, stateBn, textFor, villageName, type CardLanguage, type Language } from './content';
import './community.css';

interface Entry { facility: Facility; states: FacilityStates; seconds?: number }
const cardFields = ['antivenom', 'ventilation', 'dialysis'] as const;
const observation = (value: string | null, language: Language) => value
  ? new Intl.DateTimeFormat(language === 'bn' ? 'bn-IN' : 'en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
  : textFor(language, 'undated');
const estimate = (entry: Entry, language: Language) => entry.seconds === undefined ? textFor(language, 'noRoute')
  : `${new Intl.NumberFormat(language === 'bn' ? 'bn-IN' : 'en-IN', { maximumFractionDigits: 1 }).format(entry.seconds / 60)} ${textFor(language, 'min')}`;

export function Community({ offline, connection }: { offline: Offline; connection: ReturnType<typeof useConnection> }) {
  const [language, setLanguage] = useState<Language>(() => readPreference('language') === 'bn' ? 'bn' : 'en');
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
  const normalized = query.trim().toLocaleLowerCase();
  const matches = snapshot?.villages.filter(row =>
    [row.name, villageName(row, 'bn'), row.id].some(value => value.toLocaleLowerCase().includes(normalized))) ?? [];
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
    document.title = language === 'bn' ? 'রেডিনেস অ্যাটলাস | গ্রামের স্বাস্থ্যসেবা তথ্য' : 'Readiness Atlas | Village readiness directory';
    return () => { document.documentElement.lang = prior; };
  }, [language]);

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

  return <div className="community-shell" lang={language}>
    <div className="community-interface">
      <header className="utility-top community-top">
        <a className="brand" href="/community"><span className="brand-mark"><Icon name="logo" size={22} /></span><strong>{language === 'bn' ? 'রেডিনেস অ্যাটলাস' : 'Readiness Atlas'}</strong></a>
        <div className="segmented language-choice" aria-label={language === 'bn' ? 'ভাষা' : 'Language'}>
          {(['en', 'bn'] as const).map(key => <button key={key} lang={key} aria-pressed={language === key}
            onClick={() => { setLanguage(key); savePreference('language', key); }}>{key === 'en' ? 'English' : 'বাংলা'}</button>)}
        </div>
        <span className="synthetic"><i /> {t('synthetic')}</span>
      </header>
      <main className="community-content" id="main">
        <header className="community-heading">
          <div className="eyebrow">{t('mode')}</div>
          <h1>{t('title')}</h1>
          <p>{t('subtitle')}</p>
        </header>
        <section className="community-alert" aria-label={t('awareness')}>
          <Icon name="info" size={23} />
          <div><strong>{t('urgency')}</strong><p>{t('urgencyDetail')}</p></div>
        </section>
        <nav className="community-links" aria-label={language === 'bn' ? 'কমিউনিটি মেনু' : 'Community menu'}>
          <a href="#directory">{t('directory')}</a><a href="#awareness">{t('awareness')}</a><a href="#fallback">{t('fallback')}</a>
        </nav>
        <div className="community-grid">
          <section className="panel community-directory" id="directory">
            <div className="community-section-title"><Icon name="villages" size={20} /><h2>{t('directory')}</h2></div>
            {pack && snapshot ? <>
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
                {village && <button className="button primary" onClick={() => { setGenerated(new Date().toISOString()); setCardOpen(true);
                  requestAnimationFrame(() => document.getElementById('card-options')?.focus()); }}><Icon name="reports" size={16} /> {t('card')}</button>}
              </div>
              <p className="small">{t('directoryHelp')}</p>
              <div className="directory-records">
                {entries.map(entry => <details key={entry.facility.id} className="directory-entry" data-facility={entry.facility.id}>
                  <summary><span>{facilityName(entry.facility, language)}</span>{village && <span>{estimate(entry, language)}</span>}</summary>
                  <p className="small">{t('records')} · {entry.facility.id}</p>
                  {capabilities.every(key => entry.states[key] !== 'available') && <p className="small">{t('allUncertain')}</p>}
                  <dl>{capabilities.map(key => {
                    const record = entry.facility.capabilities[key];
                    return <div key={key}>
                      <dt>{language === 'bn' ? capabilityBn[key] : capabilityLabels[key]}</dt>
                      <dd><strong>{language === 'bn' ? stateBn[entry.states[key]] : stateLabels[entry.states[key]]}</strong>
                        <small>{observation(record.verified_at, language)}{record.source ? ` · ${t(record.source.startsWith('Local demo') ? 'local' : 'seed')}` : ''}</small></dd>
                    </div>;
                  })}</dl>
                  <p className="small">{t('noContact')}</p>
                </details>)}
              </div>
            </> : <div className="community-empty" role="status"><strong>{t(!offline.loaded ? 'pending' : offline.storageFailed ? 'storageIssue' : 'noPack')}</strong>
              {offline.loaded && <p>{t('download')}</p>}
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
              <p>{t('awarenessText')}</p><p>{t('breathing')}</p><p>{t('unsafe')}</p><p>{t('prevention')}</p>
              <p className="small">{t('draft')}</p>
            </section>
            <section className="panel community-details" id="fallback">
              <h2>{t('fallback')}</h2>
              <p>{t('noInternet')}</p><p>{t('noVoice')}</p><p>{t('noGps')}</p><p>{t('physical')}</p>
              <h3>{t('emergency')}</h3><p>{t('emergencyDetail')}</p>
            </section>
          </aside>
        </div>
        <footer className="workspace-foot"><Icon name="lock" size={14} /> {t('locked')} <a href="/planner">{t('planner')}</a></footer>
      </main>
    </div>
    {cardOpen && village && pack && <div className={`card-sheet paper-${paper.toLowerCase()}`}>
      <section className="card-options panel work-panel" id="card-options" tabIndex={-1} aria-label={t('printTitle')}>
        <h2>{t('printTitle')}</h2>
        <div className="export-actions">
          <label>{t('cardLanguage')} <select aria-label={t('cardLanguage')} value={cardLanguage} onChange={event => setCardLanguage(event.target.value as CardLanguage)}>
            <option value="en">English</option><option value="bn">বাংলা</option><option value="both">{t('bilingual')}</option></select></label>
          <label>{t('paper')} <select aria-label={t('paper')} value={paper} onChange={event => setPaper(event.target.value as 'A4' | 'A5')}>
            <option>A4</option><option>A5</option></select></label>
          <button className="button primary" onClick={() => window.print()}>{t('print')}</button>
        </div>
      </section>
      <Card village={village} entries={entries} language={cardLanguage} paper={paper} published={pack.manifest.as_of}
        version={pack.manifest.version} digest={pack.manifest.entries[0].sha256} local={Boolean(item?.usingLocal)} generated={generated} />
    </div>}
  </div>;
}

function Card({ village, entries, language, paper, published, version, digest, local, generated }: {
  village: Village; entries: Entry[]; language: CardLanguage; paper: 'A4' | 'A5'; published: string;
  version: number; digest: string; local: boolean; generated: string;
}) {
  const languages = language === 'both' ? ['en', 'bn'] as const : [language];
  const perPage = paper === 'A5' ? 2 : 4;
  const pages = Array.from({ length: Math.ceil(entries.length / perPage) || 1 }, (_, i) => entries.slice(i * perPage, (i + 1) * perPage));
  return <>
    <style media="print">{`@page { size: ${paper}; margin: 11mm; }`}</style>
    {pages.map((rows, i) => <article className="referral-card" key={i} data-page={i + 1} aria-label={`Village card ${i + 1}`}>
      <header>
        <div className="card-watermark">DEMONSTRATION — NOT FOR CLINICAL USE
          {language !== 'en' && <span lang="bn">{textFor('bn', 'printWarning')}</span>}</div>
        {languages.map(lang => <div key={lang} lang={lang}><h2>{villageName(village, lang)}</h2>
          <small>{textFor(lang, 'printTitle')} · {village.id} · atlas-45 · v{version} · {local ? textFor(lang, 'local') : textFor(lang, 'seed')}<br />
            {textFor(lang, 'snapshot')} {observation(published, lang)} · {textFor(lang, 'generated')} {observation(generated, lang)}</small></div>)}
      </header>
      <div className="card-urgent">{languages.map(lang => <p key={lang} lang={lang}><strong>{textFor(lang, 'urgency')}</strong> {textFor(lang, 'urgencyDetail')}</p>)}</div>
      {rows.map(entry => <section className="card-record" key={entry.facility.id}>
        {languages.map(lang => <div lang={lang} key={lang}>
          <h3>{facilityName(entry.facility, lang)} <small>{estimate(entry, lang)}</small></h3>
          <div className="card-fields">{cardFields.map(field => {
            const record = entry.facility.capabilities[field];
            return <div key={field}><strong>{lang === 'en' ? capabilityLabels[field] : capabilityBn[field]}</strong>
              <span>{lang === 'en' ? stateLabels[entry.states[field]] : stateBn[entry.states[field]]}</span>
              <small>{observation(record.verified_at, lang)}</small></div>;
          })}</div>
        </div>)}
      </section>)}
      <footer>{languages.map(lang => <p key={lang} lang={lang}>{textFor(lang, 'cached')} {textFor(lang, 'noContact')} {textFor(lang, 'directoryHelp')}</p>)}
        <small>SHA-256 {digest.slice(0, 16)} · {i + 1}/{pages.length}</small>
      </footer>
    </article>)}
  </>;
}
