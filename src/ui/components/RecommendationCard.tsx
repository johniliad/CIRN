import type { Recommendation } from '@/domain/actionTypes';

export function RecommendationCard({ item, onSelect }: { item: Recommendation; onSelect: (id: string) => void }): React.JSX.Element {
  return (
    <article className="card recommendation-card">
      <div className="card-heading">
        <h3>{item.actionDefinition.title}</h3>
        <span className={`urgency urgency-${item.urgency.toLowerCase()}`}>{item.urgency}</span>
      </div>
      <p>{item.whyNow}</p>
      <dl className="detail-grid">
        <div><dt>Scope</dt><dd>{item.affectedScope}</dd></div>
        <div><dt>Owner</dt><dd>{item.ownerRole}</dd></div>
        <div><dt>State</dt><dd>{item.state}</dd></div>
      </dl>
      <details>
        <summary>Why this action and required proof</summary>
        <p>{item.explanation.text}</p>
        <p>Source mappings: {item.explanation.sourceMappings.map((source) => source.sourceId).join(', ') || 'Not recorded'}</p>
        <ul>{item.completionProof.map((proof) => <li key={proof}>{proof}</li>)}</ul>
      </details>
      <button type="button" onClick={() => onSelect(item.id)}>Open action</button>
    </article>
  );
}
