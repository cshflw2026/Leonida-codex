import type {ConfidenceLevel, LeonidaRegion, LocalizedText, SourceRef} from './secret';

export interface CounterItem {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  category: 'collectible' | 'stunt' | 'combat' | 'fitness' | 'exploration';
  target: number;
  linkedCheatIds: string[];
  region?: LeonidaRegion;
  linkedCategory?: string;
}

export type TrophyGrade = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface TrophyItem {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  grade: TrophyGrade;
  hidden: boolean;
  spoilerLevel: 0 | 1 | 2;
  linkedSecretId?: string;
  guideNote?: LocalizedText;
  sources: SourceRef[];
  confidence: ConfidenceLevel;
}

export type MysteryStatus = 'investigating' | 'debunked' | 'solved_by_me';

export interface MysteryEvidence {
  id: string;
  text: string;
  createdAt: string;
}

export interface MysteryEntry {
  id: string;
  secretId?: string;
  title: string;
  status: MysteryStatus;
  theoryNotes: string;
  evidence: MysteryEvidence[];
  photoIds: string[];
  updatedAt: string;
}

export interface MysteryPhotoRecord {
  id: string;
  mysteryId: string;
  blob: Blob;
  mimeType: string;
  caption: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  prompt: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  explanation: LocalizedText;
  spoilerLevel: 0 | 1 | 2;
  sourceRef: SourceRef;
}

export interface SecretStateRecord {
  secretId: string;
  found: boolean;
  favorite: boolean;
  personalNote: string;
  updatedAt: string;
}

export interface CounterStateRecord {
  counterId: string;
  current: number;
  updatedAt: string;
}

export interface TrophyStateRecord {
  trophyId: string;
  unlocked: boolean;
  updatedAt: string;
}

export interface QuizProgressRecord {
  questionId: string;
  answeredCorrectly: boolean;
  lastAnsweredAt: string;
}

export interface PreferenceRecord {
  key: string;
  value: string | boolean;
}

export interface SerializedMysteryPhoto {
  id: string;
  mysteryId: string;
  dataUrl: string;
  mimeType: string;
  caption: string;
  createdAt: string;
}

export interface CustomPin {
  id: string;
  title: string;
  note: string;
  color: string;
  x: number;
  y: number;
  createdAt: string;
}

export interface BackupEnvelope {
  schemaVersion: 1;
  exportedAt: string;
  app: 'gta-vi-codex';
  data: {
    secretStates: SecretStateRecord[];
    counterStates: CounterStateRecord[];
    mysteryEntries: MysteryEntry[];
    mysteryPhotos: SerializedMysteryPhoto[];
    trophyStates: TrophyStateRecord[];
    quizProgress: QuizProgressRecord[];
    preferences: PreferenceRecord[];
    customPins?: CustomPin[];
  };
}
