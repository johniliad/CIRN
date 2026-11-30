import { useState } from 'react';
import { useNavigate } from 'react-router';
import { newId } from '@/app/ids';
import type { Actor, TimestampFact } from '@/domain/types';
import { createLocalCase } from '@/storage/cases';
import { appendEntity } from '@/ui/journal';
import { makeFact } from '@/ui/facts';
import { TRAINING_FIXTURES } from '@/training/exercise';
import { exerciseClock } from '@/training/session';


const FIXTURE_FACTS: Readonly<Record<string, readonly { key: string; value: boolean | string | null; observation: string }[]>> = {
  RANSOMWARE_EXERCISE: [
    { key: 'scenario.ran.active', value: true, observation: 'Synthetic ransomware exercise activation.' },
    { key: 'relevantEvidenceIdentified', value: true, observation: 'Synthetic ransom note and endpoint evidence references exist.' },
    { key: 'criticalServiceAffected', value: false, observation: 'Initially only one synthetic endpoint is reported.' }
  ],
  SUPPLIER_OUTAGE_EXERCISE: [
    { key: 'scenario.sup.active', value: true, observation: 'Synthetic supplier incident exercise activation.' },
    { key: 'supplierDependencyAffected', value: true, observation: 'Synthetic critical supplier dependency is affected.' },
    { key: 'relevantEvidenceIdentified', value: true, observation: 'Synthetic supplier notice is available for external preservation.' }
  ]
};

function trainingActor(now: string): Actor {
  const id = newId();
  return { id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'TRAINING', provenance: { recordedByActorId: id, attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_TRAINING', methodologyPackId: null, methodologyPackVersion: null }, displayName: 'Synthetic exercise controller', roles: ['INCIDENT_COMMANDER'], organizationId: null, contactReference: null, active: true };
}

function trainingTimestamp(actorId: string, now: string): TimestampFact {
  return { id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'TRAINING', provenance: { recordedByActorId: actorId, attribution: 'SYSTEM_DERIVED', sourceSystem: 'CIRN_TRAINING', methodologyPackId: null, methodologyPackVersion: null }, caseId: null, kind: 'EXERCISE_START', utcInstant: now, originalInput: now, zone: 'UTC', precision: 'MINUTE', confidence: 'HIGH', rangeStartUtc: null, rangeEndUtc: null, actorId, rationale: 'Synthetic exercise clock start.', revision: 1 };
}

export function TrainingPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [fixtureId, setFixtureId] = useState(TRAINING_FIXTURES[0]?.id ?? 'RANSOMWARE_EXERCISE');
  const [message, setMessage] = useState('');
  const [, setClockVersion] = useState(0);
  const refreshClock = (): void => setClockVersion((version) => version + 1);
  const fixture = TRAINING_FIXTURES.find((candidate) => candidate.id === fixtureId) ?? TRAINING_FIXTURES[0];

  async function createExercise(): Promise<void> {
    if (!fixture) return;
    const now = new Date().toISOString();
    exerciseClock.reset(now);
    const actor = trainingActor(now);
    let snapshot = await createLocalCase({ title: fixture.title, shortObservation: fixture.initialObservation, reporterActor: actor, observedTimestampFact: trainingTimestamp(actor.id, now), nowUtc: now });
    for (const fact of FIXTURE_FACTS[fixture.id] ?? []) {
      snapshot = await appendEntity(snapshot, {
        eventType: 'FACT_RECORDED',
        key: 'fact',
        entity: makeFact(snapshot, {
          key: fact.key,
          value: fact.value,
          status: 'CONFIRMED',
          confidence: 'HIGH',
          observation: fact.observation,
          now
        })
      });
    }
    navigate(`/case/${snapshot.incident.id}`);
  }

  return (
    <main className="cirn-main">
      <p className="training-banner">TRAINING — SYNTHETIC DATA</p>
      <h1>Offline incident exercises</h1>
      <p className="cirn-lead">Training uses synthetic fixtures in the same session-only workspace. Training records cannot be treated as live incidents or actual regulator submissions.</p>
      <section className="card">
        <h2>Create synthetic exercise</h2>
        <label>Fixture<select value={fixtureId} onChange={(event) => setFixtureId(event.target.value as typeof fixtureId)}>{TRAINING_FIXTURES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <button type="button" onClick={() => void createExercise().catch((error: Error) => setMessage(error.message))}>Create training case</button>
        <p role="status">{message}</p>
      </section>
      <section className="card">
        <h2>Exercise injects</h2>
        <ul>{fixture?.injects.map((inject) => <li key={inject.id}>T+{inject.atOffsetMinutes}m — {inject.title}: {inject.operatorPrompt}</li>)}</ul>
        <p>Exercise clocks can pause and change speed without affecting live incident clocks. Current exercise time: {exerciseClock.now()}</p>
        <p>After the case opens, release due injects from the training panel in the Navigator. CIRN records the exercise activation facts and measures time from exercise start to first recorded operational response.</p>
        <button type="button" onClick={() => { exerciseClock.pause(); refreshClock(); }}>Pause exercise clock</button>
        <button type="button" onClick={() => { exerciseClock.resume(); refreshClock(); }}>Resume</button>
        <button type="button" onClick={() => { exerciseClock.setSpeed(10); refreshClock(); }}>10× speed</button>
        <button type="button" onClick={() => { exerciseClock.advanceMinutes(30); refreshClock(); }}>Advance 30 minutes</button>
      </section>
    </main>
  );
}
