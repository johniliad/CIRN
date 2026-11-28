import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { loadBundledPack } from '@/packs';
import { makeCaseService } from '@/services/caseService';
import { SystemClock } from '@/time/clock';
import type { CaseSnapshot } from '@/domain/types';
import type { EvaluationResult } from '@/rules/engine';
import { unlockedKey } from '@/storage/vault';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { ExportDialog } from '@/ui/components/ExportDialog';
import { PhaseBoard } from '@/ui/components/PhaseBoard';
import { RecommendationCard } from '@/ui/components/RecommendationCard';

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');
  useEffect(() => {
    if (!key || !id) return;
    const service = makeCaseService(key, loadBundledPack());
    void service.load(id).then(setSnapshot);
    void service.evaluate(id, new SystemClock()).then(setEvaluation);
  }, [id, key]);
  const states = useMemo(() => Object.fromEntries((snapshot?.incident.phases ?? []).map((phase) => [phase.phase, phase.state])), [snapshot]);
  if (!key) return <main className="cirn-main"><h1>Vault locked</h1><p>Unlock the local vault before opening incident data.</p></main>;
  if (!snapshot) return <main className="cirn-main"><h1>Loading incident</h1></main>;
  return (
    <main className="cirn-main">
      <p className="cirn-eyebrow">{snapshot.incident.status} · revision {snapshot.incident.revision}</p>
      <h1>{snapshot.incident.title}</h1>
      <p className="cirn-lead">{snapshot.incident.shortObservation}</p>
      <PhaseBoard states={states as never} onSelect={(phase) => navigate(`/case/${id}/phase/${phase}`)} />
      <section aria-labelledby="urgent-title">
        <h2 id="urgent-title">Seven most urgent recommended actions</h2>
        <div className="card-grid">{(evaluation?.topRecommendations ?? []).slice(0, 7).map((item) => <RecommendationCard key={item.id} item={item} onSelect={() => undefined} />)}</div>
        {!evaluation?.topRecommendations.length ? <p>No deterministic action is currently eligible. Record confirmed facts or answer critical questions.</p> : null}
      </section>
      <section aria-labelledby="clocks-title"><h2 id="clocks-title">Reporting and evidence clocks</h2><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /></section>
      <section aria-labelledby="recovery-title"><h2 id="recovery-title">Partial service recovery</h2><p>{snapshot.serviceTracks.length ? `${snapshot.serviceTracks.length} service tracks recorded.` : 'No service tracks yet. Recovery can proceed service by service without requiring whole-case closure.'}</p></section>
      <ExportDialog caseId={id} />
    </main>
  );
}
