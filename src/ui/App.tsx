import { HashRouter, Link, Route, Routes } from 'react-router';
import { APP_NAME } from '@/app/constants';
import { EvidencePage } from '@/ui/pages/EvidencePage';
import { IncidentPage } from '@/ui/pages/IncidentPage';
import { LegalPage } from '@/ui/pages/LegalPage';
import { PhasePage } from '@/ui/pages/PhasePage';
import { PreparationPage } from '@/ui/pages/PreparationPage';
import { ReviewPage } from '@/ui/pages/ReviewPage';
import { SettingsPage } from '@/ui/pages/SettingsPage';
import { StartPage } from '@/ui/pages/StartPage';
export function App(): React.JSX.Element {
 return <HashRouter><div className="cirn-shell"><header className="cirn-header"><div className="cirn-header-inner"><Link className="cirn-brand" to="/start"><span className="cirn-mark">CI</span><span>{APP_NAME}<small>Local-first operational navigator</small></span></Link><nav aria-label="Primary"><Link to="/prepare">Prepare</Link> <Link to="/settings">Settings</Link></nav></div></header><Routes><Route path="/" element={<StartPage/>}/><Route path="/start" element={<StartPage/>}/><Route path="/prepare" element={<PreparationPage/>}/><Route path="/case/:id" element={<IncidentPage/>}/><Route path="/case/:id/phase/:phase" element={<PhasePage/>}/><Route path="/case/:id/evidence" element={<EvidencePage/>}/><Route path="/case/:id/legal" element={<LegalPage/>}/><Route path="/case/:id/review" element={<ReviewPage/>}/><Route path="/settings" element={<SettingsPage/>}/></Routes></div></HashRouter>;
}
