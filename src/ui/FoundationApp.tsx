import { readAppConfig, isSharedModeConfigured } from '@/app/config';
import { APP_NAME, INCIDENT_MODE_LABELS, OFFLINE_STATUS_LABELS } from '@/app/constants';

export function FoundationApp(): React.JSX.Element {
  const config = readAppConfig(import.meta.env);
  const sharedMode = isSharedModeConfigured(config);

  return (
    <div className="cirn-shell">
      <header className="cirn-header">
        <div className="cirn-header-inner">
          <a className="cirn-brand" href="#/start" aria-label="CIRN start">
            <span className="cirn-mark" aria-hidden="true">CI</span>
            <span>
              John ILIADIS
              <small>Tools4U · Cyber Intelligence Suite</small>
            </span>
          </a>
          <span className="cirn-status">{OFFLINE_STATUS_LABELS.NOT_INSTALLED}</span>
        </div>
      </header>
      <main className="cirn-main" aria-labelledby="cirn-title">
        <p className="cirn-eyebrow">Operational incident response</p>
        <h1 id="cirn-title">{APP_NAME}</h1>
        <p className="cirn-lead">
          A client-first navigator for real cyber incidents: deterministic next actions, human
          authority, evidence custody, service recovery and explicitly assessed reporting clocks.
        </p>
        <section className="cirn-panel" aria-labelledby="foundation-title">
          <h2 id="foundation-title">Foundation checkpoint</h2>
          <p>
            The repository, strict quality gates, local-first configuration and source governance
            baseline are installed. Incident creation, encrypted vaults and the offline-ready gate
            are implemented in later approved checkpoints.
          </p>
          <ul>
            <li>Local operational mode: available by design; no account redirect.</li>
            <li>Shared backend configured: {sharedMode ? 'yes' : 'no'}.</li>
            <li>{INCIDENT_MODE_LABELS.MEMORY_ONLY} will be explicit before use.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
