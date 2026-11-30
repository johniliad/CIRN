import { loadBundledPack } from '@/packs';
import { guidanceForAction } from '@/navigator/guidance';

const READINESS_GROUPS = [
  {
    title: 'Authority and people',
    items: ['Name primary/deputy incident lead, scribe, evidence custodian, communications, legal/privacy and service owners.', 'Document decision authority for containment, external communication, legal reporting, recovery acceptance and emergency deviation.', 'Maintain trusted out-of-band contact paths outside CIRN.']
  },
  {
    title: 'Services, suppliers and continuity',
    items: ['Map critical services, recovery objectives, dependencies, data stores, identity/control planes and suppliers.', 'Rehearse continuity/workaround activation and supplier escalation routes.', 'Validate backup ownership, isolation, integrity checks and restoration exercises.']
  },
  {
    title: 'Evidence and legal readiness',
    items: ['Maintain external evidence repositories, retention rules, approved acquisition methods and custody templates.', 'Prepare legal/regulatory applicability matrices and reviewer contacts; CIRN never decides legal applicability automatically.', 'Rehearse volatile-log preservation and supplier evidence requests.']
  },
  {
    title: 'Session-only CIRN operation',
    items: ['Rehearse offline startup from the deployed static files before an incident.', 'Rehearse copy/print handoff into the organization’s authorized records system before the browser session ends.', 'Train responders that closing the tab destroys the live session and that CIRN is not the incident-records repository.']
  }
] as const;

export function PreparationPage(): React.JSX.Element {
  const preparation = loadBundledPack().actions.filter((action) => action.id.startsWith('P'));
  return <main className="cirn-main">
    <p className="cirn-eyebrow">Preparation</p>
    <h1>Readiness actions P01–P12</h1>
    <p className="cirn-lead">Preparation is organizational work. CIRN provides a session-safe checklist and training surface; it does not store your organization’s real contacts, evidence repositories or authority matrix after the tab closes.</p>

    <section className="card-grid" aria-label="Readiness domains">
      {READINESS_GROUPS.map((group) => <article className="card" key={group.title}>
        <h2>{group.title}</h2>
        <ul className="compact-list">{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
      </article>)}
    </section>

    <section aria-labelledby="readiness-actions-title">
      <h2 id="readiness-actions-title">Concrete readiness checklist</h2>
      <div className="card-grid">{preparation.map((action) => {
        const guidance = guidanceForAction(action);
        return <article className="card" key={action.id}>
          <h3>{action.id} — {action.title}</h3>
          <ol className="compact-list">{guidance.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <p><strong>Expected proof:</strong> {guidance.completionProof.join('; ')}</p>
          <p><strong>Primary owner:</strong> {action.ownerRole.replaceAll('_', ' ').toLowerCase()}</p>
        </article>;
      })}</div>
    </section>

    <section className="card attention-panel">
      <h2>Minimum readiness proof to keep outside CIRN</h2>
      <p>Keep the authoritative copies in your organization’s approved systems: authority matrix, contact tree, critical-service map, evidence-handling procedure, supplier contracts/escalation paths, legal matrix, restore test evidence and session-end handoff procedure. CIRN can help rehearse use of those artifacts but must never become their only copy.</p>
    </section>
  </main>;
}
