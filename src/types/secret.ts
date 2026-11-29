export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unverified';

export interface SourceRef {
  name: string;
  url: string;
  retrievedAt: string;
}

export interface ConflictNote {
  field: string;
  claimA: string;
  sourceA: string;
  claimB: string;
  sourceB: string;
}

export type SecretCategory =
  | 'easter_egg'
  | 'ufo_supernatural'
  | 'unsolved_mystery'
  | 'collectible'
  | 'quest_stranger'
  | 'landmark_poi'
  | 'pawn_smash_grab'
  | 'safehouse'
  | 'stunt_jump'
  | 'shop_service'
  | 'vehicle_spawn';

export type LeonidaRegion =
  | 'vice_city'
  | 'vice_dale_county'
  | 'leonida_keys'
  | 'grassrivers'
  | 'port_gellhorn'
  | 'ambrosia'
  | 'mount_kalaga'
  | 'leonard_county'
  | 'kelly_county'
  | 'mariana_county'
  | 'offshore';

export type SecretStatus = 'confirmed' | 'reported' | 'unsolved';

export interface MapCoords {
  x: number;
  y: number;
  approximate: boolean;
}

export interface LocalizedText {
  hr: string;
  en: string;
}

export interface SecretTimeWindow {
  hr: string;
  en: string;
  nightOnly: boolean;
  startHour?: number;
  endHour?: number;
}

export interface Secret {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  region: LeonidaRegion;
  category: SecretCategory;
  status: SecretStatus;
  timeWindow: SecretTimeWindow | null;
  reward: LocalizedText | null;
  estimatedMinutes?: number;
  spoilerLevel: 0 | 1 | 2;
  coords: MapCoords | null;
  sources: SourceRef[];
  confidence: ConfidenceLevel;
  conflicts?: ConflictNote[];
  lastVerified: string;
}

export interface RegionLabel {
  key: string;
  title: string;
  x: number;
  y: number;
  minZoom: number;
  maxZoom: number;
  importance: 'major' | 'regional' | 'local';
}
