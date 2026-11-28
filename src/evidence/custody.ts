import { newId } from '@/app/ids';
import type { Actor, CustodyEvent, EvidenceRecord, LegalHold } from '@/domain/types';

export type NewEvidenceInput = Omit<EvidenceRecord, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'caseMode' | 'provenance' | 'collectorActorId' | 'custodyOwnerActorId' | 'recordedAt'> & Partial<Pick<EvidenceRecord, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'caseMode' | 'provenance' | 'collectorActorId' | 'custodyOwnerActorId' | 'recordedAt'>>;

export function registerEvidence(input: NewEvidenceInput, actor: Actor, nowUtc: string): EvidenceRecord {
  if (!input.externalLocationReference.trim()) throw new Error('Evidence requires an external preservation location reference.');
  if (!input.authorityPurpose.trim() || !input.collectionMethod.trim()) throw new Error('Evidence requires authority purpose and collection method.');
  return {
    ...input,
    id: input.id ?? newId(),
    schemaVersion: input.schemaVersion ?? 1,
    createdAt: input.createdAt ?? nowUtc,
    updatedAt: input.updatedAt ?? nowUtc,
    caseMode: input.caseMode ?? actor.caseMode,
    provenance: input.provenance ?? actor.provenance,
    collectorActorId: input.collectorActorId ?? actor.id,
    custodyOwnerActorId: input.custodyOwnerActorId ?? actor.id,
    recordedAt: input.recordedAt ?? nowUtc
  };
}

export function appendCustodyEvent(record: EvidenceRecord, event: CustodyEvent): EvidenceRecord {
  if (event.evidenceId !== record.id || event.caseId !== record.caseId) throw new Error('Custody event belongs to different evidence.');
  if (event.eventType === 'TRANSFERRED' && !event.toCustodianActorId) throw new Error('Custody transfer requires a receiving custodian.');
  if (event.eventType === 'CORRECTED' && !event.correctsCustodyEventId) throw new Error('Custody correction must identify the corrected event.');
  return {
    ...record,
    updatedAt: event.updatedAt,
    custodyOwnerActorId: event.eventType === 'TRANSFERRED' ? event.toCustodianActorId ?? record.custodyOwnerActorId : record.custodyOwnerActorId,
    hashStatus: event.hashVerificationStatus === 'MATCHED' ? 'VERIFIED' : event.hashVerificationStatus === 'MISMATCH' ? 'MISMATCH' : record.hashStatus
  };
}

export function canRequestDisposition(record: EvidenceRecord, holds: readonly LegalHold[]): { allowed: boolean; reasons: string[] } {
  const active = holds.filter((hold) => hold.active && hold.caseId === record.caseId);
  const reasons = active.map((hold) => `Blocked by active legal hold: ${hold.reason}`);
  if (record.preservationStatus !== 'CONFIRMED_EXTERNALLY' && record.preservationStatus !== 'INDEPENDENTLY_VERIFIED') reasons.push('External preservation is not confirmed.');
  return { allowed: reasons.length === 0, reasons };
}
