export type BackendHealth = 'DISABLED' | 'AVAILABLE' | 'UNAVAILABLE';

export async function checkBackendHealth(url: string, timeoutMs: number): Promise<BackendHealth> {
  if (!url.trim()) return 'DISABLED';
  const timeout = Math.min(Math.max(timeoutMs, 1), 3_000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', cache: 'no-store' });
    return response.ok ? 'AVAILABLE' : 'UNAVAILABLE';
  } catch {
    return 'UNAVAILABLE';
  } finally {
    clearTimeout(timer);
  }
}
