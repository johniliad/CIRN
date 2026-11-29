import type { CaseSnapshot } from '@/domain/types';
import { watermarkTrainingReport } from '@/training/exercise';

export function renderMarkdownReport(snapshot: CaseSnapshot): string {
  const incident = snapshot.incident;
  const body = `# CIRN incident report: ${incident.title}\n\nStatus: ${incident.status}\nRevision: ${incident.revision}\n\n## Observation\n${incident.shortObservation}\n\n## Actions\n${snapshot.actionInstances.map((action) => `- ${action.actionDefinitionId}: ${action.state}`).join('\n') || 'No action instances recorded.'}\n\n## Evidence\n${snapshot.evidence.map((item) => `- ${item.title}: ${item.preservationStatus}`).join('\n') || 'No evidence registered.'}\n`;
  return incident.caseMode === 'TRAINING' ? watermarkTrainingReport(body) : body;
}
