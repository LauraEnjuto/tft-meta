import type { CompTrend } from './trends.ts';
import type { LevelOption } from './stages.ts';
import type { CompPlan } from './plans.ts';
import type { StaticData } from '../collector/static.ts';
import type { Board, Mode } from './boards.ts';
import type { CompAugment } from './augments.ts';
import type { EmblemUse } from './emblems.ts';
import { clusterBoards, mainCarry, primaryTrait } from './cluster.ts';
import { Agg, AggMap, MODE_SCALE, round, tierFor, type Stats, type Tier } from './stats.ts';

/** Pseudo-games of "average" results added before ranking a comp. */
/** Every comp shows at least this many champions (a level 8 board). */
export const MIN_TEAM_SIZE = 8;
export const PRIOR_GAMES = 20;

export interface CompUnit {
  id: string;
  freq: number;
  avgStar: number;
  items: string[];
}

export interface CompCarry {
  id: string;
  builds: { items: string[]; games: number; avgPlace: number }[];
  items: { id: string; games: number; avgPlace: number }[];
}

export interface Comp extends Stats {
  id: string;
  mode: Mode;
  name: string;
  tier: Tier;
  score: number;
  playRate: number;
  avgLevel: number;
  mainCarry: string;
  primaryTrait: string | null;
  units: CompUnit[];
  carries: CompCarry[];
  traits: { id: string; style: number; units: number; freq: number }[];
  emblems: { id: string; games: number; avgPlace: number }[];
  /** Related augments (by affinity, not results); filled in by analyze.ts. */
  augments?: CompAugment[];
  /** Every emblem seen in the comp; filled in by analyze.ts. */
  emblemUse?: EmblemUse[];
  trend?: CompTrend;
  /** Units added at level 9 and 10; filled in by analyze.ts. */
  levels?: LevelOption[];
  /** Early, mid and level 9 teams from data/plans.json; filled in by analyze.ts. */
  plan?: CompPlan | null;
}

function mostCommon<K>(counts: Map<K, number>): K | undefined {
  let best: K | undefined;
  let max = -1;
  for (const [k, n] of counts) if (n > max) [best, max] = [k, n];
  return best;
}

function increment<K>(map: Map<K, number>, key: K): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

