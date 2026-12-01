import { useId } from 'react';
import { Link } from 'react-router';
import type { ActionDefinition } from '@/domain/actionTypes';
import type { CaseSnapshot } from '@/domain/types';
import { CORE_FACT_QUESTIONS, NAVIGATOR_STAGES, factLabel, factPresentation, latestFact, type FactAnswer, type NavigatorModel, type NavigatorStageId, type NavigatorStageStatus, type TimelineEntry } from '@/navigator/model';
import { buildNistTraceability } from '@/navigator/traceability';

export function ResponseJourney({ model, selectedStage, onSelect }: { model: NavigatorModel; selectedStage: NavigatorStageId; onSelect: (stage: NavigatorStageId) => void }): React.JSX.Element {
  return (
    <section className="journey-panel" aria-labelledby="journey-title">
      <h2 id="journey-title">Response journey</h2>
      <div className="journey-track" role="list">
        {model.stages.map((stage, index) => (
          <div role="listitem" key={stage.definition.id}>
            <button
              type="button"
              className={`journey-stage ${stage.definition.id === model.currentStage.id ? 'current' : ''} ${stage.definition.id === selectedStage ? 'selected' : ''}`}
              onClick={() => onSelect(stage.definition.id)}
              aria-current={stage.definition.id === model.currentStage.id ? 'step' : undefined}
            >
              <span className="journey-index">{stage.status === 'COMPLETE' ? '✓' : index + 1}</span>
              <span className="journey-name">{stage.definition.shortTitle}</span>
              <span className="journey-status">{stage.status.replaceAll('_', ' ').toLowerCase()}</span>
            </button>
          </div>
        ))}
      </div>
      <p className="journey-note">Incident response is iterative. The DAIR response actions loop — Scope, Contain, Eradicate and Recover — is repeated as new indicators, incomplete eradication, expanded forensic findings or business/regulatory changes require; it is not a fixed linear sequence. CIRN prioritizes immediate safety, volatile evidence, verification, decision coordination and containment ahead of lower-priority analysis and administrative work, consistent with parallel Detect/Respond/Recover activity in NIST SP 800-61r3.</p>
    </section>
  );
}

export function StageStatusControl({ snapshot, stage, onSetStatus }: { snapshot: CaseSnapshot; stage: NavigatorStageId; onSetStatus: (stage: NavigatorStageId, status: NavigatorStageStatus) => Promise<void> }): React.JSX.Element {
  const current = latestFact(snapshot, `navigator.stage.${stage}.status`);
  const value = typeof current?.value === 'string' ? current.value : '';
  return (
    <label className="stage-status-control">Stage status
      <select value={value} onChange={(event) => { if (event.target.value) void onSetStatus(stage, event.target.value as NavigatorStageStatus); }}>
        <option value="">Use calculated status</option>
        <option value="NOT_STARTED">Not started</option>
        <option value="IN_PROGRESS">In progress</option>
        <option value="COMPLETE">Complete</option>
        <option value="BLOCKED">Blocked</option>
        <option value="DEFERRED">Deferred</option>
        <option value="NOT_APPLICABLE">Not applicable</option>
        <option value="NEEDS_REVIEW">Needs review</option>
      </select>
    </label>
  );
}

function currentAnswer(snapshot: CaseSnapshot, key: string): FactAnswer | '' {
  const fact = latestFact(snapshot, key);
  if (!fact) return '';
  if (fact.status === 'UNKNOWN' || fact.value === null) return 'unknown';
  if (fact.status === 'ASSERTED') return 'suspected';
  return fact.value === false ? 'false' : 'true';
}

