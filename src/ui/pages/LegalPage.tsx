import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { loadBundledPack } from '@/packs';
import { makeCaseService } from '@/services/caseService';
import { unlockedKey } from '@/storage/vault';
import { SystemClock } from '@/time/clock';
import type { EvaluationResult } from '@/rules/engine';
import { DeadlineList } from '@/ui/components/DeadlineList';

export function LegalPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [message, setMessage] = useState('');
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');

  useEffect(() => {
    if (!key || !id) return;
    void makeCaseService(key, loadBundledPack()).evaluate(id, new SystemClock()).then(setEvaluation).catch((error: Error) => setMessage(error.message));
  }, [id, key]);

  if (!key) return <main className="cirn-main"><h1>Vault locked</h1></main>;
  return (
    <main className="cirn-main">
      <p className="cirn-eyebrow">Explicit legal assessment</p>
      <h1>Regulatory applicability and clocks</h1>
      <p>Profiles are assessment inputs, not automated legal conclusions. Anchors, original input, timezone, uncertainty, sent versions and receipts must be verified.</p>
      <section className="card">
        <h2>Assessment status</h2>
        <p>NIS2, DORA, GDPR, CRA and overlays remain provisional until a responsible reviewer records applicability and anchor confidence. Partially verified mappings produce assessment-required handling rather than authoritative legal output.</p>
        <p role="status">{message}</p>
      </section>
      <section aria-labelledby="legal-clocks-title">
        <h2 id="legal-clocks-title">Calculated clocks</h2>
        <DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" />
      </section>
    </main>
  );
}
