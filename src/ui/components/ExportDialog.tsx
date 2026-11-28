import { useState } from 'react';
import { exportCase, inspectImport } from '@/export/container';
import { summarizeExportFields } from '@/export/redaction';
import { loadLocalCase } from '@/storage/cases';
import { unlockedKey } from '@/storage/vault';

export function ExportDialog({ caseId }: { caseId: string }): React.JSX.Element {
  const [passphrase, setPassphrase] = useState('');
  const [profile, setProfile] = useState<'FULL' | 'EXECUTIVE' | 'REDACTED'>('REDACTED');
  const [message, setMessage] = useState('');
  async function download(): Promise<void> {
    const vaultId = localStorage.getItem('cirn.currentVault') ?? '';
    const key = unlockedKey(vaultId);
    if (!key) { setMessage('Vault locked. Unlock before export.'); return; }
    const snapshot = await loadLocalCase(caseId, key);
    const blob = await exportCase(snapshot, { profile, passphrase });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${caseId}.cirn`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage(`Encrypted export prepared. Included fields: ${summarizeExportFields(snapshot, profile).join('; ')}`);
  }
  return (
    <section className="card" aria-labelledby="export-title">
      <h2 id="export-title">Encrypted export</h2>
      <label>Profile<select value={profile} onChange={(event) => setProfile(event.target.value as typeof profile)}><option value="REDACTED">Redacted</option><option value="EXECUTIVE">Executive</option><option value="FULL">Full</option></select></label>
      <label>Export passphrase<input type="password" minLength={12} value={passphrase} onChange={(event) => setPassphrase(event.target.value)} /></label>
      <button type="button" onClick={() => void download()}>Download encrypted package</button>
      <p>{message}</p>
      <label>Inspect package<input type="file" accept=".cirn" onChange={(event) => void event.target.files?.[0]?.arrayBuffer().then(async (buffer) => setMessage(JSON.stringify(await inspectImport(new Uint8Array(buffer)), null, 2)))} /></label>
    </section>
  );
}