export function FactQuestionControl({ snapshot, question, onAnswer }: { snapshot: CaseSnapshot; question: (typeof CORE_FACT_QUESTIONS)[number]; onAnswer: (key: string, answer: FactAnswer) => Promise<void> }): React.JSX.Element {
  const current = currentAnswer(snapshot, question.key);
  const labelId = useId();
  return (
    <div className="quick-fact">
      <span id={labelId}>{question.label}</span>
      <div className="answer-buttons" role="group" aria-labelledby={labelId}>
        <button type="button" aria-pressed={current === 'true'} className={current === 'true' ? 'answer-current' : ''} onClick={() => void onAnswer(question.key, 'true')}>Yes</button>
        <button type="button" aria-pressed={current === 'false'} className={current === 'false' ? 'answer-current' : ''} onClick={() => void onAnswer(question.key, 'false')}>No</button>
        <button type="button" aria-pressed={current === 'suspected'} className={current === 'suspected' ? 'answer-current' : ''} onClick={() => void onAnswer(question.key, 'suspected')}>Suspected</button>
        <button type="button" aria-pressed={current === 'unknown'} className={current === 'unknown' ? 'answer-current' : ''} onClick={() => void onAnswer(question.key, 'unknown')}>I don’t know yet</button>
      </div>
    </div>
  );
}

export function EmbeddedFactAssessment({ snapshot, onAnswer, questionKeys }: { snapshot: CaseSnapshot; onAnswer: (key: string, answer: FactAnswer) => Promise<void>; questionKeys: readonly string[] }): React.JSX.Element | null {
  const wanted = new Set(questionKeys);
  const questions = CORE_FACT_QUESTIONS.filter((question) => wanted.has(question.key));
  if (!questions.length) return null;
  return (
    <section className="embedded-assessment" aria-label="Assess this first">
      <h4>Assess this first</h4>
      <p>These answers are part of this assessment. “Unknown” is safe and is never treated as “no”; you can complete the task with explicit uncertainty.</p>
      <div className="quick-fact-list">{questions.map((question) => <FactQuestionControl key={question.key} snapshot={snapshot} question={question} onAnswer={onAnswer} />)}</div>
    </section>
  );
}

export function QuickFactPanel({ snapshot, onAnswer, priorityKeys = [], visibleCount = 1, excludeKeys = [], showAllWhenNoPriority = false, title = 'Critical questions' }: { snapshot: CaseSnapshot; onAnswer: (key: string, answer: FactAnswer) => Promise<void>; priorityKeys?: readonly string[]; visibleCount?: number; excludeKeys?: readonly string[]; showAllWhenNoPriority?: boolean; title?: string }): React.JSX.Element | null {
  const excluded = new Set(excludeKeys);
  const ordered = [...CORE_FACT_QUESTIONS].filter((question) => !excluded.has(question.key)).sort((left, right) => {
    const leftIndex = priorityKeys.indexOf(left.key);
    const rightIndex = priorityKeys.indexOf(right.key);
    return (leftIndex === -1 ? 999 : leftIndex) - (rightIndex === -1 ? 999 : rightIndex);
  });
  const prioritySet = new Set(priorityKeys);
  const prioritized = ordered.filter((question) => prioritySet.has(question.key));
  if (!prioritized.length && !showAllWhenNoPriority) return null;
  const priorityCount = Math.max(1, Math.min(3, visibleCount));
  const primarySource = prioritized.length ? prioritized : ordered;
  const primary = primarySource.slice(0, priorityCount);
  const secondary = [...primarySource.slice(priorityCount), ...ordered.filter((question) => prioritized.length && !prioritySet.has(question.key))];
  const renderQuestion = (question: (typeof CORE_FACT_QUESTIONS)[number]): React.JSX.Element => <FactQuestionControl key={question.key} snapshot={snapshot} question={question} onAnswer={onAnswer} />;
  return (
    <section className="navigator-panel quick-facts-panel" aria-labelledby="quick-facts-title">
      <h2 id="quick-facts-title">{title}</h2>
      <p>Answer only what you know. “Unknown” is safe and is never treated as “no”; “suspected” keeps the question open.</p>
      <div className="quick-fact-list">{primary.map(renderQuestion)}</div>
      {secondary.length ? <details className="all-questions"><summary>Show all critical questions ({secondary.length} more)</summary><div className="quick-fact-list">{secondary.map(renderQuestion)}</div></details> : null}
    </section>
  );
}

