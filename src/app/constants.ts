export const APP_ID = 'cirn' as const;
export const APP_NAME = 'Cyber Incident Response Navigator' as const;
export const SCHEMA_VERSION = 1 as const;
export const EXPORT_FORMAT_VERSION = 1 as const;
export const IMPORT_FILE_EXTENSION = '.cirn' as const;
export const MAX_IMPORT_BYTES = 25 * 1024 * 1024;
export const MAX_IMPORT_ENTRIES = 512;
export const MAX_STRING_LENGTH = 20_000;
export const SESSION_IDLE_MS = 15 * 60 * 1000;
export const DEFAULT_CLOCK_ZONE = 'UTC' as const;
export const STORAGE_ESTIMATE_FALLBACK_BYTES = null;
export const LOCAL_REPORT_FORMATS = ['CIRN_PACKAGE', 'MARKDOWN', 'HTML_PRINT', 'CSV_REGISTER', 'ICS_REMINDER'] as const;
export const EXPORT_PROFILES = ['FULL', 'EXECUTIVE', 'REDACTED'] as const;
export const TLP_LABELS = ['TLP:RED', 'TLP:AMBER', 'TLP:AMBER+STRICT', 'TLP:GREEN', 'TLP:CLEAR'] as const;
export const OFFLINE_STATUS_LABELS = {
  NOT_INSTALLED: 'Offline download incomplete',
  DOWNLOADING: 'Downloading offline bundle',
  VERIFYING: 'Verifying offline bundle',
  READY: 'Offline-ready',
  FAILED: 'Offline setup failed'
} as const;
export const INCIDENT_MODE_LABELS = {
  LIVE: 'LIVE INCIDENT',
  TRAINING: 'TRAINING — SYNTHETIC DATA',
  MEMORY_ONLY: 'MEMORY-ONLY — NOT PERSISTED'
} as const;
export const SAFE_PAGE_TITLE = 'CIRN' as const;
