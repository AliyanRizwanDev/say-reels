import { useCallback, useEffect, useRef, useState } from 'react';
import type { Reel } from './reel.ts';
import { getReel, saveReel } from './store.ts';

/** Loads one reel and saves changes half a second after the last edit. */
export function useReel(id: string) {
  const [reel, setReel] = useState<Reel | null | undefined>(undefined);
  const [saved, setSaved] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef<Reel | null>(null);

  useEffect(() => {
    let live = true;
    getReel(id).then((r) => {
      if (!live) return;
      latest.current = r ?? null;
      setReel(r ?? null);
    });
    return () => {
      live = false;
    };
  }, [id]);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (latest.current) await saveReel(latest.current);
    setSaved(true);
  }, []);

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      void flush();
    };
  }, [flush]);

  const update = useCallback((change: Partial<Reel> | ((r: Reel) => Partial<Reel>)) => {
    setReel((r) => {
      if (!r) return r;
      const next = { ...r, ...(typeof change === 'function' ? change(r) : change), updatedAt: Date.now() };
      latest.current = next;
      return next;
    });
    setSaved(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 500);
  }, [flush]);

  return { reel, update, saved, flush };
}
