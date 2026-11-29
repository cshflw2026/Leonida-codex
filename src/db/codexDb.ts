import Dexie, {type Table} from 'dexie';
import type {
  CounterStateRecord,
  CustomPin,
  MysteryEntry,
  MysteryPhotoRecord,
  PreferenceRecord,
  QuizProgressRecord,
  SecretStateRecord,
  TrophyStateRecord,
} from '../types/codex';

export class CodexDatabase extends Dexie {
  secretStates!: Table<SecretStateRecord, string>;
  counterStates!: Table<CounterStateRecord, string>;
  mysteryEntries!: Table<MysteryEntry, string>;
  mysteryPhotos!: Table<MysteryPhotoRecord, string>;
  trophyStates!: Table<TrophyStateRecord, string>;
  quizProgress!: Table<QuizProgressRecord, string>;
  preferences!: Table<PreferenceRecord, string>;
  customPins!: Table<CustomPin, string>;

  constructor() {
    super('gta-vi-codex-db');
    this.version(1).stores({
      secretStates: 'secretId, found, favorite, updatedAt',
      counterStates: 'counterId, updatedAt',
      mysteryEntries: 'id, secretId, status, updatedAt',
      mysteryPhotos: 'id, mysteryId, createdAt',
      trophyStates: 'trophyId, unlocked, updatedAt',
      quizProgress: 'questionId, lastAnsweredAt',
      preferences: 'key',
    });
    this.version(2).stores({
      secretStates: 'secretId, found, favorite, updatedAt',
      counterStates: 'counterId, updatedAt',
      mysteryEntries: 'id, secretId, status, updatedAt',
      mysteryPhotos: 'id, mysteryId, createdAt',
      trophyStates: 'trophyId, unlocked, updatedAt',
      quizProgress: 'questionId, lastAnsweredAt',
      preferences: 'key',
      customPins: 'id, createdAt',
    });
  }
}

export const codexDb = new CodexDatabase();

const SEEDED_MYSTERIES: MysteryEntry[] = [
  {
    id: 'mystery-grassrivers-bunker',
    secretId: 'secret-grassrivers-bunker',
    title: 'Grassrivers Sealed Bunker (Code 085355)',
    status: 'investigating',
    theoryNotes:
      'Outer tree keypad accepts 085355 (OBSESS) for Cold War 556 & tank access, but deeper bulkhead doors inside President Joe Russo’s bunker emit low-frequency hums.',
    evidence: [
      {
        id: 'ev-1',
        text: 'Tree keypad near Big Pine accepts 085355 (OBSESS).',
        createdAt: '2026-11-29T10:00:00.000Z',
      },
      {
        id: 'ev-2',
        text: 'Inner blast door displays 3 unpowered conduit symbols matching Leonida substations.',
        createdAt: '2026-11-29T10:15:00.000Z',
      },
    ],
    photoIds: [],
    updatedAt: '2026-11-29T10:15:00.000Z',
  },
  {
    id: 'mystery-manifest-horse',
    secretId: 'secret-manifest-horse-statue',
    title: 'Manifest Canyon Horse Statue (1982)',
    status: 'investigating',
    theoryNotes:
      'Approaching the WAiNK sculpture triggers rhythmic controller pulses resembling Morse code. Possibly connected to stone circles atop Mount Kalaga.',
    evidence: [
      {
        id: 'ev-3',
        text: 'Four horses around a globe pillar dated 1982 in Kelly County.',
        createdAt: '2026-11-29T10:30:00.000Z',
      },
    ],
    photoIds: [],
    updatedAt: '2026-11-29T10:30:00.000Z',
  },
  {
    id: 'mystery-substation-cipher',
    title: '2002 Vice City Portal / Substation Cipher',
    status: 'investigating',
    theoryNotes:
      'Numbered power substations across Vice-Dale County feature etched coordinates and ultraviolet paint markings visible only under vehicle headlights.',
    evidence: [],
    photoIds: [],
    updatedAt: '2026-11-29T10:45:00.000Z',
  },
];

export async function ensureSeededMysteries(): Promise<void> {
  const count = await codexDb.mysteryEntries.count();
  if (count === 0) {
    await codexDb.mysteryEntries.bulkPut(SEEDED_MYSTERIES);
  }
}
