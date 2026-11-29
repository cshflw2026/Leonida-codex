import type {ConfidenceLevel, ConflictNote, LocalizedText, SourceRef} from './secret';

export type Direction =
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'L1'
  | 'R1'
  | 'L2'
  | 'R2'
  | 'CROSS'
  | 'CIRCLE'
  | 'SQUARE'
  | 'TRIANGLE';

export type CheatCategory =
  | 'player'
  | 'weapons_combat'
  | 'vehicles'
  | 'world_weather'
  | 'wanted_money';

export interface CheatUnlock {
  text: LocalizedText | null;
  counterId?: string;
  threshold?: number;
}

export interface Cheat {
  id: string;
  name: LocalizedText;
  effect: LocalizedText;
  category: CheatCategory;
  input: Direction[] | null;
  unlock: CheatUnlock;
  storyLocked: boolean;
  disablesSaving: boolean;
  sources: SourceRef[];
  confidence: ConfidenceLevel;
  conflicts: ConflictNote[];
}
