import { describe, expect, it } from 'vitest';
import { createHandoffPackage, serializeHandoff, validateHandoffOrigin, validateImportedHandoff } from '@/integration/handoff';
import { makeSnapshot } from '../domain/fixtures';

describe('future suite adapter handoffs', () => {
  it('creates versioned explicitly selected handoff packages with pseudonymous case IDs', () => {
    const snapshot = makeSnapshot();
    const handoff = createHandoffPackage(snapshot, { kind: 'REGULATORY_ASSESSMENT', targetApp: 'EU_CYBER_INCIDENT', selectedFields: ['timestamps', 'entityContexts', 'unresolvedQuestions'], nowUtc: '2026-01-01T00:00:00.000Z' });
    expect(handoff.formatVersion).toBe(1);
    expect(handoff.casePseudonymousId).not.toBe(snapshot.incident.id);
    expect(Object.keys(handoff.fields)).toEqual(['timestamps', 'entityContexts', 'unresolvedQuestions']);
    expect(validateImportedHandoff(JSON.parse(serializeHandoff(handoff))).targetApp).toBe('EU_CYBER_INCIDENT');
  });

  it('rejects secret fields, malformed packages and wildcard browser origins', () => {
    const snapshot = makeSnapshot();
    expect(() => createHandoffPackage(snapshot, { kind: 'THREAT_CONTEXT', targetApp: 'THREATPULSE', selectedFields: ['passphrase'], nowUtc: '2026-01-01T00:00:00.000Z' })).toThrow('Secrets');
    expect(() => validateImportedHandoff({ format: 'other' })).toThrow('Unsupported');
    expect(validateHandoffOrigin('https://threatpulse.iliadis.net', ['https://threatpulse.iliadis.net'])).toBe(true);
    expect(validateHandoffOrigin('https://evil.example', ['*'])).toBe(false);
    expect(validateHandoffOrigin('http://threatpulse.iliadis.net', ['http://threatpulse.iliadis.net'])).toBe(false);
  });
});
