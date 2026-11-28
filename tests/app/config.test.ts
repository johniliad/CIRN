import { describe, expect, it } from 'vitest';
import { isSharedModeConfigured, readAppConfig } from '@/app/config';

describe('readAppConfig', () => {
  it('keeps optional backend empty by default', () => {
    const config = readAppConfig({} as ImportMetaEnv);
    expect(config.backendUrl).toBe('');
    expect(config.externalPackUpdatesEnabled).toBe(false);
    expect(isSharedModeConfigured(config)).toBe(false);
  });

  it('accepts an explicitly configured HTTPS backend URL', () => {
    const config = readAppConfig({
      VITE_CIRN_BACKEND_URL: 'https://backend.example.test',
      BASE_URL: '/cirn/',
      MODE: 'test',
      DEV: false,
      PROD: true,
      SSR: false
    } as ImportMetaEnv);
    expect(config.backendUrl).toBe('https://backend.example.test');
    expect(config.basePath).toBe('/cirn/');
    expect(isSharedModeConfigured(config)).toBe(true);
  });
});
