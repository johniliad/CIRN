import { useState } from 'react';
import type { ActionDefinition } from '@/domain/actionTypes';
import type { CaseSnapshot } from '@/domain/types';
import { actionStatusLabel, actionWorkArea, type NavigatorActionItem } from '@/navigator/model';
import { recordActionUpdate } from '@/services/actionUpdates';
import { guidanceForAction } from '@/navigator/guidance';

const COMMON_GROUPS: readonly { title: string; actionIds: readonly string[] }[] = [
  { title: 'Recognition and triage', actionIds: ['D01', 'D02', 'D03', 'D04', 'D06', 'D07', 'D08', 'D09', 'D10', 'D12'] },
  { title: 'Containment and coordination', actionIds: ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C08'] },
  { title: 'Evidence and communication', actionIds: ['H01', 'H02', 'X01', 'X02', 'X04'] },
  { title: 'Recovery and learning', actionIds: ['V01', 'V02', 'V04', 'V05', 'V08', 'M02', 'J01'] }
];

function itemFor(definition: ActionDefinition, snapshot: CaseSnapshot): NavigatorActionItem {
  const existing = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === definition.id) ?? null;
  return {
    key: existing?.occurrenceKey ?? `bulk:${definition.id}`,
    actionDefinitionId: definition.id,
    title: definition.title,
    stage: actionWorkArea(definition),
    state: existing?.state ?? 'PROPOSED',
    statusLabel: actionStatusLabel(existing?.state ?? 'PROPOSED'),
    urgency: definition.urgency,
    ownerRole: definition.ownerRole,
    why: 'Recorded as work already performed before or outside the current CIRN session.',
    expectedOutcome: definition.completionChecks[0] ?? 'Recorded operational result.',
    steps: guidanceForAction(definition).steps,
    completionProof: guidanceForAction(definition).completionProof,
    cautions: guidanceForAction(definition).cautions,
    preconditions: [],
    evidenceRequirements: definition.evidenceKinds,
    instance: existing,
    recommendation: null,
    staleReason: null
  };
}

export function BulkWorkRecorder({ snapshot, definitions, onSaved }: { snapshot: CaseSnapshot; definitions: readonly ActionDefinition[]; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const byId = new Map(definitions.map((definition) => [definition.id, definition]));

  function toggle(id: string): void {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  async function save(): Promise<void> {
    setSaving(true);
    setMessage('');
    try {
      let next = snapshot;
      for (const id of selected) {
        const definition = byId.get(id);
        if (!definition) continue;
        next = await recordActionUpdate(next, itemFor(definition, next), {
          state: 'COMPLETED',
          outcome: 'Done successfully',
          note: note.trim() || 'Recorded during bulk onboarding as work already performed.',
          evidenceReference: '',
          performedAt: null,
          performedBy: '',
          blockedReason: '',
          reviewAt: null,
          deferRisk: '',
          followUpRequired: false
        }, definitions);
      }
      onSaved(next);
      setSelected([]);
      setMessage(`${selected.length} previously completed action${selected.length === 1 ? '' : 's'} recorded. CIRN recalculated the current position.`);
    } catch (error) {
      setMessage(`Not fully saved — some earlier selections may have been recorded before the failure. ${error instanceof Error ? error.message : ''}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="operational-section bulk-work" data-testid="bulk-work-recorder">
      <summary>Already underway? Record common completed work in one pass</summary>
      <p>Select only work that actually happened. You can add details afterward; do not use this as a wish list.</p>
      {COMMON_GROUPS.map((group) => (
        <fieldset className="bulk-group" key={group.title}>
          <legend>{group.title}</legend>
          {group.actionIds.map((id) => {
            const definition = byId.get(id);
            if (!definition) return null;
            const existing = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === id && candidate.state === 'COMPLETED');
            return <label className="check" key={id}><input type="checkbox" disabled={Boolean(existing)} checked={selected.includes(id) || Boolean(existing)} onChange={() => toggle(id)} /> {definition.title}{existing ? ' — already recorded' : ''}</label>;
          })}
        </fieldset>
      ))}
      <label>Shared note — optional<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Example: performed by the SOC before CIRN was opened" /></label>
      <button type="button" disabled={!selected.length || saving} onClick={() => void save()}>Record selected completed work</button>
      <p role="status">{message}</p>
    </details>
  );
}
