import { useEffect, useState } from 'react';
import type { PlannerJob, PlannerReply } from './domain/planner.worker';

export function usePlannerJob(job: PlannerJob | null) {
  const [settled, setSettled] = useState<{ job: PlannerJob; reply: PlannerReply } | null>(null);
  useEffect(() => {
    if (!job) return;
    let worker: Worker | undefined;
    let active = true;
    const finish = (reply: PlannerReply) => {
      if (!active) return;
      active = false;
      worker?.terminate();
      setSettled({ job, reply });
    };
    try {
      worker = new Worker(new URL('./domain/planner.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = event => finish(event.data);
      worker.onerror = () => finish({ type: 'error', message: 'Planning worker failed to run' });
      worker.onmessageerror = () => finish({ type: 'error', message: 'Planning result could not be read' });
      worker.postMessage(job);
    } catch (error) {
      finish({ type: 'error', message: error instanceof Error ? error.message : 'Planning worker is unavailable' });
    }
    return () => {
      active = false;
      worker?.terminate();
    };
  }, [job]);
  return job && settled?.job === job ? settled.reply : null;
}
