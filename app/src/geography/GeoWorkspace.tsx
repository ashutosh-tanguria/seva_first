import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Language } from '../community/content';
import { Icon } from '../planner/presentation';
import { geoText } from './copy';
import { GeoMap } from './GeoMap';
import { districtDirectory, publishedContacts } from './publishedContacts';
import type { GeographyPath } from './paths';
import { covers, ghatal, placeName, searchPlaces, validPoint, type Place, type Point, type Region } from './region';
import { useRegion } from './useRegion';
import './geography.css';

export type GeoMode = 'map' | 'facilities' | 'planner';
type GeoLocation = { point: Point; accuracy: number };
type LocateState = 'locating' | 'denied' | 'timeout' | 'unavailable' | 'outside' | 'coarse' | 'found';

export function GeoWorkspace({ language, mode, area, onArea, focusId, onMap }: {
  language: Language; mode: GeoMode; area?: string; onArea?: (name: string) => void;
  focusId?: string; onMap?: (place: string) => void;
}) {
  const data = useRegion();
  const { region } = data;
  const t = (k: Parameters<typeof geoText>[1]) => geoText(language, k);
  const [query, search] = useState('');
  const [searching, setSearching] = useState(false);
  const [selection, select] = useState<Place>();
  const [location, setLocation] = useState<GeoLocation>();
  const [sharing, setSharing] = useState<'locationCopied' | 'shareUnavailable'>();
  const [locateState, setLocateState] = useState<LocateState>();
  const [showFacilities, setShowFacilities] = useState(true);
  const [showBridges, setShowBridges] = useState(false);
  const details = useRef<HTMLHeadingElement>(null);
  const focusDetails = useRef(false);
  const planner = mode === 'planner';
  const facilities = mode === 'facilities';
  const sorted = [...(region?.places ?? [])].sort((a, b) => Number(a.kind !== 'settlement') - Number(b.kind !== 'settlement')
    || placeName(a, language).localeCompare(placeName(b, language), language));
  const matches = searchPlaces(sorted, query);
  const facilityMatches = searchPlaces(sorted.filter(p => p.kind !== 'settlement'), query);
  const possibleAreas = searchPlaces(sorted.filter(p => p.kind === 'settlement'), query);
  const selected = selection ?? (focusId ? region?.places.find(p => p.id === focusId) : undefined);
  const mapFocus = selected ?? (!facilities && area
    ? region?.places.find(p => p.kind === 'settlement' && placeName(p, language) === area) : undefined);
  const contact = selected ? publishedContacts[selected.id] : undefined;
  const [hideDetails, setHideDetails] = useState(false);

  useEffect(() => {
    if (selected && focusDetails.current) {
      details.current?.focus({ preventScroll: true });
      focusDetails.current = false;
    }
  }, [selected, hideDetails]);

  function pick(place: Place, focus = true) {
    select(place);
    setHideDetails(false);
    if (place.kind !== 'settlement') setShowFacilities(true);
    focusDetails.current = focus;
    setSearching(false);
    if (!facilities) search('');
  }

  function locate() {
    if (!region || !navigator.geolocation) { setLocateState('unavailable'); return; }
    setLocation(undefined);
    setSharing(undefined);
    setLocateState('locating');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const point: Point = [coords.latitude, coords.longitude];
      if (!validPoint(point) || !Number.isFinite(coords.accuracy) || coords.accuracy < 0) {
        setLocateState('unavailable'); return;
      }
      if (!covers(region.bounds, point)) { setLocateState('outside'); return; }
      setLocation({ point, accuracy: coords.accuracy });
      setLocateState(coords.accuracy > 1000 ? 'coarse' : 'found');
    }, error => setLocateState(error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable'),
    { timeout: 9000, maximumAge: 0, enableHighAccuracy: false });
  }

  async function shareLocation() {
    if (!location) return;
    const point = location.point.map(value => value.toFixed(4)).join(', ');
    setSharing(undefined);
    try {
      const text = `${t('region')} · ${point}`;
      if (window.AtlasAndroid) window.AtlasAndroid.share(text);
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setSharing('locationCopied'); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setSharing('shareUnavailable');
    }
  }

  return <section className={`geo-workspace ${facilities ? 'geo-directory' : ''} ${planner ? 'geo-planner' : ''}`}
    aria-label={t(facilities ? 'facilities' : 'map')}>
    <header className="geo-header">
      <div><div className="eyebrow">{t('geography')}</div><h2>{t(facilities ? 'facilities' : 'region')}</h2><p>{t('notice')}</p></div>
      {area && <span className="geo-area" title={t('selected')}><Icon name="villages" size={16} /> {area}</span>}
    </header>
    {data.problem && <p className="geo-message" role="alert">{t(data.problem)} {data.problem === 'load' &&
      <button className="button subtle" onClick={data.retry}>{t('retry')}</button>}</p>}
    {data.loading && <p className="geo-message" role="status">{t('mapLoading')}</p>}
    {region && <>
      <div className="geo-controls">
        <form className="geo-search" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setSearching(false);
        }} onSubmit={(event: FormEvent) => { event.preventDefault(); if (matches.length && !facilities) pick(matches[0]); }}>
          <label className="visually-hidden" htmlFor="geo-search">{t('places')}</label><Icon name="search" />
          <input id="geo-search" type="search" value={query} placeholder={t('placeholder')} autoComplete="off"
            onFocus={() => setSearching(true)} onChange={event => { search(event.target.value); setSearching(true); }}
            onKeyDown={event => { if (event.key === 'Escape') setSearching(false); }} />
          {query && <button type="button" className="geo-clear-search" aria-label={language === 'bn' ? 'খোঁজ মুছুন' : language === 'hi' ? 'खोज साफ़ करें' : 'Clear search'}
            onClick={() => { search(''); setSearching(false); }}><Icon name="close" size={16} /></button>}
          {!facilities && searching && <div className="geo-results" aria-label={t('places')}>
            {matches.length ? matches.map(p => <button type="button" key={p.id} onClick={() => pick(p)}>
              <Icon name={p.kind === 'settlement' ? 'villages' : 'facilities'} /><span>{placeName(p, language)}<small>{t(p.kind)}</small></span>
            </button>) : <p role="status">{t('noResults')}</p>}
          </div>}
        </form>
        {!facilities && <button className="button subtle geo-locate" onClick={locate} disabled={locateState === 'locating'}>
          <Icon name="locate" /> {t('location')}
        </button>}
      </div>
      {locateState && <div className="geo-location">
        <p role="status">{t(locateState)} {sharing && t(sharing)}</p>
        {location && <div className="export-actions">
          <button className="button subtle" onClick={() => { setLocation(undefined); setLocateState(undefined); setSharing(undefined); }}>{t('clear')}</button>
          <button className="button subtle" onClick={() => void shareLocation()}>{t('shareLocation')}</button>
        </div>}
      </div>}
      {facilities ? <>
        {query && possibleAreas.length > 0 && <div className="geo-area-matches">{possibleAreas.map(place =>
          <button className="button subtle" key={place.id} onClick={() => onArea?.(placeName(place, 'en'))}>
            <Icon name="villages" /> {t('setArea')} · {placeName(place, language)}
          </button>)}</div>}
        {facilityMatches.length === 0 && !possibleAreas.length && <p className="geo-message" role="status">{t('noResults')}</p>}
        <div className="geo-facility-list">{(possibleAreas.length && query ? sorted.filter(p => p.kind !== 'settlement') : facilityMatches).map(p =>
          <button type="button" key={p.id} onClick={() => pick(p)} aria-pressed={selected?.id === p.id && !hideDetails}>
            <span className="geo-facility-icon"><Icon name="facilities" size={23} /></span>
            <span><strong>{placeName(p, language)}</strong><small>{t(p.kind)} · {t('unverifiedTag')}</small></span>
            <Icon name="arrow" />
          </button>)}</div>
      </> : planner ? <PlannerMap key={region.version} region={region} language={language} selected={selected} location={location}
        showFacilities={showFacilities} showBridges={showBridges} select={pick} /> :
        <><GeoMap region={region} language={language} selected={mapFocus} location={location} showFacilities={showFacilities}
          showBridges={showBridges} select={pick} compact />
        <div className="geo-legend" aria-label={t('map')}>
          <span><i className="geo-leg-care">+</i> {t('legendFacility')}</span>
          <span><i className="geo-leg-area" /> {t('legendArea')}</span>
          <span><i className="geo-leg-road" /> {t('legendRoad')}</span>
          <span><i className="geo-leg-river" /> {t('legendRiver')}</span>
        </div></>}
      {selected && !hideDetails && <section className="geo-detail" aria-label={placeName(selected, language)}>
        <button className="geo-close" type="button" aria-label={t('close')} onClick={() => {
          setHideDetails(true);
          document.getElementById('geo-search')?.focus();
          setSearching(false);
        }}><Icon name="close" /></button>
        <div className="eyebrow">{t(selected.kind)}</div>
        <h3 ref={details} tabIndex={-1}>{placeName(selected, language)}</h3>
        {selected.kind !== 'settlement' && <>
          <p>{t('notice')}</p>
          {contact ? <p>{t('publishedPhone')} <strong dir="ltr">{contact}</strong><br />
            <a href={districtDirectory}>{t('directorySource')}</a></p> : <p>{t('noContacts')}</p>}
        </>}
        {onArea && selected.kind === 'settlement' && <button className="button primary" onClick={() => onArea(placeName(selected, 'en'))}>{t('setArea')}</button>}
        {onMap && facilities && <button className="button subtle" onClick={() => onMap(selected.id)}>{t('seeMap')}</button>}
        {planner && <small>{selected.point.map(value => value.toFixed(5)).join(', ')} · {selected.id}</small>}
      </section>}
      {planner && <div className="geo-layers">
        <label><input type="checkbox" checked={showFacilities} onChange={event => setShowFacilities(event.target.checked)} /> Mapped facilities</label>
        <label><input type="checkbox" checked={showBridges} onChange={event => setShowBridges(event.target.checked)} /> Mapped bridges</label>
        <span>Extract {region.sourceDate.slice(0, 10)} · v{region.version} · <a href={region.source}>Overpass source</a></span>
      </div>}
      {!facilities && <div className="geo-package">
        {data.saved ? <strong role="status"><Icon name="download" /> {t('saved')}</strong> :
          <button className="button subtle" disabled={data.busy} onClick={() => void data.save()}>
            <Icon name="download" /> {data.busy ? t('saving') : t('keep')} · {Math.ceil(ghatal.bytes / 1024)} KiB
          </button>}
        <details><summary>{t('packages')}</summary><div>
          {window.AtlasAndroid ? <button className="button subtle" onClick={() => window.AtlasAndroid?.saveMap(`ghatal-v${ghatal.version}.json`)}>{t('export')}</button>
            : <a className="button subtle" href={ghatal.file} download>{t('export')}</a>}
          <label className="button subtle geo-import">{t('importFile')}
            <input type="file" accept=".json,application/json" disabled={data.busy} onChange={event => {
              const file = event.target.files?.[0];
              if (file) void data.save(file);
              event.target.value = '';
            }} />
          </label>
          {data.saved && <button className="button subtle" disabled={data.busy} onClick={() => {
            if (window.confirm(t('removeAsk'))) void data.remove();
          }}>{t('remove')}</button>}
        </div></details>
      </div>}
    </>}
  </section>;
}

