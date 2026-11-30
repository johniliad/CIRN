import { useEffect, useState } from 'react';
import { checkOfflineReadiness, installOfflineBundle, type OfflineReadiness } from '@/offline/readiness';
import { fetchNetworkOfflineManifest, inspectOfflineCaches, offlineManifestFingerprint, rollbackIncompleteUpdate, stageOfflineUpdate } from '@/offline/update';

export function useOfflineState(): OfflineReadiness {
  const [state, setState] = useState<OfflineReadiness>('NOT_INSTALLED');
  useEffect(() => {
    let cancelled = false;
    const publish = (next: OfflineReadiness): void => {
      if (!cancelled) setState(next);
    };

    async function synchronize(): Promise<void> {
      try {
        const networkManifest = await fetchNetworkOfflineManifest();
        let inspection = await inspectOfflineCaches();
        let current = inspection.current;

        if (!current.complete && inspection.backup.complete) {
          publish('ROLLBACK_REQUIRED');
          const rollback = await rollbackIncompleteUpdate();
          if (rollback.rolledBack) {
            inspection = await inspectOfflineCaches();
            current = inspection.current;
          }
        }

        if (!current.complete) {
          if (!networkManifest) {
            publish(current.present ? 'FAILED' : 'NOT_INSTALLED');
            return;
          }
          publish('DOWNLOADING');
          await installOfflineBundle(networkManifest, () => undefined);
          const installed = await inspectOfflineCaches();
          if (!installed.current.complete || !installed.current.manifest) {
            publish('FAILED');
            return;
          }
          current = installed.current;
        }

        if (!networkManifest) {
          publish(current.complete ? 'READY' : 'FAILED');
          return;
        }

        const currentManifest = current.manifest;
        if (!currentManifest) {
          publish('FAILED');
          return;
        }
        const verified = await checkOfflineReadiness(currentManifest);
        if (verified.state !== 'READY') {
          publish('FAILED');
          return;
        }
        const [currentFingerprint, networkFingerprint] = await Promise.all([
          offlineManifestFingerprint(currentManifest),
          offlineManifestFingerprint(networkManifest)
        ]);
        if (currentFingerprint === networkFingerprint) {
          publish('READY');
          return;
        }

        publish('UPDATE_AVAILABLE');
        const refreshed = await inspectOfflineCaches();
        const stagedFingerprint = refreshed.staging.manifest ? await offlineManifestFingerprint(refreshed.staging.manifest) : null;
        if (refreshed.staging.complete && stagedFingerprint === networkFingerprint) {
          publish('UPDATE_STAGED');
          return;
        }
        const staged = await stageOfflineUpdate(networkManifest);
        publish(staged.ok ? 'UPDATE_STAGED' : 'UPDATE_FAILED');
      } catch {
        publish('FAILED');
      }
    }

    void synchronize();
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