export function IncidentSnapshotPanel({ model }: { model: NavigatorModel }): React.JSX.Element {
  return (
    <details className="navigator-panel collapsible-panel incident-snapshot">
      <summary>
        <span>
          <h2 id="snapshot-title">Incident snapshot</h2>
          <small>{model.knownFacts.length} known · {model.suspectedFacts.length} suspected · {model.unknownFacts.length} unknown</small>
        </span>
      </summary>
      <div className="snapshot-grid">
        <div>
          <h3>We know</h3>
          {model.knownFacts.length ? <ul>{model.knownFacts.slice(0, 5).map((fact) => <li key={`${fact.scopeId ?? 'global'}:${fact.key}`}>{factPresentation(fact)}</li>)}</ul> : <p>No confirmed facts recorded yet.</p>}
        </div>
        <div>
          <h3>We suspect</h3>
          {model.suspectedFacts.length ? <ul>{model.suspectedFacts.slice(0, 5).map((fact) => <li key={`${fact.scopeId ?? 'global'}:${fact.key}`}>{factPresentation(fact)}</li>)}</ul> : <p>No suspected facts recorded yet.</p>}
        </div>
        <div>
          <h3>We don’t know yet</h3>
          {model.unknownFacts.length ? <ul>{model.unknownFacts.slice(0, 5).map((fact) => <li key={`${fact.scopeId ?? 'global'}:${fact.key}`}>{factPresentation(fact)}</li>)}</ul> : <p>Important unknowns will appear here when recorded.</p>}
        </div>
      </div>
    </details>
  );
}

export function ParallelWorkPanel({ model }: { model: NavigatorModel }): React.JSX.Element {
  const attentionCount = model.parallelWork.filter((item) => item.attention).length;
  return (
    <details className="navigator-panel collapsible-panel" open={attentionCount > 0}>
      <summary>
        <span>
          <h2 id="parallel-title">Active parallel work</h2>
          <small>{attentionCount ? `${attentionCount} need${attentionCount === 1 ? 's' : ''} attention` : `${model.parallelWork.length} background workstreams`}</small>
        </span>
      </summary>
      <div className="parallel-grid">
        {model.parallelWork.map((item) => (
          <details className={item.attention ? 'parallel-item attention' : 'parallel-item'} key={item.id}>
            <summary><h3>{item.title}</h3><strong>{item.status}</strong></summary>
            <p>{item.detail}</p>
            <p className="muted">Open the relevant operational panel below to assign ownership, record the next milestone, or update the workstream state.</p>
          </details>
        ))}
      </div>
    </details>
  );
}

export function TimelineList({ entries }: { entries: readonly TimelineEntry[] }): React.JSX.Element {
  return (
    <section className="navigator-panel" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Incident timeline</h2>
      {entries.length ? (
        <ol className="timeline-list">
          {[...entries].reverse().map((entry) => (
            <li key={entry.id}>
              <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
              <strong>{entry.title}</strong>
              {entry.detail ? <p>{entry.detail}</p> : null}
            </li>
          ))}
        </ol>
      ) : <p>No actions recorded yet. If work has already been performed, record it now so CIRN can calculate your current position.</p>}
    </section>
  );
}

