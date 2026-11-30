import { lazy, Suspense, useEffect, useRef } from 'react';
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { APP_NAME, OFFLINE_STATUS_HELP, OFFLINE_STATUS_LABELS } from '@/app/constants';
import { useOfflineState } from '@/offline/useOfflineState';
import { ServiceWorkerUpdatePrompt } from '@/ui/components/ServiceWorkerUpdatePrompt';
import { StartPage } from '@/ui/pages/StartPage';

const IncidentPage = lazy(() => import('@/ui/pages/IncidentPage').then((module) => ({ default: module.IncidentPage })));
const AboutPage = lazy(() => import('@/ui/pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const LegalPage = lazy(() => import('@/ui/pages/LegalPage').then((module) => ({ default: module.LegalPage })));
const MethodologyPage = lazy(() => import('@/ui/pages/MethodologyPage').then((module) => ({ default: module.MethodologyPage })));
const PreparationPage = lazy(() => import('@/ui/pages/PreparationPage').then((module) => ({ default: module.PreparationPage })));
const SettingsPage = lazy(() => import('@/ui/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const TrainingPage = lazy(() => import('@/ui/pages/TrainingPage').then((module) => ({ default: module.TrainingPage })));


function focusMainContent(): void {
  const main = document.querySelector<HTMLElement>('.cirn-main');
  if (!main) return;
  main.tabIndex = -1;
  main.focus({ preventScroll: false });
}

function RouteFocusManager(): null {
  const location = useLocation();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return undefined;
    }
    let observer: MutationObserver | null = null;
    let timeout: number | null = null;
    let didFocusHeading = false;
    const focusHeading = (): boolean => {
      const heading = document.querySelector<HTMLElement>('.cirn-main h1');
      if (!heading || document.activeElement === heading) return Boolean(heading);
      const activeElement = document.activeElement;
      if (didFocusHeading && activeElement && activeElement !== document.body && document.contains(activeElement)) return true;
      heading.tabIndex = -1;
      heading.focus();
      didFocusHeading = true;
      return true;
    };
    window.scrollTo({ top: 0, left: 0 });
    focusHeading();
    observer = new MutationObserver(() => {
      focusHeading();
    });
    observer.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    timeout = window.setTimeout(() => observer?.disconnect(), 1_500);
    return () => {
      observer?.disconnect();
      if (timeout !== null) window.clearTimeout(timeout);
    };
  }, [location.pathname]);

  return null;
}

export function App(): React.JSX.Element {
  const offlineState = useOfflineState();
  return (
    <HashRouter>
      <RouteFocusManager />
      <div className="cirn-shell">
        <button type="button" className="skip-link" onClick={focusMainContent}>Skip to main content</button>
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
              <Link to="/methodology">Methodology</Link>
              <Link to="/about">About</Link>
              <a href="https://www.iliadis.net/" target="_blank" rel="noopener noreferrer" aria-label="iliadis.net (opens in a new tab)">iliadis.net<span aria-hidden="true"> ↗</span></a>
            </nav>
          </div>
        </header>
        <ServiceWorkerUpdatePrompt />
        <Suspense fallback={<main className="cirn-main"><p role="status">Loading CIRN workspace…</p></main>}>
        <Routes>
          <Route path="/" element={<StartPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/prepare" element={<PreparationPage />} />
          <Route path="/preparation" element={<Navigate to="/prepare" replace />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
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
