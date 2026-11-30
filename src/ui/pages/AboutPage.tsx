import { APP_NAME } from '@/app/constants';

export function AboutPage(): React.JSX.Element {
  return (
    <main className="cirn-main about-page" aria-labelledby="about-title">
      <p className="cirn-eyebrow">About</p>
      <h1 id="about-title">Built by Dr. John ILIADIS</h1>
      <p className="cirn-lead">{APP_NAME} is a local-first, session-only operational navigator for cyber incident response. It is designed to help a responder understand where they are, what remains uncertain, what to do now and what must be recorded before the session ends.</p>

      <section className="card">
        <h2>The author</h2>
        <p><strong>Dr. John ILIADIS</strong> (Γιάννης Ηλιάδης) is a technology and cybersecurity executive based in Athens, Greece, and IT Infrastructure Director at TEIRESIAS S.A. He brings more than twenty years of technology and cybersecurity leadership across enterprise infrastructure, cyber operations, transformation and resilience in mission-critical environments.</p>
        <p>His credentials include PhD, CISSP, CISM, CRISC, C|CISO, COBIT, ITIL and CMgr MCMI, and he has served as President of the ISC2 Hellenic Chapter.</p>
        <p><a href="https://www.iliadis.net/#john-iliadis" target="_blank" rel="noreferrer">Full profile, publications and talks at iliadis.net<span className="sr-only"> (opens in a new tab)</span></a></p>
      </section>

      <section className="card">
        <h2>Why it exists</h2>
        <p>Incident response fails quietly when responders lose orientation: important facts remain unasked, evidence expires, parallel work is mistaken for a queue, and decisions are not recorded in a way the next person can use. CIRN exists to make the next operationally important action explicit while preserving the uncertainty, provenance and corrections that real incident work requires.</p>
        <p>The product deliberately separates live response, rapid recording, timeline review, legal clocks, methodology and synthetic training. It does not attempt to replace an incident commander, legal counsel, forensic specialist or organizational authority.</p>
      </section>

      <section className="card">
        <h2>Product principles</h2>
        <ul>
          <li><strong>Session-only case data:</strong> incident information remains in the current browser tab session. CIRN provides no export, synchronization, backup or restore mechanism for case data.</li>
          <li><strong>Unknown is not no:</strong> unanswered questions remain visible as uncertainty rather than being silently treated as negative answers.</li>
          <li><strong>Operational before administrative:</strong> the Navigator prioritizes the current action, critical decisions, blockers and upcoming work before specialist records.</li>
          <li><strong>Traceable guidance:</strong> recommended actions retain methodology provenance and completion expectations rather than presenting opaque instructions.</li>
          <li><strong>Corrections are part of the record:</strong> incident response knowledge changes; CIRN is designed around review, correction and revalidation rather than pretending that first entries are final truth.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Scope and disclaimer</h2>
        <p>CIRN is an informational decision-support and record-structuring tool. It does not provide legal advice, professional incident-response services, forensic assurance, regulatory notification decisions or a guarantee that any particular response is correct or complete.</p>
        <p>Users remain responsible for validating information, exercising professional judgment, involving qualified legal, forensic, safety and organizational authorities, and preserving required records outside CIRN before the browser session ends. The software is provided as-is, without warranty of accuracy, completeness, availability or fitness for a particular purpose.</p>
      </section>
    </main>
  );
}
