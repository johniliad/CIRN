import { useParams } from 'react-router';
import { PHASES } from '@/domain/enums';
export function PhasePage(): React.JSX.Element {
 const { phase='' }=useParams(); const valid=PHASES.includes(phase as never);
 return <main className="cirn-main"><p className="cirn-eyebrow">Nonlinear phase focus</p><h1>{valid?phase.replaceAll('_',' '):'Unknown phase'}</h1><p>This view focuses attention only. Evidence registration, legal assessment and urgent safety work remain available regardless of the selected phase.</p><section className="card"><h2>Phase work</h2><p>Actions, owners, dependencies and completion proof are derived from the pinned methodology pack.</p></section></main>;
}
