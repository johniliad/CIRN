import { describe, expect, it } from 'vitest';
import { CirnError, toSafeError } from '@/app/errors';

describe('toSafeError', () => {
  it('preserves safe CIRN error details', () => {
    const error = new CirnError('VAULT_LOCKED');
    expect(toSafeError(error)).toEqual({
      code: 'VAULT_LOCKED',
      userMessage: 'The local vault is locked. Unlock it to continue.'
    });
  });

  it('does not expose unexpected exception details', () => {
    const result = toSafeError(new Error('sensitive internals'));
    expect(result.code).toBe('UNKNOWN');
    expect(result.userMessage).not.toContain('internals');
  });
});
