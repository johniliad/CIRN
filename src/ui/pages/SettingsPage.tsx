import { useEffect, useState } from 'react';
import { OFFLINE_STATUS_HELP, OFFLINE_STATUS_LABELS } from '@/app/constants';
import type { OfflineReadiness } from '@/offline/readiness';
import { inspectOfflineCaches, rollbackIncompleteUpdate, type OfflineBundleInspection, type OfflineCacheInspection } from '@/offline/update';
import manifest from '@/packs/manifest.json';


function bundleLabel(bundle: OfflineBundleInspection): string {
  if (!bundle.present) return 'Not present';
  return bundle.complete ? 'Verified complete' : 'Incomplete or corrupted';
}

function OfflineCacheStatus(): React.JSX.Element {
  const [inspection, setInspection] = useState<OfflineCacheInspection | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh(): Promise<void> {
    try {
      setInspection(await inspectOfflineCaches());
    } catch {
      setInspection(null);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function restoreBackup(): Promise<void> {
    setBusy(true);
    setMessage('');
    const result = await rollbackIncompleteUpdate();
    setMessage(result.ok ? 'Controlled offline backup restored and verified.' : `Backup not restored. ${result.errors[0] ?? ''}`.trim());
    await refresh();
    setBusy(false);
  }

  if (!inspection) return <p role="status">Checking controlled offline caches…</p>;
  return (
    <div className="offline-cache-status">
      <dl className="offline-cache-grid">
        <div><dt>Current controlled bundle</dt><dd>{bundleLabel(inspection.current)}</dd></div>
        <div><dt>Staged update</dt><dd>{bundleLabel(inspection.staging)}</dd></div>
        <div><dt>Last-known-good backup</dt><dd>{bundleLabel(inspection.backup)}</dd></div>
      </dl>
      <p>New controlled assets are downloaded into isolated staging storage and hash-verified before activation. Before activation, the current complete bundle is copied to backup; if activation fails, CIRN attempts to restore that backup automatically.</p>
      {inspection.backup.complete ? <button type="button" className="button-secondary" disabled={busy} onClick={() => void restoreBackup()}>{busy ? 'Restoring backup…' : 'Restore controlled offline backup'}</button> : null}
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}

export function SettingsPage({ offlineState }: { readonly offlineState: OfflineReadiness }): React.JSX.Element {
  return (
    <main className="cirn-main">
      <p className="cirn-eyebrow">Session data and trust</p>
      <h1>Settings</h1>
      <section className="card">
        <h2>Session-only incident data</h2>
        <p>Incident case data is stored as plaintext browser-session state in the current tab. When browser session storage is available, it survives a page reload in the same tab, but it is not encrypted at rest and is discarded when the browser tab session ends.</p>
        <p>CIRN provides no built-in export, import, backup, synchronization or restore mechanism for incident case data. Once the tab session ends, CIRN cannot recover the case.</p>
      </section>
      <section className="card">
        <h2>Methodology pack</h2>
        <p>{manifest.id} version {manifest.version}, effective {manifest.effectiveAt}</p>
        <p>Digest: <code>{manifest.digest}</code></p>
      </section>
      <section className="card" aria-labelledby="offline-readiness-title">
        <h2 id="offline-readiness-title">Offline readiness</h2>
        <p><strong>{OFFLINE_STATUS_LABELS[offlineState]}.</strong> {OFFLINE_STATUS_HELP[offlineState]}</p>
        {offlineState === 'READY' ? (
          <p>Before relying on this device during a live incident, reload CIRN once while disconnected or with the network blocked. Confirm that the incident workspace and status report still open.</p>
        ) : (
          <p>Keep this tab open while CIRN downloads and verifies the controlled offline assets. If setup does not complete, check that the hosting environment serves the static files without modifying them and that browser cache storage is available.</p>
        )}
        <OfflineCacheStatus />
        <p>Offline readiness does not preserve incident case data after the tab session ends. Copy or print the status report before closing the incident.</p>
      </section>
    </main>
  );
}
