export const APP_ID = 'cirn' as const;
export const APP_NAME = 'Cyber Incident Response Navigator' as const;
export const SCHEMA_VERSION = 1 as const;
export const MAX_COLLECTION_ENTRIES = 512;
export const MAX_STRING_LENGTH = 20_000;
export const SESSION_IDLE_MS = 15 * 60 * 1000;
export const DEFAULT_CLOCK_ZONE = 'UTC' as const;
export const STORAGE_ESTIMATE_FALLBACK_BYTES = null;
export const TLP_LABELS = ['TLP:RED', 'TLP:AMBER', 'TLP:AMBER+STRICT', 'TLP:GREEN', 'TLP:CLEAR'] as const;
export const OFFLINE_STATUS_LABELS = {
  NOT_INSTALLED: 'Offline download incomplete',
  DOWNLOADING: 'Downloading offline bundle',
  VERIFYING: 'Verifying offline bundle',
  READY: 'Offline-ready',
  FAILED: 'Offline setup needs attention'
} as const;
export const OFFLINE_STATUS_HELP = {
  NOT_INSTALLED: 'The offline bundle has not been completely downloaded and verified yet.',
  DOWNLOADING: 'CIRN is downloading controlled offline assets.',
  VERIFYING: 'CIRN is verifying offline asset integrity.',
  READY: 'The application shell and controlled offline assets are available for offline reload.',
  FAILED: 'Offline setup could not verify controlled assets. Check hosting/CDN modification, missing static files and browser cache support.'
} as const;
export const INCIDENT_MODE_LABELS = {
  LIVE: 'LIVE INCIDENT',
  TRAINING: 'TRAINING — SYNTHETIC DATA'
} as const;
export const SAFE_PAGE_TITLE = 'CIRN' as const;
