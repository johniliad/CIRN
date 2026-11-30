import { lazy, Suspense } from 'react';
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router';
import { APP_NAME, OFFLINE_STATUS_HELP, OFFLINE_STATUS_LABELS } from '@/app/constants';
import { useOfflineState } from '@/offline/useOfflineState';
import { StartPage } from '@/ui/pages/StartPage';

const IncidentPage = lazy(() => import('@/ui/pages/IncidentPage').then((module) => ({ default: module.IncidentPage })));
const AboutPage = lazy(() => import('@/ui/pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const LegalPage = lazy(() => import('@/ui/pages/LegalPage').then((module) => ({ default: module.LegalPage })));
const PreparationPage = lazy(() => import('@/ui/pages/PreparationPage').then((module) => ({ default: module.PreparationPage })));
const SettingsPage = lazy(() => import('@/ui/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const TrainingPage = lazy(() => import('@/ui/pages/TrainingPage').then((module) => ({ default: module.TrainingPage })));

export function App(): React.JSX.Element {
  const offlineState = useOfflineState();
  return (
    <HashRouter>
      <div className="cirn-shell">
        <header className="cirn-header">
          <div className="cirn-header-inner">
            <Link className="cirn-brand" to="/start">
              <span className="cirn-mark">CI</span>
              <span>{APP_NAME}<small>Local-first operational navigator</small></span>
            </Link>
            <nav aria-label="Primary">
              <Link to="/prepare">Prepare</Link>
              <Link to="/training">Training</Link>
              <Link to="/settings">Settings</Link>
              <Link className="cirn-status" data-testid="offline-status" title={OFFLINE_STATUS_HELP[offlineState]} to="/settings">{OFFLINE_STATUS_LABELS[offlineState]}</Link>
              <Link to="/about">About</Link>
              <a href="https://www.iliadis.net/" target="_blank" rel="noopener noreferrer" aria-label="iliadis.net (opens in a new tab)">iliadis.net<span aria-hidden="true"> ↗</span></a>
            </nav>
          </div>
        </header>
        <Suspense fallback={<main className="cirn-main"><p role="status">Loading CIRN workspace…</p></main>}>
        <Routes>
          <Route path="/" element={<StartPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/prepare" element={<PreparationPage />} />
          <Route path="/preparation" element={<Navigate to="/prepare" replace />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/case/:id" element={<IncidentPage />} />
          <Route path="/case/:id/legal" element={<LegalPage />} />
          <Route path="/settings" element={<SettingsPage offlineState={offlineState} />} />
          <Route path="*" element={<main className="cirn-main"><h1>Page not found</h1><p>The requested CIRN page does not exist in this session.</p><p><Link to="/start">Return to start</Link></p></main>} />
        </Routes>
        </Suspense>
        <footer className="cirn-footer">
          <div className="cirn-footer-inner">
            <p>
              <a href="https://www.iliadis.net/#john-iliadis" target="_blank" rel="noopener noreferrer" aria-label="Built by Dr. John ILIADIS (opens in a new tab)">Built by Dr. John ILIADIS</a>
              {' · '}{APP_NAME}{' · '}
              <Link to="/about">About this product</Link>
            </p>
          </div>
        </footer>
      </div>
    </HashRouter>
  );
}
