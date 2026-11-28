export type CirnErrorCode =
  | 'CONFIG_INVALID'
  | 'STORAGE_UNAVAILABLE'
  | 'VAULT_LOCKED'
  | 'VAULT_NOT_FOUND'
  | 'PASSPHRASE_INVALID'
  | 'IMPORT_INVALID'
  | 'IMPORT_TOO_LARGE'
  | 'EXPORT_FAILED'
  | 'PACK_INVALID'
  | 'PACK_SIGNATURE_INVALID'
  | 'CLOCK_CONFLICT'
  | 'CASE_NOT_FOUND'
  | 'REVISION_CONFLICT'
  | 'PERMISSION_DENIED'
  | 'VALIDATION_FAILED'
  | 'UNKNOWN';

const SAFE_MESSAGES: Record<CirnErrorCode, string> = {
  CONFIG_INVALID: 'The application configuration is invalid.',
  STORAGE_UNAVAILABLE: 'Browser storage is unavailable or does not have enough capacity.',
  VAULT_LOCKED: 'The local vault is locked. Unlock it to continue.',
  VAULT_NOT_FOUND: 'The requested local vault was not found.',
  PASSPHRASE_INVALID: 'The passphrase did not unlock this vault or package.',
  IMPORT_INVALID: 'The selected incident package is invalid or unsupported.',
  IMPORT_TOO_LARGE: 'The selected incident package exceeds the supported size or entry limit.',
  EXPORT_FAILED: 'The encrypted export could not be created.',
  PACK_INVALID: 'A methodology or legal pack failed validation.',
  PACK_SIGNATURE_INVALID: 'A methodology pack signature or digest could not be trusted.',
  CLOCK_CONFLICT: 'The deadline information is inconsistent and needs review.',
  CASE_NOT_FOUND: 'The requested incident case was not found.',
  REVISION_CONFLICT: 'The incident changed since this edit started. Reload and review the conflict.',
  PERMISSION_DENIED: 'This action is not permitted for the current workspace or role.',
  VALIDATION_FAILED: 'The entered information failed validation. Review the highlighted fields.',
  UNKNOWN: 'An unexpected application error occurred. No sensitive detail is shown.'
};

export class CirnError extends Error {
  readonly code: CirnErrorCode;
  readonly userMessage: string;

  constructor(code: CirnErrorCode, userMessage?: string, options?: ErrorOptions) {
    super(userMessage ?? SAFE_MESSAGES[code], options);
    this.name = 'CirnError';
    this.code = code;
    this.userMessage = userMessage ?? SAFE_MESSAGES[code];
  }
}

export function toSafeError(error: unknown): { code: CirnErrorCode; userMessage: string } {
  if (error instanceof CirnError) {
    return { code: error.code, userMessage: error.userMessage };
  }
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return { code: 'STORAGE_UNAVAILABLE', userMessage: SAFE_MESSAGES.STORAGE_UNAVAILABLE };
  }
  return { code: 'UNKNOWN', userMessage: SAFE_MESSAGES.UNKNOWN };
}
