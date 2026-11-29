import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import secretsRaw from '@/data/secrets.json';
import {SecretsList} from '@/src/features/atlas/SecretsList';
import '@/src/i18n';
import type {Secret} from '@/src/types';

const secrets = secretsRaw as Secret[];

describe('Phase 2 Atlas & Secrets Dataset', () => {
  it('validates every secret has provenance sources, confidence, and valid coordinates', () => {
    expect(secrets.length).toBeGreaterThanOrEqual(500);

    const requiredIds = [
      'secret-skunk-ape',
      'secret-ufo-gellhorn',
      'secret-tv-tower-nest',
      'secret-cool-dog-jetski',
      'secret-dexter-apartment',
      'secret-michaels-boat',
      'secret-kalaga-meteorite',
      'secret-grassrivers-bunker',
      'secret-manifest-horse-statue',
      'secret-vc-2002-portal',
    ];
    for (const reqId of requiredIds) {
      expect(secrets.some((s) => s.id === reqId)).toBe(true);
    }

    for (const s of secrets) {
      expect(s.sources.length).toBeGreaterThan(0);
      expect(['high', 'medium', 'low', 'unverified']).toContain(s.confidence);
      expect(s.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (s.coords) {
        expect(typeof s.coords.approximate).toBe('boolean');
        expect(s.coords.x).toBeGreaterThanOrEqual(0);
        expect(s.coords.x).toBeLessThanOrEqual(16384);
        expect(s.coords.y).toBeGreaterThanOrEqual(0);
        expect(s.coords.y).toBeLessThanOrEqual(16384);
      }
    }
  });

  it('toggles found state in SecretsList', () => {
    const onSelect = vi.fn();
    const onToggleFound = vi.fn();
    render(
      <SecretsList
        secrets={secrets.slice(0, 5)}
        foundMap={{}}
        onSelectSecret={onSelect}
        onToggleFound={onToggleFound}
      />,
    );

    const foundButtons = screen.getAllByRole('button', {name: /Pronađeno/i});
    fireEvent.click(foundButtons[0]);
    expect(onToggleFound).toHaveBeenCalledWith(secrets[0].id, true);
  });
});
