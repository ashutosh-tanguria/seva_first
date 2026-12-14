import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Language } from '../community/content';
import { placeName, type Place, type Point, type Region } from './region';

export function GeoMap({ region, language, selected, location, route, showFacilities, showBridges, select, compact }: {
  region: Region; language: Language; selected?: Place; location?: { point: Point; accuracy: number };
  route?: readonly Point[]; showFacilities: boolean; showBridges: boolean; select: (place: Place) => void; compact?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(undefined);
  const moveTo = useRef(select);
  moveTo.current = select;
  const [south, west, north, east] = region.bounds;
  const fit = useRef(() => {});

  useEffect(() => {
    if (!container.current) return;
    const bounds = L.latLngBounds([south, west], [north, east]);
    const instance = L.map(container.current, {
      zoomControl: false, attributionControl: false, preferCanvas: true, scrollWheelZoom: false,
      minZoom: 10, maxZoom: 17, maxBounds: bounds.pad(0.35), maxBoundsViscosity: 0.9,
      zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false,
    });
    map.current = instance;
    fit.current = () => instance.fitBounds(bounds, { padding: [compact ? 9 : 28, compact ? 9 : 28], animate: false });
    const center = region.places.find(place => place.name === 'Ghatal' && place.kind === 'settlement');
    if (center) instance.setView(center.point, 13, { animate: false });
    else fit.current();
    const observer = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
    observer.observe(container.current);
    L.control.scale({ imperial: false, maxWidth: 75 }).addTo(instance);
    const layers = L.layerGroup().addTo(instance);
    const paths = region.features.filter(f => f.kind !== 'road');
    paths.filter(f => f.kind === 'water').forEach(f => L.polygon(f.points, {
      stroke: false, fillColor: '#9acbdc', fillOpacity: 0.9, interactive: false,
    }).addTo(layers));
    paths.filter(f => f.kind === 'river').forEach(f => L.polyline(f.points, {
      color: '#89c0d6', weight: 7, opacity: 0.94, smoothFactor: 0.9, interactive: false,
    }).addTo(layers));
    const roads = region.features.filter(f => f.kind === 'road')
      .sort((a, b) => Number(mainRoad(a.road)) - Number(mainRoad(b.road)));
    for (const f of roads) {
      const main = mainRoad(f.road);
      const points = f.refs.map(id => region.nodes[id]);
      L.polyline(points, { color: main ? '#baa575' : '#a7b9af', weight: main ? 6.5 : 3.4,
        opacity: 0.88, interactive: false }).addTo(layers);
      L.polyline(points, { color: main ? '#fff0bc' : '#ffffff', weight: main ? 4.5 : 2.2,
        opacity: 1, interactive: false }).addTo(layers);
    }
    return () => { observer.disconnect(); instance.remove(); map.current = undefined; };
  }, [region, south, west, north, east, compact]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const markers = L.layerGroup().addTo(instance);
    function draw() {
      if (!instance) return;
      markers.clearLayers();
      const hospitals = new Map<string, Place[]>();
      for (const p of region.places) {
        if (p.kind === 'settlement' || p.id === selected?.id) {
          if (p.kind === 'settlement' || showFacilities) marker(p);
        } else if (showFacilities) {
          const pt = instance.project(p.point);
          const cluster = instance.getZoom() < 15 ? `${Math.round(pt.x / 45)}:${Math.round(pt.y / 45)}` : p.id;
          hospitals.set(cluster, [...(hospitals.get(cluster) ?? []), p]);
        }
      }
      for (const group of hospitals.values()) {
        if (group.length === 1) { marker(group[0]); continue; }
        const title = language === 'bn' ? `${group.length} স্বাস্থ্যকেন্দ্র`
          : language === 'hi' ? `${group.length} स्वास्थ्य केंद्र` : `${group.length} mapped facilities`;
        L.marker(group[0].point, { title, alt: title, icon: L.divIcon({
          className: 'geo-marker geo-cluster', html: String(group.length), iconSize: [40, 40],
        }) }).on('click', () => instance.setView(group[0].point, 15, { animate: false })).addTo(markers);
      }
      function marker(p: Place) {
        const title = placeName(p, language);
        const settlement = p.kind === 'settlement';
        const el = document.createElement('span');
        el.textContent = settlement ? title : '+';
        L.marker(p.point, { title, alt: title, zIndexOffset: p.id === selected?.id ? 1000 : settlement ? 5 : 20,
          icon: L.divIcon({ className: `geo-marker ${settlement ? 'geo-town' : 'geo-care'} ${p.id === selected?.id ? 'geo-picked' : ''}`,
            html: el, iconSize: [44, 44] }),
        }).on('click', () => moveTo.current(p)).addTo(markers);
      }
    }
    draw();
    instance.on('zoomend', draw);
    return () => { instance.off('zoomend', draw); markers.remove(); };
  }, [region, language, selected, showFacilities, compact]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const overlay = L.layerGroup().addTo(instance);
    if (showBridges) {
      for (const f of region.features) {
        if (f.kind !== 'road' || !f.bridge) continue;
        L.polyline(f.refs.map(id => region.nodes[id]), {
          color: '#914b14', weight: 5, interactive: false,
        }).addTo(overlay);
      }
    }
    if (route?.length) {
      const path = [...route];
      L.polyline(path, { color: 'white', weight: 9, interactive: false }).addTo(overlay);
      L.polyline(path, { color: '#0a6467', weight: 5, interactive: false }).addTo(overlay);
      for (const point of [path[0], path[path.length - 1]]) {
        L.circleMarker(point, { radius: 6, fillColor: '#0a6467', fillOpacity: 1, color: '#fff', weight: 2, interactive: false }).addTo(overlay);
      }
    }
    if (location) {
      L.circle(location.point, { radius: Math.min(location.accuracy, 2000), color: '#1868b0', weight: 1, interactive: false }).addTo(overlay);
      L.circleMarker(location.point, { radius: 7, color: 'white', weight: 2, fillColor: '#1868b0', fillOpacity: 1, interactive: false }).addTo(overlay);
    }
    return () => { overlay.remove(); };
  }, [region, route, location, showBridges, compact]);

  useEffect(() => {
    if (selected) map.current?.setView(selected.point, Math.max(map.current.getZoom(), 14), { animate: false });
  }, [selected, compact]);
  useEffect(() => {
    if (location) map.current?.setView(location.point, 14, { animate: false });
  }, [location, compact]);
  useEffect(() => {
    if (route?.length) map.current?.fitBounds(L.latLngBounds([...route]), { padding: [36, 36], maxZoom: 15, animate: false });
  }, [route, compact]);

  return <div className={`geo-map ${compact ? 'geo-compact' : ''}`}>
    <div className="geo-canvas" ref={container} role="region" aria-label={language === 'bn' ? 'ঘাটালের মানচিত্র' : language === 'hi' ? 'घाटाल का मानचित्र' : 'Interactive Ghatal map'} aria-roledescription="map" />
    <div className="geo-tools">
      <button type="button" aria-label={language === 'bn' ? 'বড় করুন' : language === 'hi' ? 'ज़ूम इन' : 'Zoom in'} onClick={() => map.current?.zoomIn()}>+</button>
      <button type="button" aria-label={language === 'bn' ? 'ছোট করুন' : language === 'hi' ? 'ज़ूम आउट' : 'Zoom out'} onClick={() => map.current?.zoomOut()}>−</button>
      <button type="button" aria-label={language === 'bn' ? 'পুরো এলাকা' : language === 'hi' ? 'पूरा क्षेत्र दिखाएँ' : 'Fit region'} onClick={() => fit.current()}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" /></svg>
      </button>
    </div>
    <a className="geo-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a>
  </div>;
}

const mainRoad = (kind: string) => ['trunk', 'primary', 'secondary', 'tertiary'].includes(kind);
