import type { Recommendation } from '@/domain/actionTypes';

function rank(item: Recommendation, nowUtc: string): number {
  const dueSoon = item.dueAt !== null && item.dueAt.localeCompare(nowUtc) <= 0;
  if (item.rulePriorityClass === 'SAFETY' || item.executionRisk === 'SAFETY') return 1;
  if (item.rulePriorityClass === 'LEGAL_OR_EVIDENCE_URGENT' || (item.legalApplicability === 'CONFIRMED' && dueSoon) || item.executionRisk === 'EVIDENCE_LOSS') return 2;
  if (item.rulePriorityClass === 'CONTROL_TRUST' || item.urgency === 'IMMEDIATE' || item.urgency === 'HIGH') return 3;
  if (item.rulePriorityClass === 'CRITICAL_QUESTION' || (item.state === 'PROPOSED' && item.explanation.unknownPaths.length > 0)) return 4;
  if (item.rulePriorityClass === 'GATE_BLOCKER' || (item.workflowGate === 'REQUIRED_FOR_TRANSITION' && item.state === 'BLOCKED')) return 5;
  return 6;
}

function urgencyRank(item: Recommendation): number {
  return { IMMEDIATE: 0, HIGH: 1, NORMAL: 2, LOW: 3 }[item.urgency];
}

function compareNullable(left: string | null, right: string | null): number {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return left.localeCompare(right);
}

export function sortRecommendations(items: readonly Recommendation[], nowUtc: string): readonly Recommendation[] {
  return [...items].sort((left, right) => {
    const comparisons = [
      rank(left, nowUtc) - rank(right, nowUtc),
      urgencyRank(left) - urgencyRank(right),
      compareNullable(left.dueAt, right.dueAt),
      left.dependencyDepth - right.dependencyDepth,
      left.createdSequence - right.createdSequence,
      (left.pinnedByActorId === null ? 1 : 0) - (right.pinnedByActorId === null ? 1 : 0),
    ];
    const first = comparisons.find((value) => value !== 0);
    return first !== 0 && first !== undefined ? first : left.actionDefinition.id.localeCompare(right.actionDefinition.id);
  });
}
