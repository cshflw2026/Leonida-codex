import {describe, expect, it} from 'vitest';
import {buildTonightPlan} from '../../src/utils/planner';
import {isSpoilerMasked} from '../../src/utils/spoiler';
import {validateBackupEnvelope} from '../../src/db/backup';
import rawSecrets from '../../data/secrets.json';
import type {Secret} from '../../src/types/secret';

const secrets = rawSecrets as Secret[];

describe('GTA VI Codex core logic', () => {
  it('masks spoilerLevel >= 1 when Spoiler Guard is enabled unless revealed', () => {
    expect(isSpoilerMasked(0, true, {}, 's1')).toBe(false);
    expect(isSpoilerMasked(1, true, {}, 's1')).toBe(true);
    expect(isSpoilerMasked(2, true, {s1: true}, 's1')).toBe(false);
    expect(isSpoilerMasked(2, false, {}, 's2')).toBe(false);
  });

  it('builds a tonight plan within budget and respects found items', () => {
    const firstId = secrets[0].id;
    const plan = buildTonightPlan(secrets, {
      budgetMinutes: 60,
      prioritizeNight: true,
      regionFilter: 'all',
      foundIds: new Set([firstId]),
    });
    expect(plan.items.length).toBeGreaterThan(0);
    expect(plan.items.some((s) => s.id === firstId)).toBe(false);
    expect(plan.totalMinutes).toBeLessThanOrEqual(60);
  });

  it('validates backup envelope schema strictly', () => {
    expect(validateBackupEnvelope(null)).toBe(false);
    expect(validateBackupEnvelope({schemaVersion: 2, app: 'gta-vi-codex'})).toBe(false);
    expect(
      validateBackupEnvelope({
        schemaVersion: 1,
        exportedAt: '2026-11-29T00:00:00Z',
        app: 'gta-vi-codex',
        data: {
          secretStates: [],
          counterStates: [],
          mysteryEntries: [],
          mysteryPhotos: [],
          trophyStates: [],
          quizProgress: [],
          preferences: [],
        },
      }),
    ).toBe(true);
  });
});
