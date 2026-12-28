import type { Mode } from './boards.ts';

/** Placement scale per mode: solo is 1..8, Double Up teams are 1..4. */
export const MODE_SCALE: Record<Mode, { mean: number; topCut: number }> = {
  solo: { mean: 4.5, topCut: 4 },
  double_up: { mean: 2.5, topCut: 2 },
};

export interface Stats {
  games: number;
  avgPlace: number;
  /** Solo: top 4 rate. Double Up: top 2 team rate. */
  topRate: number;
  winRate: number;
}

/** Running placement aggregate. */
export class Agg {
  games = 0;
  private sum = 0;
  private tops = 0;
  private wins = 0;
  private readonly topCut: number;

  constructor(mode: Mode) {
    this.topCut = MODE_SCALE[mode].topCut;
  }

  add(place: number): void {
    this.games++;
    this.sum += place;
    if (place <= this.topCut) this.tops++;
    if (place === 1) this.wins++;
  }

  get avgPlace(): number {
    return this.games ? this.sum / this.games : 0;
  }

  /** Average placement pulled towards the mode mean, so tiny samples can't top the list. */
  smoothedAvg(mean: number, priorGames: number): number {
    return (this.sum + mean * priorGames) / (this.games + priorGames);
  }

  toStats(): Stats {
    const n = this.games || 1;
    return {
      games: this.games,
      avgPlace: round(this.avgPlace),
      topRate: round(this.tops / n, 3),
      winRate: round(this.wins / n, 3),
    };
  }
}

/** Map of key -> Agg that creates aggregates on demand. */
export class AggMap<K> {
  readonly map = new Map<K, Agg>();
  private readonly mode: Mode;

  constructor(mode: Mode) {
    this.mode = mode;
  }

  add(key: K, place: number): void {
    let agg = this.map.get(key);
    if (!agg) this.map.set(key, (agg = new Agg(this.mode)));
    agg.add(place);
  }

  /** Entries with at least minGames, most played first. */
  top(minGames: number, limit = Infinity): [K, Agg][] {
    return [...this.map.entries()]
      .filter(([, a]) => a.games >= minGames)
      .sort((a, b) => b[1].games - a[1].games)
      .slice(0, limit);
  }
}

export function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

/**
 * Tier from how much better than average a smoothed placement is.
 * Cutoffs are in solo placements and halved for Double Up's 1..4 scale.
 */
export function tierFor(smoothedAvg: number, mode: Mode): Tier {
  const scale = mode === 'solo' ? 1 : 0.5;
  const delta = smoothedAvg - MODE_SCALE[mode].mean;
  if (delta <= -0.5 * scale) return 'S';
  if (delta <= -0.25 * scale) return 'A';
  if (delta <= 0.05 * scale) return 'B';
  if (delta <= 0.3 * scale) return 'C';
  return 'D';
}
