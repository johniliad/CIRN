import { useState } from 'react';
import { useParams } from 'react-router';
import { exportCase } from '@/export/container';
import { renderMarkdownReport } from '@/reports/render';
import { memorySession } from '@/services/memorySession';

export function MemoryIncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const snapshot = memorySession.get(id);
  const [passphrase, setPassphrase] = useState('');
  const [message, setMessage] = useState('');
  if (!snapshot) return <main className="cirn-main"><p className="training-banner">MEMORY-ONLY — NOT PERSISTED</p><h1>Memory-only incident unavailable</h1><p>The volatile case is gone after reload or browser tab restart. This is expected memory-only behavior.</p></main>;
  async function download(): Promise<void> {
    if (!snapshot) return;
    const blob = await exportCase(snapshot, { profile: 'FULL', passphrase });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${snapshot.incident.id}-memory-only.cirn`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Encrypted memory-only export downloaded. The browser still has no durable copy.');
  }
  return (
    <main className="cirn-main">
      <p className="training-banner">MEMORY-ONLY — NOT PERSISTED</p>
      <h1>{snapshot.incident.title}</h1>
      <p className="cirn-lead">{snapshot.incident.shortObservation}</p>
      <section className="card"><h2>Immediate encrypted export</h2><label>Export passphrase<input type="password" minLength={12} value={passphrase} onChange={(event) => setPassphrase(event.target.value)} /></label><button type="button" disabled={passphrase.length < 12} onClick={() => void download().catch((error: Error) => setMessage(error.message))}>Download encrypted package</button><p role="status">{message}</p></section>
      <section className="card"><h2>Volatile report preview</h2><pre>{renderMarkdownReport(snapshot)}</pre></section>
    </main>
  );
}
