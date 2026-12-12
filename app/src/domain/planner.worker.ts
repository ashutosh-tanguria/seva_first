import type { Scenario, Snapshot, Tier } from './model';
import { optimize, type OptimizationOptions, type OptimizationResult } from './optimization';
import { planningReport } from './scenarios';
import { validateSnapshot } from './validation';

export interface ReportJob { type: 'report'; snapshot: Snapshot; tier: Tier; threshold: number; scenario: Scenario; selected: readonly string[] }
export interface OptimizeJob { type: 'optimize'; snapshot: Snapshot; options: OptimizationOptions }
export type PlannerJob = ReportJob | OptimizeJob;
export type PlannerReply =
  | { type: 'report'; value: ReturnType<typeof planningReport> }
  | { type: 'optimize'; value: OptimizationResult }
  | { type: 'error'; message: string };

self.onmessage = ({ data }: MessageEvent<PlannerJob>) => {
  try {
    const snapshot = validateSnapshot(data.snapshot);
    const result: PlannerReply = data.type === 'report'
      ? { type: 'report', value: planningReport(snapshot, data.tier, data.threshold, data.scenario, data.selected) }
      : { type: 'optimize', value: optimize(snapshot, data.options) };
    self.postMessage(result);
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Planning calculation failed' } satisfies PlannerReply);
  }
};
