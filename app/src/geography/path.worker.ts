import { geographicPath } from './paths';
import type { Point, Region } from './region';

self.onmessage = ({ data }: MessageEvent<{ region: Region; from: Point; to: Point }>) => {
  self.postMessage(geographicPath(data.region, data.from, data.to));
};
