import { OFFLINE_STATUS_HELP, OFFLINE_STATUS_LABELS } from '@/app/constants';
import type { OfflineReadiness } from '@/offline/readiness';
import manifest from '@/packs/manifest.json';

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
        <p>Offline readiness does not preserve incident case data after the tab session ends. Copy or print the status report before closing the incident.</p>
      </section>
    </main>
  );
}
