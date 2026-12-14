import { useCallback, useEffect, useRef, useState } from 'react';
import { datasets } from '../datasets';
import { activateRemote, digest, installed, mutateSlot, resetWorkspace, rollback, type Installed } from './store';
import { fetchPackage, maxBackupBytes, verify, type Backup } from './package';

const ids = datasets.map(item => item.snapshot.dataset_id);
type Status = { busy?: string; error?: string; feedback?: string };
export const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error);

export function useOffline() {
  const [packages, setPackages] = useState<Record<string, Installed>>({});
  const [status, setStatus] = useState<Status>({});
  const [storage, setStorage] = useState('Checking browser storage…');
  const [storageFailed, setStorageFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [shell, setShell] = useState('Checking offline shell…');
  const [shellReady, setShellReady] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker>();
  const [changed, setChanged] = useState(false);
  const channel = useRef<BroadcastChannel | undefined>(undefined);
  const currentPackages = useRef(packages);
  const generation = useRef(0);
  const locked = useRef(false);
  const pendingRecovery = useRef(false);

  const refresh = useCallback(async () => {
    const seq = ++generation.current;
    try {
      const next = Object.fromEntries(await Promise.all(ids.map(async id => [id, await installed(id)] as const)));
      if (seq !== generation.current) return;
      currentPackages.current = next;
      setPackages(next);
      setStorageFailed(false);
      const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
      if (seq !== generation.current) return;
      setStorage(estimate?.usage !== undefined && estimate.quota !== undefined
        ? `${Math.ceil(estimate.usage / 1024).toLocaleString()} KiB used · ${Math.floor(estimate.quota / 1024 / 1024).toLocaleString()} MiB browser quota`
        : 'Browser storage available · quota estimate unavailable');
    } catch (error) {
      if (seq !== generation.current) return;
      currentPackages.current = {};
      setPackages({});
      setStorageFailed(true);
      setStorage(`Offline storage unavailable. ${messageOf(error)}`);
    } finally {
      if (seq === generation.current) setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const bus = typeof BroadcastChannel === 'function' ? new BroadcastChannel('atlas-packages') : undefined;
    channel.current = bus;
    if (bus) bus.onmessage = () => { void refresh(); };
    const onShow = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', onShow);
    void refresh();
    return () => {
      document.removeEventListener('visibilitychange', onShow);
      bus?.close();
      ++generation.current;
    };
  }, [refresh]);

  useEffect(() => {
    if (window.AtlasAndroid) {
      setShell('Offline shell bundled with Android app');
      setShellReady(true);
      return;
    }
    if (!import.meta.env.PROD || !navigator.serviceWorker) {
      setShell('Offline shell requires the production build and localhost or HTTPS.');
      return;
    }
    let disposed = false;
    let reg: ServiceWorkerRegistration | undefined;
    let pending = false;
    let installedWorker: ServiceWorker | null = null;
    const inspect = () => {
      const worker = navigator.serviceWorker.controller;
      if (!worker) return;
      const pipe = new MessageChannel();
      const timer = window.setTimeout(() => {
        pipe.port1.close();
        if (!disposed) { setShellReady(false); setShell('Offline shell could not be confirmed.'); }
      }, 2000);
      pipe.port1.onmessage = ({ data }) => {
        clearTimeout(timer);
        pipe.port1.close();
        if (!disposed) {
          setShellReady(data === true);
          setShell(data === true ? 'Offline shell ready' : 'Offline shell incomplete. Restore the local server and repair the shell.');
        }
      };
      worker.postMessage('shell-status', [pipe.port2]);
    };
    const controllerChanged = () => {
      inspect();
      if (pending) setChanged(true);
      if (reg?.waiting) setWaiting(reg.waiting);
      else setWaiting(undefined);
    };
    const stateChanged = () => {
      if (reg?.waiting) setWaiting(reg.waiting);
      if (installedWorker?.state === 'redundant' && !navigator.serviceWorker.controller) {
        setShell('Offline shell installation failed. Reopen the app when the server is available.');
      }
    };
    const updateFound = () => {
      installedWorker?.removeEventListener('statechange', stateChanged);
      installedWorker = reg?.installing ?? null;
      installedWorker?.addEventListener('statechange', stateChanged);
    };
    navigator.serviceWorker.addEventListener('controllerchange', controllerChanged);
    void navigator.serviceWorker.register('/sw.js').then(value => {
      if (disposed) return;
      reg = value;
      if (value.waiting) setWaiting(value.waiting);
      pending = Boolean(navigator.serviceWorker.controller);
      value.addEventListener('updatefound', updateFound);
      updateFound();
      inspect();
    }).catch(error => { if (!disposed) setShell(`Offline shell unavailable. ${messageOf(error)}`); });
    return () => {
      disposed = true;
      navigator.serviceWorker.removeEventListener('controllerchange', controllerChanged);
      reg?.removeEventListener('updatefound', updateFound);
      installedWorker?.removeEventListener('statechange', stateChanged);
    };
  }, []);

  async function notify() {
    channel.current?.postMessage('changed');
    await refresh();
  }

  async function run(action: () => Promise<string>) {
    if (locked.current) return;
    locked.current = true;
    setStatus({ busy: 'Preparing offline operation…' });
    try {
      const feedback = await action();
      await notify();
      setStatus({ feedback });
    } catch (error) {
      setStatus({ error: messageOf(error) });
    } finally {
      locked.current = false;
      if (pendingRecovery.current) {
        pendingRecovery.current = false;
        recover();
      }
    }
  }

  async function sync(id: string, recovering = false) {
    await run(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15_000);
      try {
        const pack = await fetchPackage(id, busy => setStatus({ busy }), controller.signal);
        controller.signal.throwIfAborted();
        if (recovering && currentPackages.current[id]?.rolledBack) return 'Kept the explicitly selected rollback version.';
        await activateRemote(pack);
        return `${id} v${pack.manifest.version} verified and saved.`;
      } catch (error) {
        if (controller.signal.aborted) throw new Error('Package download timed out. Retry when the backend is available.');
        throw error;
      } finally { clearTimeout(timer); }
    });
  }

  function recover() {
    if (!currentPackages.current['atlas-45']?.active) return;
    if (locked.current) pendingRecovery.current = true;
    else void sync('atlas-45', true);
  }

  function restore(file: File, id: string) {
    return run(async () => {
      if (file.size > maxBackupBytes) throw new Error('Backup exceeds the supported size.');
      const backup: Backup = JSON.parse(await file.text());
      await activateRemote(await verify({ ...backup, syncedAt: new Date().toISOString() }, id));
      return 'Validated backup saved.';
    });
  }

  return { packages, status, storage, storageFailed, loaded, shell, shellReady, waiting, changed,
    updateShell: () => waiting?.postMessage('activate-reviewed-update'),
    repairShell: () => run(async () => {
      const controller = navigator.serviceWorker.controller;
      if (!controller) throw new Error('The offline shell is unavailable. Open the production app while connected.');
      await new Promise<void>((resolve, reject) => {
        const pipe = new MessageChannel();
        const timer = window.setTimeout(() => { pipe.port1.close(); reject(new Error('Offline shell repair timed out.')); }, 8000);
        pipe.port1.onmessage = ({ data }) => {
          clearTimeout(timer);
          pipe.port1.close();
          if (data === true) resolve();
          else reject(new Error('Offline shell repair requires the matching local build and a reachable backend.'));
        };
        controller.postMessage('repair-shell', [pipe.port2]);
      });
      setShellReady(true);
      setShell('Offline shell ready');
      return 'Offline shell repaired.';
    }),
    sync, recover, restore, notify,
    reset: () => run(async () => {
      await resetWorkspace();
      try {
        for (const name of ['village', 'language', 'real-area', 'large-text']) localStorage.removeItem('atlas:' + name);
      } catch { /* optional browser preferences */ }
      return 'Local packages, drafts and publication history cleared. Download the demo pack to start again.';
    }),
    rollback: (id: string) => run(async () => { await rollback(id); return 'Previous publisher version restored.'; }),
    restoreLocalRevision: (id: string) => run(async () => {
      const previous = (await installed(id)).localPrevious;
      if (!previous) throw new Error('No validated previous local publication.');
      await mutateSlot(id, slot => {
        if (digest(slot.localPrevious) !== digest(previous) || slot.localPrevious?.manifest.version !== previous.manifest.version) {
          throw new Error('Local publication changed in another tab.');
        }
        return { ...slot, local: slot.localPrevious, localPrevious: slot.local, useLocal: true };
      });
      return `Previous local publication v${previous.manifest.version} restored.`;
    }),
    switchSource: (id: string, useLocal: boolean) => run(async () => {
      await mutateSlot(id, slot => ({ ...slot, useLocal }));
      return useLocal ? 'Local synthetic publication selected.' : 'Publisher package selected.';
    }),
  };
}

export type Offline = ReturnType<typeof useOffline>;
