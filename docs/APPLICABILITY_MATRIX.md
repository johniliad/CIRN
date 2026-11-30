# CIRN applicability matrix

Purpose: preserve the difference between organization applicability, incident trigger status, reporting route verification and CIRN operational assessment.
Profile statuses are NOT_ASSESSED, POTENTIALLY_APPLICABLE, APPLICABLE, NOT_APPLICABLE and REVIEW_REQUIRED.
An incident may activate several profiles; a profile can be applicable while a specific incident trigger remains unassessed or not applicable.
No row below permits an automatic legal conclusion when required article-level verification is incomplete.

## NIS2 general

- Applicability questions: entity establishment, sector, service, size, essential/important status, exemptions and Member State supervision.
- Authority: competent national authority is organization- and sector-specific; CIRN must not default every case to one national portal.
- Verified reporting route: none is universally verified for all entities; the route must be selected after assessment.
- Trigger awareness: ICT incident awareness and significance awareness are separate timestamp facts.
- Incomplete rules: consolidated national transpositions, sector exceptions, thresholds and portal versions require review.
- Output when incomplete: ASSESSMENT_REQUIRED with provisional planning clocks where an assessor supplies an anchor.

## Greek law profile

- Applicability questions: Greek establishment or service presence, entity category, sector, size and applicable authority under Law 5160/2024.
- Authority: Greek National Cybersecurity Authority route identified through S22, subject to sector-specific exceptions and validation.
- Verified reporting route: S22 provides early-warning and 72-hour/final forms as a maintained directory entry, not an embedded unversioned template.
- Trigger awareness: preserve official local terminology and EU milestone mapping without merging the concepts.
- Incomplete rules: current consolidated national law, implementing decisions, authority assignment and form versions.
- Output when incomplete: directory reference plus manual submission record; no fabricated national compliance badge.

## NIS2 digital-provider categories

- Applicability questions: whether the entity provides DNS, cloud computing, data-centre, managed service, managed security service, online marketplace, search engine, social-networking or trust services.
- Authority: determined by the applicable NIS2 implementation and provider establishment context.
- Verified reporting route: no single CIRN default; use the assessed national or authority-specified channel.
- Trigger awareness: significance under Regulation 2024/2690 is category-specific and distinct from generic NIS2 assumptions.
- Incomplete rules: exact article mappings, recurring-incident aggregation and financial-loss denominator logic for every category.
- Output when incomplete: worksheet available but automatic NOT_SIGNIFICANT conclusions are disabled.

## DORA financial entities

- Applicability questions: legal entity type, financial activity, authorization, group role and sector-specific NIS2 equivalence.
- Authority: relevant financial supervisory authority and any national additional routing must be recorded explicitly.
- Verified reporting route: forms and procedures require the reviewed 2025/302 mapping; generic JSON is not an official template.
- Trigger awareness: ICT incident awareness, major classification and each report submission are separate facts.
- Incomplete rules: Article-level classification qualifiers, estimation rules, recurring aggregation, exemption logic and holiday adjustment eligibility.
- Output when incomplete: ASSESSMENT_REQUIRED; never infer applicability or major status merely from the words financial services or high severity.

## GDPR controller

- Applicability questions: controller role, personal data involvement, breach type, data subjects, countries, risk and exceptions.
- Authority: lead or concerned supervisory authority depends on establishment and cross-border processing assessment.
- Verified reporting route: authority-specific channel must be configured; CIRN does not hard-code a universal EU portal.
- Trigger awareness: organizational awareness of a personal data breach is distinct from incident declaration.
- Incomplete rules: contextual risk, phased notification content, cross-border routing and documentation details.
- Output when incomplete: privacy/legal assessment task, breach register record and provisional planning rather than a clean compliant state.

## GDPR processor

- Applicability questions: processor or subprocessor role, controller relationship, contractual notice duties and actual awareness.
- Authority: normally notification to the controller rather than direct authority notification, subject to the legal/contractual assessment.
- Verified reporting route: controller contact and contractual channel are organization-configured records.
- Trigger awareness: processor awareness and controller notification time are separate evidence-backed facts.
- Incomplete rules: contract-specific clocks and cascading subprocessor obligations.
- Output when incomplete: contractual-duty assessment and controller-contact task without labeling it statutory authority notification.

## CRA manufacturer

- Applicability questions: manufacturer role, product with digital elements, placing on the market, support period and transitional application date.
- Authority: reporting process must follow the current official CRA route after verification.
- Verified reporting route: pending; CIRN stores a maintained directory entry rather than scraping forms.
- Trigger awareness: actively exploited vulnerability awareness and severe incident awareness are separate clocks.
- Incomplete rules: product scope, role, measure availability, final-report anchor and current reporting procedure.
- Output when incomplete: ASSESSMENT_REQUIRED; ordinary enterprise malware never generates CRA duties by itself.

## Required applicability worksheet fields

- Legal entity name, establishment, countries of service and group relationship.
- Sector, service categories, regulated roles, size class and claimed exemptions.
- Controller, processor, manufacturer, provider, supplier and financial-entity roles assessed independently.
- Contracts, supervisory relationships, authority contacts and validated reporting channels.
- Assessor identity, assessment date, source versions, confidence and next review date.
- Whether facts are asserted, confirmed, disputed, refuted or unknown.
- Which entity in a group owes each duty; group membership alone is not a duty determination.

## Incident trigger questions

- What was first observed, when was the organization aware, and which awareness meaning is claimed?
- Are confidentiality, integrity, availability or authenticity affected, and for which services or data?
- Are people at risk of physical, safety, financial, privacy or other material consequences?
- Are services critical, cross-border, recurring or dependent on named digital-provider categories?
- Is malicious unauthorized access, data loss, personal data breach, product vulnerability exploitation or severe product incident credibly indicated?
- Which facts are estimates, which methods produced them, and when must estimates be refreshed?

## Reporting-route verification record

The legal worksheet displays maintained directory entries for the Greek NCA route, DORA 2025/302 forms/procedures and the currently unverified CRA reporting process where those entries exist. These entries are review aids, not authority to submit. Each operational record must still capture:

- Route owner, authority or recipient, channel, form/version identifier and last checked date.
- Whether the route is official, contractual, internal, manual fallback or unverified.
- Whether portal unavailability changes the channel task without pausing the underlying clock.
- Submission time, sender, exact content version, receipt/acknowledgment and follow-up obligations.
- Acknowledgment is recorded as receipt only; it is not treated as acceptance of completeness.

## Explicit non-conclusions

- CIRN severity is not a NIS2, DORA, GDPR or CRA classification.
- A data-breach label is not itself a GDPR notification decision.
- Supplier notification does not automatically satisfy the affected organization's duties.
- Encrypted data or backup restoration does not automatically remove breach or availability analysis.
- A downloaded draft is not submitted; an acknowledgment is not legal acceptance.

## Cross-profile conflict handling

- EU, national, sector, contractual and internal clocks are separate records.
- A faster internal target never rewrites a statutory or contractual outer limit.
- The assessor, assessment date, source versions and unresolved questions are mandatory context.
- Unknown applicability creates work and provisional planning; it does not create a green compliance result.
- Legal profiles lacking article-level verification output ASSESSMENT_REQUIRED.
- Source updates never rewrite prior awareness, decisions or submitted report versions.
- Offline display uses embedded summaries and last-verified dates when external authority links are unavailable.
