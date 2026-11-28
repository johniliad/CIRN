import type { ObligationDefinition } from '@/domain/legalTypes';
import { parseLegalPack, type LegalPack } from '@/legal/packSchemas';
import nis2 from '@/packs/legal/nis2.json';
import greece from '@/packs/legal/greece.json';
import dora from '@/packs/legal/dora.json';
import gdpr from '@/packs/legal/gdpr.json';
import cra from '@/packs/legal/cra.json';
import digitalProviders from '@/packs/legal/digital-providers.json';

export function loadLegalPacks(): readonly LegalPack[] {
  return [nis2, greece, dora, gdpr, cra, digitalProviders].map((pack) => parseLegalPack(pack));
}

export function loadObligationDefinitions(): readonly ObligationDefinition[] {
  return loadLegalPacks().flatMap((pack) => pack.obligations as readonly ObligationDefinition[]);
}

export function legalPackByKey(profileKey: string): LegalPack | undefined {
  return loadLegalPacks().find((pack) => pack.profileKey === profileKey);
}
