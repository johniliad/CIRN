import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { activateVerifiedOfflineUpdate } from '@/offline/update';

const UPDATE_ANNOUNCEMENT = 'A new CIRN version is available. Review the update notice near the top of the page.';

export function ServiceWorkerUpdatePrompt(): React.JSX.Element {
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const updateTimeoutRef = useRef<number | null>(null);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker
  } = useRegisterSW({ immediate: true });

  useEffect(() => () => {
    if (updateTimeoutRef.current !== null) window.clearTimeout(updateTimeoutRef.current);
  }, []);

  async function applyUpdate(): Promise<void> {
    setUpdating(true);
    setUpdateError('');
    try {
      const offlineUpdate = await activateVerifiedOfflineUpdate();
      if (!offlineUpdate.ok) {
        setUpdating(false);
        setUpdateError(`The controlled offline update could not be activated safely. ${offlineUpdate.rolledBack ? 'The previous verified offline bundle was restored. ' : ''}${offlineUpdate.errors[0] ?? ''}`.trim());
        return;
      }
      await updateServiceWorker(true);
      updateTimeoutRef.current = window.setTimeout(() => {
        setUpdating(false);
        setUpdateError('The update did not take control. Reload the tab manually when the incident record has been safeguarded.');
      }, 8_000);
    } catch {
      setUpdating(false);
      setUpdateError('The update could not be applied. Reload the tab manually when the incident record has been safeguarded.');
    }
  }

  return (
    <>
      <div aria-live="polite" className="sr-only">{needRefresh ? UPDATE_ANNOUNCEMENT : ''}</div>
      {needRefresh ? (
        <div className="sw-update" role="region" aria-labelledby="sw-update-title" data-testid="sw-update-notice">
          <div className="sw-update-inner">
            <div>
              <h2 id="sw-update-title">A new CIRN version is available</h2>
              <p>
                Reload when ready. Before reloading during an incident, copy or print the current status report if the record is critical.
                A normal same-tab reload is expected to preserve session data, but CIRN cannot guarantee browser session restoration. The controlled offline asset update is verified before activation.
              </p>
              {updateError ? <p role="alert" className="sw-update-error">{updateError}</p> : null}
            </div>
            <div className="sw-update-actions">
              <button type="button" onClick={() => void applyUpdate()} disabled={updating}>{updating ? 'Updating…' : 'Reload now'}</button>
              <button type="button" className="button-secondary" onClick={() => setNeedRefresh(false)} disabled={updating}>Later</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
