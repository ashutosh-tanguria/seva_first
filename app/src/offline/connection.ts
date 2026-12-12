import { useEffect, useRef, useState } from 'react';
import { createLatestProbe, type ProbeResult } from '../../../reference-code/connectivity.mjs';

type State = ProbeResult['status'] | 'checking' | 'offline_hint';
const labels: Record<State, string> = {
  checking: 'Checking backend', reachable: 'Backend reachable', reachable_slow: 'Backend reachable · slow',
  unreachable: 'Backend unreachable', offline_hint: 'Browser reports offline',
  unverified_response: 'Unexpected backend response', not_supported: 'Backend check unsupported',
};

export function useConnection(onRecovery: () => void) {
  const [status, setStatus] = useState<State>('checking');
  const [result, setResult] = useState<ProbeResult>();
  const [lastSuccess, setLastSuccess] = useState<string>();
  const check = useRef(() => {});
  const recovery = useRef(onRecovery);
  recovery.current = onRecovery;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let previouslyFailed = false;
    const delays = [5, 10, 20, 30, 60];
    const probe = createLatestProbe(value => {
      setStatus(!navigator.onLine && value.status === 'unreachable' ? 'offline_hint' : value.status);
      setResult(value);
      if (value.status === 'reachable' || value.status === 'reachable_slow') {
        setLastSuccess(value.checked_at);
        failures = 0;
        if (previouslyFailed) recovery.current();
        previouslyFailed = false;
      } else {
        failures++;
        previouslyFailed = true;
      }
      const delay = failures ? delays[Math.min(failures - 1, delays.length - 1)] : 30;
      if (document.visibilityState === 'visible' && navigator.onLine) timer = setTimeout(() => run(false), delay * 1000);
    });
    function run(visibleFeedback: boolean) {
      clearTimeout(timer);
      if (visibleFeedback) setStatus('checking');
      void probe.check();
    }
    function offline() {
      clearTimeout(timer);
      probe.stop();
      previouslyFailed = true;
      setStatus('offline_hint');
    }
    function online() { run(true); }
    function visibility() {
      clearTimeout(timer);
      if (document.visibilityState === 'visible' && navigator.onLine) run(false);
      else probe.stop();
    }
    check.current = online;
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('focus', visibility);
    if (navigator.onLine) run(true);
    else offline();
    return () => {
      clearTimeout(timer);
      probe.stop();
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('focus', visibility);
    };
  }, []);
  return { status, label: labels[status], result, lastSuccess, check: () => check.current() };
}
