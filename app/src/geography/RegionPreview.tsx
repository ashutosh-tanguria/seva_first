import { useRegion } from './useRegion';
import type { Point } from './region';
import { placeName } from './region';
import type { Language } from '../community/content';

export default function RegionPreview({ language }: { language: Language }) {
  const { region } = useRegion();
  if (!region) return null;
  const n = 22.683;
  const w = 87.658;
  const zoom = 6100;
  const xy = ([lat, lng]: Point) => [(lng - w) * zoom * 0.93, (n - lat) * zoom];
  const coordinates = (points: Point[]) => points.map(p => xy(p).map(v => v.toFixed(1)).join(',')).join(' ');
  return <svg viewBox="0 0 660 210" width="660" height="210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="660" height="210" fill="#e4eee5" />
    {region.features.filter(f => f.kind !== 'road').map(f => f.kind === 'water'
      ? <polygon key={f.id} points={coordinates(f.points)} fill="#a0c9d5" />
      : <polyline key={f.id} points={coordinates(f.points)} fill="none" stroke="#83b6cc" strokeWidth="5" />)}
    {region.features.filter(f => f.kind === 'road').map(f => <polyline key={f.id}
      points={coordinates(f.refs.map(id => region.nodes[id]))} fill="none" stroke={f.road === 'primary' ? '#e3b671' : '#fffdf0'} strokeWidth={f.road === 'primary' ? 3 : 1.7} />)}
    {region.places.filter(p => p.kind === 'settlement').map(p => {
      const [x, y] = xy(p.point);
      return <g key={p.id} transform={`translate(${x} ${y})`}>
        <circle fill="#175754" r="4" />
        <text x="9" y="-4" fill="#143d41" stroke="#edf4ec" strokeWidth="3" paintOrder="stroke" fontSize="16" fontWeight="750">{placeName(p, language)}</text>
      </g>;
    })}
  </svg>;
}
