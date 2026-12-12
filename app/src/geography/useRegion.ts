import { useEffect, useState } from 'react';
import { changeValue, readValue } from '../offline/store';
import { fetchRegion, ghatal, regionSlot, verifyRegion, type Region } from './region';

export function useRegion() {
  const [region, setRegion] = useState<Region>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<'stored' | 'load' | 'save' | 'import'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    async function load() {
      let retained: ArrayBuffer | undefined;
      try {
        retained = await readValue<ArrayBuffer>(regionSlot);
        if (retained) {
          const data = await verifyRegion(retained);
          if (current) { setRegion(data); setSaved(true); }
          return;
        }
      } catch {
        if (current && retained) { setProblem('stored'); setSaved(false); }
      }
      const { data } = await fetchRegion();
      if (current) setRegion(data);
    }
    void load().catch(() => { if (current) setProblem('load'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [attempt]);

  async function save(file?: File) {
    setBusy(true);
    setProblem(undefined);
    try {
      if (file && file.size !== ghatal.bytes) throw new Error('Invalid package size.');
      const bytes = file ? await file.arrayBuffer() : (await fetchRegion()).bytes;
      const data = await verifyRegion(bytes);
      await changeValue<ArrayBuffer>(regionSlot, () => bytes);
      setRegion(data);
      setSaved(true);
    } catch {
      setProblem(file ? 'import' : 'save');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await changeValue<ArrayBuffer>(regionSlot, () => undefined);
      setSaved(false);
      setProblem(undefined);
    } catch {
      setProblem('save');
    } finally {
      setBusy(false);
    }
  }

  return { region, saved, loading, busy, problem, save, remove,
    retry: () => { setProblem(undefined); setAttempt(attempt + 1); } };
}
