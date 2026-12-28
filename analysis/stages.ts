/**
 * Late game hints for each comp, from final boards only: boards of the comp that reached
 * level 9 or 10 show which units get added.
 *
 * There is no early game here (see plans.ts): Riot only gives the board a player had when the game ended
 * for them, so it is not possible to know what a player had at level 5 and how they finished.
 */
import type { Board } from './boards.ts';
import { round } from './stats.ts';

export interface LevelOption {
  level: number;
  games: number;
  avgPlace: number;
  /** Units much more common at this level than at level 8 or lower. */
  adds: { id: string; freq: number }[];
}

/** Units added when the comp reaches level 9 and 10, compared with level 8 or lower. */
export function levelOptions(boards: Board[], minGames: number): LevelOption[] {
  const freqs = (list: Board[]) => {
    const count = new Map<string, number>();
    for (const b of list) for (const id of new Set(b.units.map((u) => u.id))) count.set(id, (count.get(id) ?? 0) + 1);
    return new Map([...count].map(([id, n]) => [id, n / Math.max(1, list.length)]));
  };
  const base = freqs(boards.filter((b) => b.level <= 8));
  const options: LevelOption[] = [];
  for (const level of [9, 10]) {
    const high = boards.filter((b) => b.level >= level);
    if (high.length < minGames) continue;
    const adds = [...freqs(high).entries()]
      .filter(([id, f]) => f >= 0.25 && f - (base.get(id) ?? 0) >= 0.15)
      .sort((a, b) => b[1] - (base.get(b[0]) ?? 0) - (a[1] - (base.get(a[0]) ?? 0)))
      .slice(0, 3)
      .map(([id, f]) => ({ id, freq: round(f, 3) }));
    if (!adds.length) continue;
    const avgPlace = high.reduce((s, b) => s + b.place, 0) / high.length;
    options.push({ level, games: high.length, avgPlace: round(avgPlace), adds });
  }
  return options;
}
