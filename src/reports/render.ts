import type { CaseSnapshot } from '@/domain/types';

function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

function csvCell(value: unknown): string {
  const text = String(value ?? '');
  const safe = /^[=+\-@]/u.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function renderMarkdownReport(snapshot: CaseSnapshot): string {
  const incident = snapshot.incident;
  return `# CIRN incident report: ${incident.title}\n\nStatus: ${incident.status}\nRevision: ${incident.revision}\n\n## Observation\n${incident.shortObservation}\n\n## Actions\n${snapshot.actionInstances.map((action) => `- ${action.actionDefinitionId}: ${action.state}`).join('\n') || 'No action instances recorded.'}\n\n## Evidence\n${snapshot.evidence.map((item) => `- ${item.title}: ${item.preservationStatus}`).join('\n') || 'No evidence registered.'}\n`;
}

export function renderPrintableHtml(snapshot: CaseSnapshot): string {
  const incident = snapshot.incident;
  return `<!doctype html><html><head><meta charset="utf-8"><title>CIRN incident report</title></head><body><h1>${escapeHtml(incident.title)}</h1><p>Status: ${escapeHtml(incident.status)}</p><h2>Observation</h2><p>${escapeHtml(incident.shortObservation)}</p><h2>Evidence</h2><ul>${snapshot.evidence.map((item) => `<li>${escapeHtml(item.title)} — ${escapeHtml(item.preservationStatus)}</li>`).join('')}</ul></body></html>`;
}

export function renderCsvRegister(snapshot: CaseSnapshot, kind: 'EVIDENCE' | 'CUSTODY' | 'ACTIONS'): string {
  if (kind === 'EVIDENCE') return ['id,title,preservationStatus,source', ...snapshot.evidence.map((item) => [item.id, item.title, item.preservationStatus, item.source].map(csvCell).join(','))].join('\n');
  if (kind === 'CUSTODY') return ['id,evidenceId,eventType,transferAt', ...snapshot.custodyEvents.map((item) => [item.id, item.evidenceId, item.eventType, item.transferAt].map(csvCell).join(','))].join('\n');
  return ['id,actionDefinitionId,state,scopeId', ...snapshot.actionInstances.map((item) => [item.id, item.actionDefinitionId, item.state, item.scopeId].map(csvCell).join(','))].join('\n');
}
