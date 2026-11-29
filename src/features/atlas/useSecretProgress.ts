import {useCallback, useEffect, useState} from 'react';
import {COUNTERS, getCollectibleSubtype, SECRETS} from '../../data/codexData';
import {codexDb} from '../../db/codexDb';
import type {CustomPin, SecretStateRecord} from '../../types/codex';
import type {Secret} from '../../types/secret';
import {triggerHaptic} from '../../utils/haptics';

const SECRET_BY_ID = new Map<string, Secret>(SECRETS.map((s) => [s.id, s]));
const COUNTER_BY_ID = new Map(COUNTERS.map((c) => [c.id, c]));

function getMatchingCounterIds(secret: Secret): string[] {
  const ids: string[] = [];
  if (secret.category === 'stunt_jump') ids.push('counter-stunt-jumps');
  if (getCollectibleSubtype(secret) === 'flamingo') ids.push('counter-flamingos');
  if (secret.category === 'pawn_smash_grab') ids.push('counter-pawn-raids');
  if (secret.category === 'collectible' && secret.region === 'vice_dale_county') {
    ids.push('counter-collectibles');
  }
  return ids;
}

export function useSecretProgress() {
  const [states, setStates] = useState<Map<string, SecretStateRecord>>(() => new Map());
  const [customPins, setCustomPins] = useState<CustomPin[]>([]);

  const reload = useCallback(async () => {
    const [rows, pins] = await Promise.all([
      codexDb.secretStates.toArray(),
      codexDb.customPins.orderBy('createdAt').reverse().toArray(),
    ]);
    setStates(new Map(rows.map((r) => [r.secretId, r])));
    setCustomPins(pins);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      codexDb.secretStates.toArray(),
      codexDb.customPins.orderBy('createdAt').reverse().toArray(),
    ]).then(([rows, pins]) => {
      if (!active) return;
      setStates(new Map(rows.map((r) => [r.secretId, r])));
      setCustomPins(pins);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleFound = useCallback(async (secretId: string) => {
    triggerHaptic(15);
    const existing = await codexDb.secretStates.get(secretId);
    const nextFound = !existing?.found;
    const next: SecretStateRecord = {
      secretId,
      found: nextFound,
      favorite: existing?.favorite ?? false,
      personalNote: existing?.personalNote ?? '',
      updatedAt: new Date().toISOString(),
    };
    await codexDb.secretStates.put(next);

    // Auto-sync matching Cheat Vault counters
    const secret = SECRET_BY_ID.get(secretId);
    if (secret) {
      const counterIds = getMatchingCounterIds(secret);
      const delta = nextFound ? 1 : -1;
      for (const cid of counterIds) {
        const counterDef = COUNTER_BY_ID.get(cid);
        if (!counterDef) continue;
        const curRec = await codexDb.counterStates.get(cid);
        const curVal = curRec?.current ?? 0;
        const updatedVal = Math.max(0, Math.min(counterDef.target, curVal + delta));
        await codexDb.counterStates.put({
          counterId: cid,
          current: updatedVal,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    setStates((prev) => {
      const copy = new Map(prev);
      copy.set(secretId, next);
      return copy;
    });
  }, []);

  const toggleFavorite = useCallback(async (secretId: string) => {
    triggerHaptic(10);
    const existing = await codexDb.secretStates.get(secretId);
    const next: SecretStateRecord = {
      secretId,
      found: existing?.found ?? false,
      favorite: !existing?.favorite,
      personalNote: existing?.personalNote ?? '',
      updatedAt: new Date().toISOString(),
    };
    await codexDb.secretStates.put(next);
    setStates((prev) => {
      const copy = new Map(prev);
      copy.set(secretId, next);
      return copy;
    });
  }, []);

  const saveNote = useCallback(async (secretId: string, personalNote: string) => {
    triggerHaptic(10);
    const existing = await codexDb.secretStates.get(secretId);
    const next: SecretStateRecord = {
      secretId,
      found: existing?.found ?? false,
      favorite: existing?.favorite ?? false,
      personalNote,
      updatedAt: new Date().toISOString(),
    };
    await codexDb.secretStates.put(next);
    setStates((prev) => {
      const copy = new Map(prev);
      copy.set(secretId, next);
      return copy;
    });
  }, []);

  const addCustomPin = useCallback(
    async (pin: Omit<CustomPin, 'id' | 'createdAt'>) => {
      triggerHaptic(16);
      const record: CustomPin = {
        ...pin,
        id: `custom-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      await codexDb.customPins.put(record);
      setCustomPins((prev) => [record, ...prev]);
      return record;
    },
    [],
  );

  const deleteCustomPin = useCallback(async (pinId: string) => {
    triggerHaptic(12);
    await codexDb.customPins.delete(pinId);
    setCustomPins((prev) => prev.filter((p) => p.id !== pinId));
  }, []);

  return {
    states,
    customPins,
    reload,
    toggleFound,
    toggleFavorite,
    saveNote,
    addCustomPin,
    deleteCustomPin,
  };
}
