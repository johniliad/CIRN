import { useEffect, useState } from 'react';
import type { OfflineManifest } from '@/offline/manifest';
import { checkOfflineReadiness, installOfflineBundle, type OfflineReadiness } from '@/offline/readiness';

export function useOfflineState(): OfflineReadiness {
  const [state, setState] = useState<OfflineReadiness>('NOT_INSTALLED');
  useEffect(() => {
    let cancelled = false;
    async function install(): Promise<void> {
      try {
        let response = await fetch(`${import.meta.env.BASE_URL}offline-manifest.json`, { cache: 'no-store' }).catch(() => null);
        if (!response?.ok && typeof caches !== 'undefined') response = (await (await caches.open('cirn-offline-v1')).match('./offline-manifest.json')) ?? null;
        if (!response?.ok) return;
        const manifest = await response.json() as OfflineManifest;
        const readiness = await checkOfflineReadiness(manifest);
        if (readiness.state === 'READY') {
          if (!cancelled) setState('READY');
          return;
        }
        if (!cancelled) setState('DOWNLOADING');
        await installOfflineBundle(manifest, () => undefined);
        const verified = await checkOfflineReadiness(manifest);
        if (!cancelled) setState(verified.state);
      } catch {
        if (!cancelled) setState('FAILED');
      }
    }
    void install();
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
