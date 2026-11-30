import { Link } from 'react-router';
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

      <section className="card disclaimer-card" aria-labelledby="disclaimer-title">
        <h2 id="disclaimer-title">Scope, limitations and disclaimer</h2>
        <p><strong>Read this section before relying on CIRN during a real incident.</strong> CIRN is an informational decision-support and operational record-structuring tool. It helps a responder organize questions, uncertainty, actions, decisions, deadlines and evidence references; it does not become the incident commander, the organization’s legal counsel, its forensic authority, its safety function or its regulator-facing representative.</p>

        <h3>Not professional, legal or regulatory advice</h3>
        <p>No part of CIRN — including methodology guidance, applicability worksheets, deadline calculations, generated status reports, completion expectations or source mappings — constitutes legal advice, regulatory advice, professional incident-response services, forensic assurance or a binding compliance conclusion. Laws, national transpositions, sector rules, contracts, authority instructions, reporting forms and organizational duties change and depend on facts that CIRN cannot independently verify.</p>
        <p>A displayed clock, severity, regulatory profile, source mapping or report template is an assessment input only. The organization remains responsible for determining applicability, selecting the correct authority and route, validating the current official form, deciding whether and what to notify, preserving evidence lawfully and obtaining qualified legal or regulatory review where required.</p>

        <h3>No automated detection, execution or forensic guarantee</h3>
        <p>CIRN does not monitor networks, collect telemetry, detect attacks, execute containment, remove malware, restore systems, validate backups, preserve forensic images, prove chain of custody or certify that evidence is admissible. Recording an evidence reference in CIRN is not the same as preserving the underlying evidence. Technical actions must be performed and validated by appropriately authorized people using the organization’s approved tools and procedures.</p>

        <h3>Deterministic guidance can still be wrong for the situation</h3>
        <p>CIRN does not improvise a response using generative AI. Its recommendations are deterministic outputs of versioned methodology rules and the facts entered by users. That improves traceability, but it does not make the output infallible. Incorrect, incomplete, stale, misunderstood or disputed input can produce inappropriate prioritization. A methodology pack may also be outdated or inapplicable to the organization, sector, jurisdiction, technology or threat. Human review is required before acting, especially where safety, service continuity, privilege, evidence destruction, legal exposure or external communication is involved.</p>

        <h3>Standards alignment is not certification or endorsement</h3>
        <p>References to NIST, CSF, SP 800-61r3, DAIR, ISO/IEC 27035, CISSP-oriented practice, CISA, FIRST TLP, MITRE ATT&amp;CK, CIS Controls, OWASP, GDPR, NIS2, DORA, the Cyber Resilience Act or Greek cybersecurity law describe design influence, topic-level alignment or assessment support. They do not mean that CIRN is certified, endorsed, approved, validated or sponsored by NIST, SANS, ISC2, ISO/IEC, ENISA, CISA, FIRST, MITRE, the European Union, the Greek National Cybersecurity Authority or any other body. Use of CIRN does not make an organization compliant with any framework, law, contract or standard.</p>

        <h3>Session-only data-loss and confidentiality risk</h3>
        <p>Live incident data is plaintext browser-session state in the current tab. It is not encrypted at rest, not synchronized, not backed up and cannot be restored by CIRN after the browser session ends. Reloading may preserve it within the same tab session, but browser crash recovery, private windows, extensions, operating-system behavior, device loss, malware, screenshots, memory inspection and user actions are outside CIRN’s control. Closing the tab or browser, clearing site data, device failure or browser cleanup can permanently destroy the only copy.</p>
        <p>CIRN deliberately provides no export, import, backup, restore, synchronization or suite-handoff mechanism for incident case data. The sanctioned retention path is to generate the report and copy or print it through a separately approved organizational procedure before the session ends. Once information leaves the browser, the receiving clipboard, file, printout, screenshot, records system and recipients are entirely outside CIRN’s control and must be governed by organizational policy.</p>

        <h3>Reports are operational drafts, not authoritative submissions</h3>
        <p>A generated report is a session-rendered operational summary based on recorded information. It is not automatically complete, regulator-ready, evidentiary, signed, submitted or acknowledged. Copying or printing a report does not submit it to an authority. Acknowledgment recorded in CIRN means only that a receipt was recorded; it does not prove legal acceptance, completeness or correctness.</p>

        <h3>Safety and urgent escalation</h3>
        <p>If an incident may affect human safety, essential services, critical infrastructure, physical systems or life-safety functions, do not wait for software guidance. Escalate immediately through the organization’s emergency, safety, continuity and executive channels and involve the appropriate authorities. CIRN’s prioritization is not a substitute for urgent protective action.</p>

        <h3>No warranty</h3>
        <p>To the maximum extent permitted by applicable law, CIRN is provided as-is and as-available, without warranty of accuracy, completeness, currency, uninterrupted availability, offline operation, merchantability or fitness for a particular purpose. The user and organization remain responsible for decisions, actions, omissions, records, notifications, external copies and outcomes. Nothing in this disclaimer excludes liability that cannot lawfully be excluded.</p>
        <p>The detailed design boundaries are explained in the <Link to="/methodology">Methodology</Link> page.</p>
      </section>
    </main>
  );
}
