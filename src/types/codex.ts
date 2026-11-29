import type {LeonidaRegion, LocalizedText, SourceRef} from './secret';

export interface CounterItem {
  id: string;
  name: LocalizedText;
  category: 'collectibles' | 'challenges' | 'activities' | 'world';
  target: number;
  linkedCheatIds: string[];
  region?: LeonidaRegion;
  secretIds?: string[];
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
  region?: LeonidaRegion;
  status: MysteryStatus;
  theoryNotes: string;
  evidence: MysteryEvidence[];
  photoIds: string[];
  updatedAt: string;
}

export interface MysteryPhoto {
  id: string;
  mysteryId: string;
  blob: Blob;
  mimeType: string;
  caption: string;
  createdAt: string;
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
}

export interface QuizQuestion {
  id: string;
  prompt: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  explanation: LocalizedText;
  spoilerLevel: 0 | 1 | 2;
  source: SourceRef;
}

export type AppLanguage = 'hr' | 'en';
export type MainTab = 'atlas' | 'cheats' | 'mysteries' | 'more';
export type MoreSubTab = 'planner' | 'trophies' | 'daily' | 'backup';

export interface SerializedMysteryPhoto {
  id: string;
  mysteryId: string;
  dataUrl: string;
  mimeType: string;
  caption: string;
  createdAt: string;
}

export interface CodexBackupPayload {
  secretStates: Array<{
    secretId: string;
    found: boolean;
    favorite: boolean;
    personalNote: string;
    updatedAt: string;
  }>;
  counterStates: Array<{
    counterId: string;
    current: number;
    updatedAt: string;
  }>;
  mysteryEntries: MysteryEntry[];
  mysteryPhotos: SerializedMysteryPhoto[];
  trophyStates: Array<{
    trophyId: string;
    unlocked: boolean;
    updatedAt: string;
  }>;
  quizProgress: Array<{
    questionId: string;
    answeredCorrectly: boolean;
    lastAnsweredAt: string;
  }>;
  preferences: Array<{
    key: string;
    value: string | boolean | number;
  }>;
}

export interface CodexBackupEnvelope {
  schemaVersion: 1;
  app: 'gta-vi-codex';
  exportedAt: string;
  data: CodexBackupPayload;
}