function PlannerMap({ region, language, selected, location, showFacilities, showBridges, select }: {
  region: Region; language: Language; selected?: Place; location?: GeoLocation; showFacilities: boolean;
  showBridges: boolean; select: (place: Place) => void;
}) {
  const places = region.places.filter(p => p.kind === 'settlement').sort((a, b) => b.point[0] - a.point[0]);
  const [from, setFrom] = useState(places[0]?.id ?? '');
  const [to, setTo] = useState(places[1]?.id ?? '');
  const [result, setResult] = useState<GeographyPath>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const job = useRef<Worker>(undefined);
  function cancel() { job.current?.terminate(); job.current = undefined; }
  useEffect(() => cancel, []);
  function clear() { cancel(); setResult(undefined); setFailed(false); setBusy(false); }
  function calculate(event: FormEvent) {
    event.preventDefault();
    clear();
    const start = places.find(p => p.id === from);
    const end = places.find(p => p.id === to);
    if (!start || !end || from === to) return;
    try {
      const worker = new Worker(new URL('./path.worker.ts', import.meta.url), { type: 'module' });
      job.current = worker;
      setBusy(true);
      worker.onmessage = ({ data }: MessageEvent<GeographyPath>) => { clear(); setResult(data); };
      worker.onerror = () => { clear(); setFailed(true); };
      worker.postMessage({ region, from: start.point, to: end.point });
    } catch { setFailed(true); }
  }
  return <>
    <GeoMap region={region} language={language} selected={selected} location={location} route={result?.status === 'ok' ? result.points : undefined}
      showFacilities={showFacilities} showBridges={showBridges} select={select} />
    <div className="geo-legend" aria-label={geoText(language, 'map')}>
      <span><i className="geo-leg-care">+</i> {geoText(language, 'legendFacility')}</span>
      <span><i className="geo-leg-area" /> {geoText(language, 'legendArea')}</span>
      <span><i className="geo-leg-road" /> {geoText(language, 'legendRoad')}</span>
      <span><i className="geo-leg-river" /> {geoText(language, 'legendRiver')}</span>
    </div>
    <details className="geo-route">
      <summary>Inspect mapped road connectivity</summary>
      <form onSubmit={calculate}>
        <label>Origin<select value={from} onChange={e => { setFrom(e.target.value); clear(); }}>{places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Destination<select value={to} onChange={e => { setTo(e.target.value); clear(); }}>{places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button className="button primary" disabled={from === to || !from || !to || busy}>Calculate road distance</button>
        {busy && <button type="button" className="button subtle" onClick={clear}>Cancel</button>}
      </form>
      <p>Uses selected mapped roads and one-way tags. Coverage is incomplete and turn restrictions are unmodelled. For geographic planning only.</p>
      <p role="status">{busy ? 'Calculating road distance…' : failed ? 'The route calculation failed. Try again.' :
        result?.status === 'ok' ? `${(result.distance / 1000).toFixed(2)} km of mapped road · endpoint offsets ${result.offsets.join(' m and ')} m`
          : result?.status === 'no-snap' ? 'A locality is too far from a modelled road.' : result?.status === 'same-node'
            ? 'Both localities are closest to the same mapped road point.' : result ? 'No directed route within this extract.' : ''}</p>
    </details>
  </>;
}
