import type {LeonidaRegion, Secret} from '../types/secret';

export interface PlannerOptions {
  budgetMinutes: number;
  prioritizeNight: boolean;
  regionFilter: LeonidaRegion | 'all';
  foundIds: Set<string>;
}

export interface PlannerResult {
  items: Secret[];
  totalMinutes: number;
}

export function buildTonightPlan(secrets: Secret[], options: PlannerOptions): PlannerResult {
  const {budgetMinutes, prioritizeNight, regionFilter, foundIds} = options;

  const candidates = secrets.filter((s) => {
    if (foundIds.has(s.id)) return false;
    if (regionFilter !== 'all' && s.region !== regionFilter) return false;
    return true;
  });

  // Rank high-value unique/narrative secrets first, then stunt jumps/collectibles
  const categoryWeight: Record<string, number> = {
    ufo_supernatural: 100,
    unsolved_mystery: 95,
    easter_egg: 85,
    quest_stranger: 70,
    landmark_poi: 60,
    pawn_smash_grab: 40,
    collectible: 30,
    stunt_jump: 25,
    safehouse: 20,
  };

  const scored = [...candidates].sort((a, b) => {
    const aNight = prioritizeNight && a.timeWindow?.nightOnly ? 50 : 0;
    const bNight = prioritizeNight && b.timeWindow?.nightOnly ? 50 : 0;
    const aScore = (categoryWeight[a.category] ?? 10) + aNight;
    const bScore = (categoryWeight[b.category] ?? 10) + bNight;
    if (bScore !== aScore) return bScore - aScore;
    return (a.estimatedMinutes ?? 10) - (b.estimatedMinutes ?? 10);
  });

  const picked: Secret[] = [];
  let totalMinutes = 0;
  const maxItems = 5;

  for (const item of scored) {
    const est = item.estimatedMinutes ?? 10;
    if (picked.length > 0 && totalMinutes + est > budgetMinutes) continue;
    if (picked.length === 0 && est > budgetMinutes) {
      picked.push(item);
      totalMinutes += est;
      break;
    }
    picked.push(item);
    totalMinutes += est;
    if (picked.length >= maxItems || totalMinutes >= budgetMinutes) break;
  }

  return {items: picked, totalMinutes};
}
