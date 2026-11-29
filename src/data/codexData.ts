import rawSecrets from '../../data/secrets.json';
import rawExtraPois from '../../data/extra_pois.json';
import rawRegions from '../../data/regions.json';
import rawCheats from '../../data/cheats.json';
import rawCounters from '../../data/counters.json';
import rawTrophies from '../../data/trophies.json';
import rawQuiz from '../../data/quiz.json';
import type {RegionLabel, Secret, SecretCategory} from '../types/secret';
import type {Cheat} from '../types/cheat';
import type {CounterItem, QuizQuestion, TrophyItem} from '../types/codex';

export const SECRETS: Secret[] = [
  ...(rawSecrets as Secret[]),
  ...(rawExtraPois as Secret[]),
];
export const REGIONS: RegionLabel[] = rawRegions as RegionLabel[];
export const CHEATS: Cheat[] = rawCheats as Cheat[];
export const COUNTERS: CounterItem[] = rawCounters as CounterItem[];
export const TROPHIES: TrophyItem[] = rawTrophies as TrophyItem[];
export const QUIZ_QUESTIONS: QuizQuestion[] = rawQuiz as QuizQuestion[];

export const CATEGORY_META: Record<
  SecretCategory,
  {color: string; glyph: string}
> = {
  easter_egg: {color: '#FF2E88', glyph: '★'},
  ufo_supernatural: {color: '#7B2FF7', glyph: '✦'},
  unsolved_mystery: {color: '#FFD166', glyph: '?'},
  collectible: {color: '#19D3C5', glyph: '◆'},
  quest_stranger: {color: '#FF8A3D', glyph: '!'},
  landmark_poi: {color: '#60A5FA', glyph: '◈'},
  pawn_smash_grab: {color: '#F43F5E', glyph: '$'},
  safehouse: {color: '#34D399', glyph: '⌂'},
  stunt_jump: {color: '#FB923C', glyph: '▲'},
  shop_service: {color: '#38BDF8', glyph: '⚒'},
  vehicle_spawn: {color: '#A855F7', glyph: '✈'},
};

export type CollectibleSubtype =
  | 'all'
  | 'flamingo'
  | 'doubloon'
  | 'card'
  | 'watch'
  | 'other';

export function getCollectibleSubtype(
  secret: Secret,
): Exclude<CollectibleSubtype, 'all'> | null {
  if (secret.category !== 'collectible') return null;
  const title = secret.title.en.toLowerCase();
  if (title.includes('flamingo')) return 'flamingo';
  if (title.includes('doubloon')) return 'doubloon';
  if (title.startsWith('card:')) return 'card';
  if (title.includes('luxury watch')) return 'watch';
  return 'other';
}
