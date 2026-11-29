import Dexie, {type Table} from 'dexie';
import type {MysteryEntry, MysteryPhoto} from '@/src/types';

export interface SecretStateRow {
  secretId: string;
  found: boolean;
  favorite: boolean;
  personalNote: string;
  updatedAt: string;
}

export interface CounterStateRow {
  counterId: string;
  current: number;
  updatedAt: string;
}

export interface TrophyStateRow {
  trophyId: string;
  unlocked: boolean;
  updatedAt: string;
}

export interface QuizProgressRow {
  questionId: string;
  answeredCorrectly: boolean;
  lastAnsweredAt: string;
}

export interface PreferenceRow {
  key: string;
  value: string | boolean | number;
}

export class CodexDatabase extends Dexie {
  secretStates!: Table<SecretStateRow, string>;
  counterStates!: Table<CounterStateRow, string>;
  mysteryEntries!: Table<MysteryEntry, string>;
  mysteryPhotos!: Table<MysteryPhoto, string>;
  trophyStates!: Table<TrophyStateRow, string>;
  quizProgress!: Table<QuizProgressRow, string>;
  preferences!: Table<PreferenceRow, string>;

  constructor(name = 'gta-vi-codex-db') {
    super(name);
    this.version(1).stores({
      secretStates: 'secretId, found, favorite, updatedAt',
      counterStates: 'counterId, updatedAt',
      mysteryEntries: 'id, secretId, status, updatedAt',
      mysteryPhotos: 'id, mysteryId, createdAt',
      trophyStates: 'trophyId, unlocked, updatedAt',
      quizProgress: 'questionId, lastAnsweredAt',
      preferences: 'key',
    });
  }
}

export const codexDb = new CodexDatabase();

export async function getPreference<T extends string | boolean | number>(
  key: string,
  fallback: T,
  db: CodexDatabase = codexDb,
): Promise<T> {
  const row = await db.preferences.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setPreference(
  key: string,
  value: string | boolean | number,
  db: CodexDatabase = codexDb,
): Promise<void> {
  await db.preferences.put({key, value});
}
