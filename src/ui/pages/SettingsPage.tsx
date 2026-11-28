import manifest from '@/packs/manifest.json';
export function SettingsPage(): React.JSX.Element {
 return <main className="cirn-main"><p className="cirn-eyebrow">Local persistence and trust</p><h1>Settings</h1><section className="card"><h2>Methodology pack</h2><p>{manifest.id} version {manifest.version}, effective {manifest.effectiveAt}</p><p>Digest: <code>{manifest.digest}</code></p></section><section className="card"><h2>Offline rehearsal</h2><p>Verify offline setup, reload without network access and rehearse encrypted export before a live incident.</p></section></main>;
}
