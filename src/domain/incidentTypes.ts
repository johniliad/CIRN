export interface IncidentTypeOption {
  readonly id: string;
  readonly label: string;
  readonly scenarioFactKey: string | null;
  readonly scenarioValue: boolean | null;
}

export const INCIDENT_TYPE_OPTIONS: readonly IncidentTypeOption[] = [
  { id: 'UNKNOWN', label: 'Unknown / still being assessed', scenarioFactKey: null, scenarioValue: null },
  { id: 'RANSOMWARE', label: 'Ransomware or destructive encryption', scenarioFactKey: 'scenario.ran.active', scenarioValue: true },
  { id: 'PHISHING', label: 'Phishing, credential theft or business email compromise', scenarioFactKey: 'scenario.phi.active', scenarioValue: true },
  { id: 'ENDPOINT', label: 'Endpoint malware or compromise', scenarioFactKey: 'scenario.end.active', scenarioValue: true },
  { id: 'PERSONAL_DATA', label: 'Personal-data exposure or breach', scenarioFactKey: 'scenario.pdb.active', scenarioValue: true },
  { id: 'SUPPLIER', label: 'Supplier or third-party incident', scenarioFactKey: 'scenario.sup.active', scenarioValue: true },
  { id: 'CLOUD', label: 'Cloud, SaaS or control-plane compromise', scenarioFactKey: 'scenario.cld.active', scenarioValue: true },
  { id: 'DDOS', label: 'Denial of service or availability attack', scenarioFactKey: 'scenario.dos.active', scenarioValue: true },
  { id: 'INSIDER', label: 'Insider or authorized-user misuse', scenarioFactKey: 'scenario.ins.active', scenarioValue: true },
  { id: 'OTHER', label: 'Other incident type', scenarioFactKey: null, scenarioValue: null }
] as const;

export const SCENARIO_FACT_KEYS = INCIDENT_TYPE_OPTIONS.flatMap((option) => option.scenarioFactKey ? [option.scenarioFactKey] : []);

export function scenarioSelections(types: readonly string[], activeScenarioKeys: readonly string[] = []): readonly { key: string; value: boolean; label: string }[] {
  return INCIDENT_TYPE_OPTIONS.flatMap((option) => {
    if (!option.scenarioFactKey) return [];
    const selected = types.includes(option.id);
    const wasActive = activeScenarioKeys.includes(option.scenarioFactKey);
    if (!selected && !wasActive) return [];
    return [{ key: option.scenarioFactKey, value: selected, label: option.label }];
  });
}
