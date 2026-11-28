import type { OfflineManifest } from '@/offline/manifest';
import { validateOfflineManifest } from '@/offline/manifest';

const STAGED_KEY = 'cirn.stagedUpdate';

export async function stageUpdate(manifest: OfflineManifest): Promise<{ validated: boolean; errors: string[] }> {
  const errors: string[] = [];
  if (!await validateOfflineManifest(manifest)) errors.push('Offline update manifest failed schema or integrity validation.');
  if (!errors.length) localStorage.setItem(STAGED_KEY, JSON.stringify(manifest));
  return { validated: errors.length === 0, errors };
}

export async function activateStagedUpdate(acknowledgedByUser: boolean): Promise<void> {
  if (!acknowledgedByUser) throw new Error('Offline update activation requires explicit user acknowledgement.');
  if (!localStorage.getItem(STAGED_KEY)) throw new Error('No validated offline update is staged.');
  localStorage.removeItem(STAGED_KEY);
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.update()));
}

export async function rollbackIncompleteUpdate(): Promise<void> {
  localStorage.removeItem(STAGED_KEY);
  if (typeof caches !== 'undefined') await caches.delete('cirn-offline-incomplete');
}
