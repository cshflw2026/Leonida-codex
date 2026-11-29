import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';
import {SpoilerMask} from '@/src/components/ui/SpoilerMask';
import {validateBackupEnvelope} from '@/src/db/backup';
import '@/src/i18n';
import i18n from '@/src/i18n';
import {useCodexStore} from '@/src/store/useCodexStore';

describe('Phase 1 Core Foundation', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('hr');
    useCodexStore.setState({
      language: 'hr',
      spoilerGuardEnabled: true,
      revealedIds: {},
    });
  });

  it('masks spoilerLevel > 0 by default and reveals per-item on click', () => {
    render(
      <SpoilerMask itemId="ufo-kelly" spoilerLevel={2}>
        <span>Hidden UFO details</span>
      </SpoilerMask>,
    );

    expect(screen.queryByText('Hidden UFO details')).not.toBeInTheDocument();
    const revealBtn = screen.getByRole('button', {name: /Otkrij spojler/i});
    fireEvent.click(revealBtn);
    expect(screen.getByText('Hidden UFO details')).toBeInTheDocument();
  });

  it('validates backup envelope strictly', () => {
    expect(validateBackupEnvelope(null)).toBe(false);
    expect(validateBackupEnvelope({schemaVersion: 2, app: 'gta-vi-codex'})).toBe(false);
    expect(
      validateBackupEnvelope({
        schemaVersion: 1,
        app: 'gta-vi-codex',
        exportedAt: '2026-11-29T00:00:00.000Z',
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
