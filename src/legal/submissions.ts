import type { ClockResult, SubmissionRecord } from '@/domain/legalTypes';
import { submissionRecordEntitySchema } from '@/domain/entitySchemas';

export const submissionRecordSchema = submissionRecordEntitySchema;

export function validateSubmission(input: unknown): SubmissionRecord {
  const submission = submissionRecordSchema.parse(input) as SubmissionRecord;
  if (submission.submittedAt !== null) {
    if (!submission.channel.trim() || !submission.sender?.trim() || !submission.recipientReference?.trim()) {
      throw new Error('An actual submission requires channel, sender and recipient reference.');
    }
  }
  if (submission.receiptReceivedAt !== null && !submission.receiptReference?.trim()) {
    throw new Error('A recorded receipt requires a receipt reference.');
  }
  if (submission.receiptReceivedAt === null && submission.acknowledgementMeaning === 'ACKNOWLEDGED') {
    throw new Error('Acknowledgement cannot be claimed without a receipt time.');
  }
  return submission;
}

export function submissionSatisfiesObligation(submission: SubmissionRecord | null | undefined): boolean {
  return submission?.submittedAt != null;
}

export function submissionState(submission: SubmissionRecord | null): 'NOT_SUBMITTED' | 'SUBMITTED_UNCONFIRMED' | 'ACKNOWLEDGED' {
  if (!submissionSatisfiesObligation(submission)) return 'NOT_SUBMITTED';
  if (submission?.receiptReceivedAt && (submission.acknowledgementMeaning === 'ACKNOWLEDGED' || submission.acknowledgementMeaning === 'RECEIPT_ONLY')) return 'ACKNOWLEDGED';
  return 'SUBMITTED_UNCONFIRMED';
}

export function clockSatisfiedByActualSubmission(clock: ClockResult): boolean {
  return submissionSatisfiesObligation(clock.actualSubmission);
}
