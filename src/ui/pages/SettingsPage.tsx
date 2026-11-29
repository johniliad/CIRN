import manifest from '@/packs/manifest.json';

export function SettingsPage(): React.JSX.Element {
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
      <section className="card">
        <h2>Offline rehearsal</h2>
        <p>Verify offline setup, reload without network access and rehearse session-end data handling before a live incident.</p>
      </section>
    </main>
  );
}
