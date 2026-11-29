import { describe, expect, it } from 'vitest';
import { CirnError, toSafeError } from '@/app/errors';

describe('toSafeError', () => {
  it('preserves safe CIRN error details', () => {
    const error = new CirnError('CASE_NOT_FOUND');
    expect(toSafeError(error)).toEqual({
      code: 'CASE_NOT_FOUND',
      userMessage: 'The requested incident case was not found.'
    });
  });

  it('does not expose unexpected exception details', () => {
    const result = toSafeError(new Error('sensitive internals'));
    expect(result.code).toBe('UNKNOWN');
    expect(result.userMessage).not.toContain('internals');
  });
});
