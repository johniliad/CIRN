import type { EvidenceRecord, LegalHold } from '@/domain/types';

export function evaluateRetention(record: EvidenceRecord, holds: readonly LegalHold[], nowUtc: string): { reviewDue: boolean; disposalBlocked: boolean; reasons: string[] } {
  const now = Date.parse(nowUtc);
  const reasons: string[] = [];
  const activeHolds = holds.filter((hold) => hold.active && hold.caseId === record.caseId);
  for (const hold of activeHolds) reasons.push(`Active legal hold: ${hold.reason}`);
  let reviewDue = false;
  if (record.expectedExpiryAt && Date.parse(record.expectedExpiryAt) <= now) {
    reviewDue = true;
    reasons.push('Recorded evidence retention review point has been reached.');
  }
  if (record.volatileDataRisk && record.preservationStatus !== 'INDEPENDENTLY_VERIFIED') {
    reviewDue = true;
    reasons.push('Volatile evidence requires urgent independent verification.');
  }
  return { reviewDue, disposalBlocked: activeHolds.length > 0, reasons };
}