export function MethodologyPanel({ caseId, actions }: { caseId: string; actions: readonly ActionDefinition[] }): React.JSX.Element {
  const traceability = buildNistTraceability(actions);
  return (
    <section className="navigator-panel methodology-panel" aria-labelledby="methodology-title">
      <h2 id="methodology-title">Methodology and framework alignment</h2>
      <p><strong>CIRN is designed to support incident-response activities aligned with NIST SP 800-61 Revision 3 and informed by the SANS Dynamic Approach to Incident Response (DAIR) and CISSP-oriented incident-response guidance.</strong></p>
      <p>CIRN is a deterministic decision-support and navigation tool. It is not NIST-certified, NIST-endorsed, CISSP-certified, ISC2-endorsed, a SIEM, a SOAR, a forensic platform, or the authoritative incident-records system.</p>
      <p>The response journey now follows the SANS Dynamic Approach to Incident Response (DAIR) activity language: Detect, concurrent Verify & Triage, Scope, Contain, Eradicate, Recover and Debrief. Preparation is continuous organizational readiness outside the active incident journey. The loop among Scope, Contain, Eradicate and Recover is iterative rather than linear. These are topic-aligned navigation labels, not a claim that NIST defines those exact lifecycle stages or that SANS endorses CIRN. NIST SP 800-61r3 organizes incident response as a CSF 2.0 Community Profile across Govern, Identify, Protect, Detect, Respond and Recover, with continuous improvement.</p>
      <div className="traceability-table" role="table" aria-label="CIRN journey to NIST relationship">
        <div role="row" className="traceability-head"><span role="columnheader">CIRN navigation area</span><span role="columnheader">Primary NIST relationship</span></div>
        {NAVIGATOR_STAGES.map((stage) => <div role="row" key={stage.id}><span role="cell">{stage.title}</span><span role="cell">{stage.nistRelationship}</span></div>)}
      </div>
      <details>
        <summary>Action-level NIST CSF 2.0 / SP 800-61r3 traceability ({traceability.length} actions)</summary>
        <p>This is topic-level design traceability, not a claim of certification or element-by-element compliance. Category identifiers are CSF 2.0 references; CIRN labels remain user-facing navigation labels.</p>
        <table className="traceability-data-table">
          <thead><tr><th>CIRN action</th><th>Area</th><th>NIST function</th><th>CSF category</th><th>Relationship</th></tr></thead>
          <tbody>{traceability.map((item) => <tr key={item.actionId}><td>{item.actionId} — {item.actionTitle}</td><td>{item.cirnArea}</td><td>{item.nistFunctions.join(', ')}</td><td>{item.csfCategories.join(', ')}</td><td>{item.sp80061Relationship}</td></tr>)}</tbody>
        </table>
        <script type="application/json" data-testid="nist-traceability-json">{JSON.stringify(traceability)}</script>
      </details>
      <h3>Important scope boundaries</h3>
      <ul>
        <li>Continuous monitoring must be provided by organizational monitoring tooling; CIRN does not monitor networks or assets itself.</li>
        <li>Live incident data is session-only. Generate and copy or print a status report before session end if retention is required.</li>
        <li>Deterministic recommendations inform human judgment; they do not replace incident-command authority or legal advice.</li>
        <li>Regulatory worksheets are decision-support tools, not automated legal conclusions.</li>
      </ul>
      <p><Link to={`/case/${caseId}/legal`}>Open detailed regulatory worksheet</Link></p>
    </section>
  );
}

export function OpenItemsSummary({ model }: { model: NavigatorModel }): React.JSX.Element {
  return (
    <section className="open-items-summary" aria-label="Open items summary">
      <div><strong>{model.openCount}</strong><span>outstanding</span></div>
      <div><strong>{model.blockedCount}</strong><span>blocked</span></div>
      <div><strong>{model.needsReviewCount}</strong><span>need review</span></div>
      <div><strong>{model.completedActions.length}</strong><span>completed</span></div>
    </section>
  );
}

export function factAnswerLabel(answer: FactAnswer): string {
  return { true: 'Yes / confirmed', false: 'No / ruled out', unknown: 'Unknown — needs investigation', suspected: 'Suspected but unconfirmed' }[answer];
}

export function factDisplayName(key: string): string {
  return factLabel(key);
}
