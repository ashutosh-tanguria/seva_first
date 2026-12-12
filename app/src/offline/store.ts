import { verify, type ReadyPackage, type StoredPackage } from './package';

export interface RegistryChange {
  facility: string; field: string; before: unknown; after: unknown;
  reviewedAt: string; reason: string; revision: number;
}
export interface Slot {
  remote?: StoredPackage; previous?: StoredPackage; highest?: { version: number; digest: string };
  local?: StoredPackage; localPrevious?: StoredPackage; useLocal?: boolean; rolledBack?: boolean;
  audit?: RegistryChange[];
}
export interface Installed {
  active?: ReadyPackage; remote?: ReadyPackage; previous?: ReadyPackage; local?: ReadyPackage;
  localPrevious?: ReadyPackage; issue?: string; usingLocal: boolean; rolledBack: boolean; audit: RegistryChange[];
}
export const digest = (pack?: StoredPackage) => pack?.manifest?.entries?.[0]?.sha256;
export const selected = (slot: Slot) => slot.useLocal ? slot.local : slot.remote;
let connection: Promise<IDBDatabase> | undefined;

function database() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('readiness-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('directory');
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); connection = undefined; };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Offline database is blocked by another browser tab.'));
    });
    void connection.catch(() => { connection = undefined; });
  }
  return connection;
}

export async function readValue<T>(key: string): Promise<T | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction('directory').objectStore('directory').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function changeValue<T>(key: string, change: (previous: T | undefined) => T | undefined) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('directory', 'readwrite');
    const store = tx.objectStore('directory');
    const read = store.get(key);
    let issue: unknown;
    read.onsuccess = () => {
      try {
        const value = change(read.result);
        if (value === undefined) store.delete(key);
        else store.put(value, key);
      } catch (error) {
        issue = error;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(issue ?? tx.error ?? new Error('Offline transaction interrupted.'));
    tx.onerror = () => {};
  });
}

export function mutateSlot(id: string, change: (slot: Slot) => Slot) {
  return changeValue<Slot>(id, slot => change(slot ?? {}));
}

export async function installed(id: string): Promise<Installed> {
  const slot = await readValue<Slot>(id) ?? {};
  const outcomes = await Promise.allSettled([slot.remote, slot.previous, slot.local, slot.localPrevious]
    .map(pack => pack ? verify(pack, id) : undefined));
  const [remote, previous, local, localPrevious] = outcomes.map(outcome => outcome.status === 'fulfilled' ? outcome.value : undefined);
  const active = slot.useLocal ? local ?? localPrevious ?? remote ?? previous : remote ?? previous;
  const issue = outcomes.some(outcome => outcome.status === 'rejected') ? active
    ? 'A saved package failed validation. Showing a valid fallback when available.'
    : 'Saved packages failed validation. Download or import a valid package.' : undefined;
  return { active, remote, previous, local, localPrevious, issue, usingLocal: Boolean(active && (active === local || active === localPrevious)),
    rolledBack: Boolean(slot.rolledBack || (!remote && previous)), audit: slot.audit ?? [] };
}

export async function activateRemote(pack: ReadyPackage) {
  const id = pack.manifest.dataset_id;
  const next = { version: pack.manifest.version, digest: digest(pack)! };
  // Verify the retained checkpoint outside the transaction and compare its identity on write.
  const before = await installed(id);
  return mutateSlot(id, slot => {
    if (slot.highest && next.version < slot.highest.version) throw new Error('Publisher version regressed. Existing package retained.');
    if (slot.highest && next.version === slot.highest.version && next.digest !== slot.highest.digest) {
      throw new Error('Publisher version conflicts with a previously validated digest.');
    }
    if (before.remote && next.version === slot.remote?.manifest.version && next.digest === digest(slot.remote) && !slot.rolledBack) return slot;
    const previous = slot.rolledBack || next.version === slot.highest?.version
      ? slot.previous : digest(before.remote) === digest(slot.remote) && before.remote ? slot.remote : slot.previous;
    const { manifest, content, syncedAt } = pack;
    return { ...slot, remote: { manifest, content, syncedAt }, previous, highest: next, rolledBack: false };
  });
}

export async function rollback(id: string) {
  const previous = (await installed(id)).previous;
  if (!previous) throw new Error('No validated previous publisher package.');
  return mutateSlot(id, slot => {
    if (digest(slot.previous) !== digest(previous)) throw new Error('Previous package changed in another tab.');
    return { ...slot, remote: slot.previous, previous: slot.remote, useLocal: false, rolledBack: true };
  });
}
