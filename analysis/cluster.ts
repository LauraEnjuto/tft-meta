import type { StaticData } from '../collector/static.ts';
import type { Board } from './boards.ts';

/** Two seed clusters are the same comp when their cores overlap this much (Jaccard). */
const MERGE_SIMILARITY = 0.6;
/** A board joins a comp when it holds at least this share of the comp's core units. */
const ASSIGN_COVERAGE = 0.6;
/** A unit is "core" when it's on at least this share of the cluster's boards. */
const CORE_FREQ = 0.5;
const CORE_MAX = 9;

/** The unit the board is built around: most items, then highest cost and stars. */
export function mainCarry(board: Board, data: StaticData): string {
  let best = board.units[0];
  let bestScore = -1;
  for (const u of board.units) {
    const realItems = u.items.filter((i) => data.items[i]?.kind !== 'emblem').length;
    const score = realItems * 100 + (data.champions[u.id]?.cost ?? 0) * 10 + u.star;
    if (score > bestScore) {
      best = u;
      bestScore = score;
    }
  }
  return best.id;
}

/** Strongest active non-unique trait (highest style, then most units). */
export function primaryTrait(board: Board, data: StaticData): string | null {
  let best: string | null = null;
  let bestScore = 0;
  for (const t of board.traits) {
    if (t.style < 1 || data.traits[t.id]?.unique) continue;
    const score = t.style * 100 + t.units;
    if (score > bestScore) {
      best = t.id;
      bestScore = score;
    }
  }
  return best;
}

/** Units present on at least CORE_FREQ of the boards, most common first. */
export function coreUnits(boards: Board[]): string[] {
  const counts = new Map<string, number>();
  for (const b of boards) for (const id of new Set(b.units.map((u) => u.id))) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, n]) => n / boards.length >= CORE_FREQ)
    .sort((a, b) => b[1] - a[1])
    .slice(0, CORE_MAX)
    .map(([id]) => id);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

/**
 * Groups boards into comps:
 *  1. seed clusters by "primary trait + main carry";
 *  2. merge seeds whose core units overlap (same comp, different item holder);
 *  3. reassign every board to the comp whose core it covers best.
 * Boards that match no comp well enough are left out.
 */
export function clusterBoards(boards: Board[], data: StaticData, minGames: number): Board[][] {
  const seeds = new Map<string, Board[]>();
  for (const b of boards) {
    const key = `${primaryTrait(b, data) ?? 'flex'}+${mainCarry(b, data)}`;
    let list = seeds.get(key);
    if (!list) seeds.set(key, (list = []));
    list.push(b);
  }

  // Merge big enough seeds, largest first
  const groups: { boards: Board[]; core: Set<string> }[] = [];
  const bigSeeds = [...seeds.values()].filter((s) => s.length >= minGames).sort((a, b) => b.length - a.length);
  for (const seed of bigSeeds) {
    const core = new Set(coreUnits(seed));
    const target = groups.find((g) => jaccard(g.core, core) >= MERGE_SIMILARITY);
    if (target) {
      target.boards.push(...seed);
      target.core = new Set(coreUnits(target.boards));
    } else {
      groups.push({ boards: [...seed], core });
    }
  }

  // Reassign every board (small seeds included) to its best matching comp
  const assigned: Board[][] = groups.map(() => []);
  for (const b of boards) {
    const units = new Set(b.units.map((u) => u.id));
    let bestIndex = -1;
    let bestCoverage = 0;
    groups.forEach((g, i) => {
      let hit = 0;
      for (const id of g.core) if (units.has(id)) hit++;
      const coverage = hit / (g.core.size || 1);
      if (coverage > bestCoverage) [bestIndex, bestCoverage] = [i, coverage];
    });
    if (bestIndex >= 0 && bestCoverage >= ASSIGN_COVERAGE) assigned[bestIndex].push(b);
  }
  return assigned.filter((g) => g.length >= minGames);
}
