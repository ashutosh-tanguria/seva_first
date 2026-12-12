declare module '*reference-code/connectivity.mjs' {
  export interface ProbeResult {
    status: 'reachable' | 'reachable_slow' | 'unreachable' | 'unverified_response' | 'not_supported';
    reason: string;
    checked_at: string;
    latency_ms: number;
    voice_signal: 'unknown';
  }
  export function createLatestProbe(callback: (result: ProbeResult) => void): {
    check(): Promise<ProbeResult>; stop(): void;
  };
}
