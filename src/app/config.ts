import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .url()
  .or(z.literal(''))
  .optional();

const envSchema = z.object({
  VITE_CIRN_BACKEND_URL: optionalUrl,
  VITE_CIRN_APP_VERSION: z.string().trim().min(1).optional(),
  BASE_URL: z.string().trim().min(1).optional(),
  MODE: z.string().trim().min(1).optional()
});

export type AppConfig = {
  readonly backendUrl: string;
  readonly appVersion: string;
  readonly basePath: string;
  readonly mode: string;
  readonly externalPackUpdatesEnabled: false;
};

export function readAppConfig(env: ImportMetaEnv): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    return {
      backendUrl: '',
      appVersion: '0.1.0',
      basePath: '/',
      mode: 'configuration-error',
      externalPackUpdatesEnabled: false
    };
  }
  return {
    backendUrl: parsed.data.VITE_CIRN_BACKEND_URL ?? '',
    appVersion: parsed.data.VITE_CIRN_APP_VERSION ?? '0.1.0',
    basePath: parsed.data.BASE_URL ?? '/',
    mode: parsed.data.MODE ?? 'production',
    externalPackUpdatesEnabled: false
  };
}

export function isSharedModeConfigured(config: AppConfig): boolean {
  return config.backendUrl.length > 0;
}
