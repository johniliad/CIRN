import { Link } from 'react-router';
import { APP_NAME } from '@/app/constants';
import { NAVIGATOR_STAGES } from '@/navigator/model';
import { baselineRuleRows, legalRows, standardsRows } from '@/ui/pages/methodologyContent';

export function MethodologyPage(): React.JSX.Element {
  return (
    <main className="cirn-main methodology-page" aria-labelledby="methodology-page-title">
      <p className="cirn-eyebrow">Methodology</p>
      <h1 id="methodology-page-title">How {APP_NAME} decides what matters next</h1>
      <p className="cirn-lead">CIRN combines a deterministic, data-defined action catalogue with explicit uncertainty, accountable decisions, iterative incident navigation and regulatory assessment inputs. It is designed for the stressful middle of an incident, when information is incomplete, several workstreams are active and the cost of forgetting the next consequential action is high.</p>

      <section className="card methodology-callout">
        <h2>The problems CIRN is designed to solve</h2>
        <div className="methodology-problem-grid">
          <div>
            <h3>Loss of orientation</h3>
            <p>Responders often know many things that could be done but not which action is most consequential now. CIRN keeps one current operational action prominent while preserving visibility of blockers, parallel work and what follows.</p>
          </div>
          <div>
            <h3>Unknown silently becomes “no”</h3>
            <p>Many tools treat a missing answer as a negative answer. CIRN treats unknown, disputed and unassessed information as explicit states so safety, evidence, legal and recovery decisions are not founded on silent assumptions.</p>
          </div>
          <div>
            <h3>Parallel work is mistaken for a queue</h3>
            <p>Evidence preservation, communication, legal assessment, containment and recovery can legitimately progress at the same time. CIRN separates continuous workstreams from the currently emphasized operational task.</p>
          </div>
          <div>
            <h3>Volatile evidence and clocks are forgotten</h3>
            <p>Logs expire, volatile state changes, awareness timestamps become disputed and reporting deadlines begin before applicability is fully understood. CIRN makes expiry, anchors, provisional clocks and review needs visible.</p>
          </div>
          <div>
            <h3>Decisions lose their rationale</h3>
            <p>During handover or post-incident review, “what happened” is not enough. CIRN records who decided, when, under what authority, with which alternatives, risks, uncertainty and expected impact.</p>
          </div>
          <div>
            <h3>Documentation competes with response</h3>
            <p>Documentation is embedded into the operational flow: start work, save progress, complete with explicit uncertainty where necessary, and preserve a timeline that can be copied or printed before the session ends.</p>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>How the product works</h2>
        <ol className="methodology-steps">
          <li><strong>Capture the initiating signal.</strong> The responder records the incident title, initial observation, optional severity and plausible incident types. The original observation and the time it was recorded remain distinct from later interpretation.</li>
          <li><strong>Record facts with state and provenance.</strong> Facts may be unknown, asserted, confirmed, disputed, refuted or superseded. They carry confidence, observation text, actor, source system and methodology version. Corrections are append-only revisions rather than silent overwrites.</li>
          <li><strong>Evaluate deterministic rules.</strong> Methodology predicates are data, not executable code. A closed predicate language supports Boolean, comparison, existence, elapsed-time, action-state and profile-state tests. Missing or disputed information is not converted into a false answer.</li>
          <li><strong>Rank operational consequences.</strong> Safety, evidence loss, control-plane trust, business disruption, legal/evidence urgency, dependency state, workflow gates and recommendation strength are evaluated as separate dimensions rather than compressed into one opaque score.</li>
          <li><strong>Show one current action without hiding the system of work.</strong> The Navigator emphasizes the next operationally important action while the journey, active parallel work, blockers, unresolved questions and upcoming work remain visible.</li>
          <li><strong>Guide execution.</strong> The action card explains why the work matters, what to do, what “done” means, which cautions apply and which evidence or completion proof is expected. Work can be started, progressed, blocked, completed, deferred, waived or marked not applicable with the appropriate rationale.</li>
          <li><strong>Recalculate after every correction.</strong> New facts, completed work, reopened services, disputed timestamps, recovered-service compromise or newly confirmed scope can unlock, reprioritize or invalidate work. Stale actions are marked for review rather than silently trusted.</li>
          <li><strong>Preserve the operational record for the session.</strong> Timeline and report views reconstruct decisions, uncertainty, evidence references, communications, deadlines and completion results. Because case data is session-only, any required retention must use the organization’s approved manual copy/print procedure before session end.</li>
        </ol>
      </section>

      <section className="card">
        <h2>The seven response areas</h2>
        <p>CIRN’s active-incident navigation uses DAIR-informed activity language. Preparation is continuous organizational readiness outside the active incident journey. Scope, Contain, Eradicate and Recover are iterative: new scope can reopen containment, eradication can expose additional persistence, and recovery validation can return the response to containment or analysis.</p>
        <div className="methodology-journey" role="table" aria-label="CIRN response areas and framework relationships">
          <div role="row" className="methodology-journey-head"><span role="columnheader">Area</span><span role="columnheader">Operational purpose</span><span role="columnheader">Framework relationship</span></div>
          {NAVIGATOR_STAGES.map((stage, index) => (
            <div role="row" key={stage.id}>
              <span role="cell" data-label="Area"><strong>{index + 1} of 7 · {stage.title}</strong></span>
              <span role="cell" data-label="Operational purpose">{stage.description}</span>
              <span role="cell" data-label="Framework relationship">{stage.nistRelationship}</span>
            </div>
          ))}
        </div>
        <p>The internal action catalogue also carries nine workstream tags — preparation, detection, containment, eradication, recovery, remediation, closure, post-incident review and evidence retention. Those tags are implementation taxonomy, not a linear user journey; CIRN maps them into the seven response areas or continuous parallel work.</p>
      </section>

      <section className="card">
        <h2>Facts, uncertainty and corrections</h2>
        <p>CIRN’s central epistemic rule is simple: <strong>unknown is not no</strong>. A question can be unanswered, credibly suspected, confirmed, ruled out, disputed or corrected. These states have different operational consequences.</p>
        <div className="methodology-state-grid">
          <div><h3>Unknown</h3><p>Not established. It can generate a question, a provisional plan or a review requirement; it must not silently suppress risk.</p></div>
          <div><h3>Asserted / suspected</h3><p>Reported or plausible but not independently confirmed. It may justify protective action while remaining visibly unconfirmed.</p></div>
          <div><h3>Confirmed / refuted</h3><p>Established or ruled out to the recorded confidence and provenance standard. The underlying actor, time and rationale remain attached.</p></div>
          <div><h3>Disputed</h3><p>Conflicting information exists. Deterministic logic treats it cautiously rather than choosing whichever answer is convenient.</p></div>
          <div><h3>Superseded</h3><p>A correction replaced the prior fact. The prior version remains in the journal so the reason for changing the plan can be reconstructed.</p></div>
        </div>
        <p>Completion under uncertainty is possible when the responder explicitly records that uncertainty. CIRN then carries that qualification into the completion result, timeline and report instead of hiding it in free text.</p>
      </section>

      <section className="card">
        <h2>Deterministic recommendation engine</h2>
        <p>CIRN is not a generative-AI incident responder and does not improvise a plan from hidden model weights. Recommendations are produced by deterministic evaluation of versioned action definitions, closed predicates, dependencies, recorded facts and explicit rule priorities.</p>
        <ul className="methodology-check-list">
          <li><strong>Action catalogue:</strong> 157 versioned actions cover baseline response plus ransomware, phishing, personal-data exposure, denial of service, endpoint, cloud, supplier and insider scenarios.</li>
          <li><strong>Baseline rules:</strong> 22 curated cross-cutting rules elevate safety, evidence expiry, leadership, regulatory assessment, control-plane compromise, recovery validation, closure, legal holds, session loss and methodology update risk.</li>
          <li><strong>Dependencies:</strong> an action can depend on completion or another explicitly permitted terminal state. Cancellation, waiver or not-applicable does not satisfy a dependency unless the action definition says so.</li>
          <li><strong>Explainability:</strong> action details expose rule identifier, methodology pack/version, preconditions, evidence expectations, completion proof and source mappings where available.</li>
          <li><strong>Revalidation:</strong> when facts or scope change incompatibly, affected completed work can require review rather than pretending the original result remains valid.</li>
          <li><strong>Integrity:</strong> bundled packs are schema-validated, digest-checked, publisher-signed and scanned for executable content. External pack distribution remains outside the approved product scope; methodology changes are distributed only through reviewed application releases.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Baseline rule catalogue</h2>
        <p>The 22 baseline rules are cross-cutting guards. They do not execute technical or legal actions; they propose, reprioritize or constrain work and expose why it matters. The summaries below are operational explanations, not literal predicate syntax.</p>
        <div className="methodology-table" role="table" aria-label="CIRN baseline rules">
          <div role="row" className="methodology-table-head"><span role="columnheader">Rule</span><span role="columnheader">Priority class</span><span role="columnheader">Operational consequence</span></div>
          {baselineRuleRows.map(([rule, priority, consequence]) => <div role="row" key={rule}><span role="cell" data-label="Rule"><strong>{rule}</strong></span><span role="cell" data-label="Priority class">{priority}</span><span role="cell" data-label="Operational consequence">{consequence}</span></div>)}
        </div>
        <p>In the current implementation, an unknown positive trigger does not create a positive rule match (the rule-level implementation label is <code>ASSUME_FALSE</code>). CIRN therefore surfaces important unknowns separately through embedded assessment and explicit uncertainty rather than letting absence of a proposal look like absence of risk.</p>
      </section>

      <section className="card">
        <h2>Standards and methodological sources</h2>
        <p>The following sources informed the design. “Informed” or “aligned” means topic-level adaptation; it does not mean certification, endorsement, verbatim reproduction or automatic organizational compliance.</p>
        <div className="methodology-table" role="table" aria-label="Standards and methodological sources used by CIRN">
          <div role="row" className="methodology-table-head"><span role="columnheader">Source</span><span role="columnheader">How CIRN uses it</span><span role="columnheader">Boundary</span></div>
          {standardsRows.map((row) => <div role="row" key={row.source}><span role="cell" data-label="Source"><strong>{row.source}</strong></span><span role="cell" data-label="How CIRN uses it">{row.use}</span><span role="cell" data-label="Boundary">{row.boundary}</span></div>)}
        </div>
      </section>

      <section className="card">
        <h2>Legal and regulatory assessment model</h2>
        <p>CIRN separates organization applicability, incident-trigger applicability, reporting-route verification, awareness timestamps, deadline calculation, submission state and acknowledgment. These are distinct questions. A regulation can potentially apply to the organization while a particular incident trigger remains unassessed or not applicable.</p>
        <div className="methodology-table" role="table" aria-label="Regulatory frameworks represented in CIRN">
          <div role="row" className="methodology-table-head"><span role="columnheader">Regime</span><span role="columnheader">How CIRN uses it</span><span role="columnheader">Boundary</span></div>
          {legalRows.map((row) => <div role="row" key={row.source}><span role="cell" data-label="Regime"><strong>{row.source}</strong></span><span role="cell" data-label="How CIRN uses it">{row.use}</span><span role="cell" data-label="Boundary">{row.boundary}</span></div>)}
        </div>
        <p><strong>Clocks are planning and evidence objects, not automated legal conclusions.</strong> Missing, ranged or disputed anchors produce provisional or indeterminate states. Earliest/latest candidates can be shown for planning, but CIRN does not silently fill a legal anchor, pause a clock because a portal is unavailable or treat acknowledgment as acceptance of completeness.</p>
      </section>

      <section className="card">
        <h2>Methodology provenance and verification depth</h2>
        <p>The repository maintains a source register identifying each source, issuer, date, intended sections, verification depth and last-checked date. Verification depth distinguishes full-text review, partial review, abstract-only review, reference use and user-supplied material. This matters because not every source can or should be treated with the same authority.</p>
        <ul className="methodology-check-list">
          <li>Licensed or abstract-only sources are used only for high-level alignment; their text is not reproduced.</li>
          <li>Legal mappings remain assessment inputs unless article-level review has verified them for the intended use.</li>
          <li>Source updates do not rewrite historical awareness timestamps, submitted versions or the rationale that was valid at the time of a decision.</li>
          <li>Machine-readable mappings identify source IDs, mapping level, verifier, verification time and topic. They are traceability aids, not proof of legal sufficiency.</li>
        </ul>
      </section>

      <section className="card methodology-boundary">
        <h2>What the methodology deliberately does not do</h2>
        <ul>
          <li>It does not monitor networks, detect telemetry, execute containment, restore systems or preserve forensic evidence by itself.</li>
          <li>It does not replace incident-command authority, organizational policy, professional judgment, legal counsel, forensic specialists, safety escalation or regulator instructions.</li>
          <li>It does not certify compliance with NIST, ISO, SANS, GDPR, NIS2, DORA, CRA, Greek law, contracts or internal policy.</li>
          <li>It does not convert uncertain facts into convenient negative answers or hide uncertainty after completion.</li>
          <li>It does not provide durable incident-record retention, export, backup, synchronization, restore or multi-user collaboration for live case data.</li>
        </ul>
        <p>For readiness guidance, see <Link to="/prepare">Prepare</Link>. For isolated synthetic practice, use <Link to="/training">Training</Link>. For product scope, author attribution and the full disclaimer, see <Link to="/about">About</Link>.</p>
      </section>
    </main>
  );
}