/** Summarises one cluster of boards into a comp. */
function summarise(mode: Mode, boards: Board[], totalBoards: number, data: StaticData): Comp {
  // Name after the most common primary trait and the carry of the boards that did well
  const traitCounts = new Map<string, number>();
  for (const b of boards) increment(traitCounts, primaryTrait(b, data) ?? 'flex');
  const traitId = mostCommon(traitCounts) ?? 'flex';
  const goodBoards = boards.filter((b) => b.place <= MODE_SCALE[mode].topCut);
  const carryCounts = new Map<string, number>();
  for (const b of goodBoards.length ? goodBoards : boards) increment(carryCounts, mainCarry(b, data));
  const carryId = mostCommon(carryCounts)!;
  const id = `${traitId}+${carryId}`;

  const agg = new Agg(mode);
  let levelSum = 0;

  const unitSeen = new Map<string, { count: number; stars: number; items: Map<string, number>; full: number }>();
  const traitSeen = new Map<string, { count: number; styles: Map<number, number>; units: Map<number, number> }>();
  const emblems = new AggMap<string>(mode);

  for (const b of boards) {
    agg.add(b.place);
    levelSum += b.level;
    for (const u of new Map(b.units.map((x) => [x.id, x])).values()) {
      let s = unitSeen.get(u.id);
      if (!s) unitSeen.set(u.id, (s = { count: 0, stars: 0, items: new Map(), full: 0 }));
      s.count++;
      s.stars += u.star;
      if (u.items.length === 3) s.full++;
      for (const it of u.items) increment(s.items, it);
      for (const it of u.items) if (data.items[it]?.kind === 'emblem') emblems.add(it, b.place);
    }
    for (const t of b.traits) {
      if (t.style < 1) continue;
      let s = traitSeen.get(t.id);
      if (!s) traitSeen.set(t.id, (s = { count: 0, styles: new Map(), units: new Map() }));
      s.count++;
      increment(s.styles, t.style);
      increment(s.units, t.units);
    }
  }

  const n = boards.length;
  const cost = (u: string) => data.champions[u]?.cost ?? 0;
  // Units on at least 35 % of boards, topped up with the next most played ones to a full team
  const units: CompUnit[] = [...unitSeen.entries()]
    .sort((a, b) => b[1].count - a[1].count || cost(b[0]) - cost(a[0]))
    .filter(([, s], i) => s.count / n >= 0.35 || i < MIN_TEAM_SIZE)
    .slice(0, 10)
    .map(([uid, s]) => ({
      id: uid,
      freq: round(s.count / n, 3),
      avgStar: round(s.stars / s.count, 1),
      items: [...s.items.entries()]
        .filter(([, k]) => k / s.count >= 0.15)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([it]) => it),
    }));

  // Carries: the main carry plus other units that usually hold 3 items
  const carryIds = [
    carryId,
    ...[...unitSeen.entries()]
      .filter(([uid, s]) => uid !== carryId && s.count / n >= 0.35 && s.full / s.count >= 0.4)
      .sort((a, b) => b[1].full - a[1].full)
      .slice(0, 2)
      .map(([uid]) => uid),
  ];
  const carries = carryIds.map((cid) => carryDetails(cid, mode, boards));

  const traits = [...traitSeen.entries()]
    .filter(([, s]) => s.count / n >= 0.3)
    .sort((a, b) => (mostCommon(b[1].styles) ?? 0) - (mostCommon(a[1].styles) ?? 0) || b[1].count - a[1].count)
    .map(([tid, s]) => ({
      id: tid,
      style: mostCommon(s.styles) ?? 1,
      units: mostCommon(s.units) ?? 1,
      freq: round(s.count / n, 3),
    }));

  const score = agg.smoothedAvg(MODE_SCALE[mode].mean, PRIOR_GAMES);
  const traitName = traitId === 'flex' ? 'Flex' : (data.traits[traitId]?.name ?? traitId);
  return {
    id,
    mode,
    name: `${traitName} · ${data.champions[carryId]?.name ?? carryId}`,
    tier: tierFor(score, mode),
    score: round(score),
    ...agg.toStats(),
    playRate: round(n / totalBoards, 4),
    avgLevel: round(levelSum / n, 1),
    mainCarry: carryId,
    primaryTrait: traitId === 'flex' ? null : traitId,
    units,
    carries,
    traits,
    emblems: emblems.top(3, 5).map(([eid, a]) => ({ id: eid, games: a.games, avgPlace: round(a.avgPlace) })),
  };
}

/** Most played item sets and single items for one carry inside a comp. */
function carryDetails(carryId: string, mode: Mode, boards: Board[]): CompCarry {
  const builds = new AggMap<string>(mode);
  const items = new AggMap<string>(mode);
  for (const b of boards) {
    const unit = b.units.find((u) => u.id === carryId && u.items.length);
    if (!unit) continue;
    if (unit.items.length === 3) builds.add([...unit.items].sort().join(','), b.place);
    for (const it of new Set(unit.items)) items.add(it, b.place);
  }
  return {
    id: carryId,
    builds: builds.top(3, 3).map(([k, a]) => ({ items: k.split(','), games: a.games, avgPlace: round(a.avgPlace) })),
    items: items.top(3, 6).map(([k, a]) => ({ id: k, games: a.games, avgPlace: round(a.avgPlace) })),
  };
}

export interface CompResult {
  comps: Comp[];
  /** Comp id of every board that belongs to a listed comp. */
  compOf: Map<Board, string>;
}

/** Groups boards of one mode into comps and ranks them. */
export function buildComps(boards: Board[], mode: Mode, data: StaticData, minGames: number): CompResult {
  const compOf = new Map<Board, string>();
  const comps: Comp[] = [];
  const usedIds = new Set<string>();
  for (const group of clusterBoards(boards, data, minGames)) {
    const comp = summarise(mode, group, boards.length, data);
    // Two comps can share trait + carry; keep ids unique
    let id = comp.id;
    for (let i = 2; usedIds.has(id); i++) id = `${comp.id}#${i}`;
    comp.id = id;
    usedIds.add(id);
    comps.push(comp);
    for (const b of group) compOf.set(b, id);
  }
  comps.sort((a, b) => a.score - b.score);
  return { comps, compOf };
}
