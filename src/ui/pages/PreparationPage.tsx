import { loadBundledPack } from '@/packs';
export function PreparationPage(): React.JSX.Element {
 const preparation=loadBundledPack().actions.filter((action)=>action.id.startsWith('P'));
 return <main className="cirn-main"><p className="cirn-eyebrow">Preparation</p><h1>Readiness actions P01–P12</h1><div className="card-grid">{preparation.map((action)=><article className="card" key={action.id}><h2>{action.id} — {action.title}</h2><p>{action.steps[0]}</p><p>Owner: {action.ownerRole}</p></article>)}</div><section className="card"><h2>Roles, contacts and rehearsal gaps</h2><p>Record accountable roles, out-of-band contacts and proof that offline startup and session-end data handling have been rehearsed.</p></section></main>;
}
