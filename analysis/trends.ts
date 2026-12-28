/**
 * Meta trends: how each comp does in the newest third of games compared with the rest.
 * Placements are smoothed towards the comp's overall average, and a change only counts
 * when it is big and unlikely to be chance (|z| >= 2).
 */
import type { Board, Mode } from './boards.ts';
import { round } from './stats.ts';

/** Share of games (newest first) that counts as "recent". */
const RECENT_SHARE = 1 / 3;
/** Pseudo-games pulling each side towards the comp's overall average. */
const PRIOR_GAMES = 10;
/** Games needed on each side before showing a trend. */
const MIN_SIDE_GAMES = 15;
/** Placement change (solo scale) that counts as a real move. Double Up uses half. */
const PLACE_DELTA = 0.2;
/** How many standard errors a placement change needs (|z|), so noise doesn't make arrows. */
const MIN_Z = 2;
/** Popularity ratio that counts as rising (and its inverse as falling). */
const POPULARITY_RATIO = 1.5;
/** A comp is "new" when its popularity grew this much and it was rare before. */
const NEW_RATIO = 2.5;

export type TrendDirection = 'new' | 'up' | 'down' | null;

export interface CompTrend {
  direction: TrendDirection;
  popularity: 'up' | 'down' | null;
  before: { games: number; avgPlace: number; playRate: number };
  recent: { games: number; avgPlace: number; playRate: number };
}

/** Time from which a game counts as recent: the start of the newest third. */
export function recentCut(boards: Board[]): number {
  if (!boards.length) return 0;
  const times = boards.map((b) => b.time).sort((a, b) => a - b);
  return times[Math.floor(times.length * (1 - RECENT_SHARE))];
}

/** Trend of one comp. `compBoards` are its boards, `totals` how many boards each side has in the mode. */
export function compTrend(
  compBoards: Board[],
  cut: number,
  totals: { before: number; recent: number },
  mode: Mode,
): CompTrend {
  const overall = compBoards.reduce((s, b) => s + b.place, 0) / Math.max(1, compBoards.length);
  const variance = compBoards.reduce((s, b) => s + (b.place - overall) ** 2, 0) / Math.max(1, compBoards.length - 1);
  const side = (boards: Board[], total: number) => ({
    games: boards.length,
    avgPlace: round((boards.reduce((s, b) => s + b.place, 0) + PRIOR_GAMES * overall) / (boards.length + PRIOR_GAMES), 2),
    playRate: round(boards.length / Math.max(1, total), 4),
  });
  const beforeBoards = compBoards.filter((b) => b.time < cut);
  const recentBoards = compBoards.filter((b) => b.time >= cut);
  const before = side(beforeBoards, totals.before);
  const recent = side(recentBoards, totals.recent);

  const ratio = recent.playRate / Math.max(before.playRate, 1e-6);
  const popularity = recent.games >= MIN_SIDE_GAMES && ratio >= POPULARITY_RATIO ? 'up'
    : before.games >= MIN_SIDE_GAMES && ratio <= 1 / POPULARITY_RATIO ? 'down'
    : null;

  let direction: TrendDirection = null;
  if (recent.games >= MIN_SIDE_GAMES && before.games < MIN_SIDE_GAMES && ratio >= NEW_RATIO) direction = 'new';
  else if (recent.games >= MIN_SIDE_GAMES && before.games >= MIN_SIDE_GAMES) {
    const delta = recent.avgPlace - before.avgPlace;
    const threshold = PLACE_DELTA * (mode === 'solo' ? 1 : 0.5);
    const mean = (boards: Board[]) => boards.reduce((s, b) => s + b.place, 0) / boards.length;
    const z = (mean(recentBoards) - mean(beforeBoards)) / Math.sqrt(variance / recentBoards.length + variance / beforeBoards.length || 1);
    if (delta <= -threshold && z <= -MIN_Z) direction = 'up';
    else if (delta >= threshold && z >= MIN_Z) direction = 'down';
  }
  return { direction, popularity, before, recent };
}
