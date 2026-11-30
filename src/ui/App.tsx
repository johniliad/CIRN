import { lazy, Suspense, useEffect, useState } from 'react';
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router';
import { APP_NAME, OFFLINE_STATUS_LABELS } from '@/app/constants';
import type { OfflineManifest } from '@/offline/manifest';
import { checkOfflineReadiness, installOfflineBundle, type OfflineReadiness } from '@/offline/readiness';
import { StartPage } from '@/ui/pages/StartPage';

const IncidentPage = lazy(() => import('@/ui/pages/IncidentPage').then((module) => ({ default: module.IncidentPage })));
const LegalPage = lazy(() => import('@/ui/pages/LegalPage').then((module) => ({ default: module.LegalPage })));
const PreparationPage = lazy(() => import('@/ui/pages/PreparationPage').then((module) => ({ default: module.PreparationPage })));
const SettingsPage = lazy(() => import('@/ui/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const TrainingPage = lazy(() => import('@/ui/pages/TrainingPage').then((module) => ({ default: module.TrainingPage })));

const OFFLINE_STATUS_HELP: Record<OfflineReadiness, string> = {
  NOT_INSTALLED: 'The offline bundle has not been completely downloaded and verified yet.',
  DOWNLOADING: 'CIRN is downloading controlled offline assets.',
  VERIFYING: 'CIRN is verifying offline asset integrity.',
  READY: 'The application shell and controlled offline assets are available for offline reload.',
  FAILED: 'Offline setup could not verify controlled assets. Check hosting/CDN modification, missing static files and browser cache support.'
};

function useOfflineState(): OfflineReadiness {
  const [state, setState] = useState<OfflineReadiness>('NOT_INSTALLED');
  useEffect(() => {
    let cancelled = false;
    async function install(): Promise<void> {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}offline-manifest.json`, { cache: 'no-store' });
        if (!response.ok) return;
        const manifest = await response.json() as OfflineManifest;
        const readiness = await checkOfflineReadiness(manifest);
        if (readiness.state === 'READY') {
          if (!cancelled) setState('READY');
          return;
        }
        if (!cancelled) setState('DOWNLOADING');
        await installOfflineBundle(manifest, () => undefined);
        const verified = await checkOfflineReadiness(manifest);
        if (!cancelled) setState(verified.state);
      } catch {
        if (!cancelled) setState('FAILED');
      }
    }
    void install();
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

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
          <Route path="/case/:id" element={<IncidentPage />} />
          <Route path="/case/:id/legal" element={<LegalPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<main className="cirn-main"><h1>Page not found</h1><p>The requested CIRN page does not exist in this session.</p><p><Link to="/start">Return to start</Link></p></main>} />
        </Routes>
        </Suspense>
      </div>
    </HashRouter>
  );
}
