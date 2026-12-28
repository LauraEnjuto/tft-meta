import type { StaticData } from '../collector/static.ts';
import type { Board, Mode } from './boards.ts';
import { AggMap, round, type Stats } from './stats.ts';

type Ranked = { id: string; games: number; avgPlace: number };

function ranked<K extends string>(map: AggMap<K>, minGames: number, limit: number): Ranked[] {
  return map.top(minGames, limit).map(([id, a]) => ({ id, games: a.games, avgPlace: round(a.avgPlace) }));
}

export interface ChampionStats extends Stats {
  id: string;
  playRate: number;
  avgStar: number;
  items: Ranked[];
  builds: { items: string[]; games: number; avgPlace: number }[];
  comps: Ranked[];
}

/** Per champion: results, best items, full builds and the comps it shows up in. */
export function championStats(boards: Board[], mode: Mode, compOf: Map<Board, string>, minGames: number): ChampionStats[] {
  const overall = new AggMap<string>(mode);
  const stars = new Map<string, number>();
  const items = new Map<string, AggMap<string>>();
  const builds = new Map<string, AggMap<string>>();
  const comps = new Map<string, AggMap<string>>();
  const of = <T>(m: Map<string, AggMap<T>>, k: string) => {
    let v = m.get(k);
    if (!v) m.set(k, (v = new AggMap<T>(mode)));
    return v;
  };

  for (const b of boards) {
    const compId = compOf.get(b);
    for (const u of new Map(b.units.map((x) => [x.id, x])).values()) {
      overall.add(u.id, b.place);
      stars.set(u.id, (stars.get(u.id) ?? 0) + u.star);
      for (const it of new Set(u.items)) of(items, u.id).add(it, b.place);
      if (u.items.length === 3) of(builds, u.id).add([...u.items].sort().join(','), b.place);
      if (compId) of(comps, u.id).add(compId, b.place);
    }
  }

  const itemMin = Math.max(3, Math.round(minGames / 2));
  return overall.top(minGames).map(([id, a]) => ({
    id,
    ...a.toStats(),
    playRate: round(a.games / boards.length, 4),
    avgStar: round((stars.get(id) ?? 0) / a.games, 1),
    items: items.has(id) ? ranked(items.get(id)!, itemMin, 8) : [],
    builds: builds.has(id)
      ? builds.get(id)!.top(itemMin, 3).map(([k, x]) => ({ items: k.split(','), games: x.games, avgPlace: round(x.avgPlace) }))
      : [],
    comps: comps.has(id) ? ranked(comps.get(id)!, itemMin, 3) : [],
  }));
}

export interface ItemStats extends Stats {
  id: string;
  kind: string;
  holders: Ranked[];
}

/** Per item (emblems included): results when equipped and who uses it best. */
export function itemStats(boards: Board[], mode: Mode, data: StaticData, minGames: number): ItemStats[] {
  const overall = new AggMap<string>(mode);
  const holders = new Map<string, AggMap<string>>();
  for (const b of boards) {
    for (const u of b.units) {
      for (const it of new Set(u.items)) {
        if (data.items[it]?.kind === 'consumable') continue;
        overall.add(it, b.place);
        let h = holders.get(it);
        if (!h) holders.set(it, (h = new AggMap<string>(mode)));
        h.add(u.id, b.place);
      }
    }
  }
  const holderMin = Math.max(3, Math.round(minGames / 2));
  return overall.top(minGames).map(([id, a]) => ({
    id,
    kind: data.items[id]?.kind ?? 'other',
    ...a.toStats(),
    holders: ranked(holders.get(id)!, holderMin, 5),
  }));
}

export interface TraitStats {
  id: string;
  levels: ({ tier: number; style: number; units: number; playRate: number } & Stats)[];
}

/** Per trait and active tier: how often it's played and how it places. */
export function traitStats(boards: Board[], mode: Mode, minGames: number): TraitStats[] {
  const byTier = new Map<string, AggMap<number>>();
  const meta = new Map<string, { style: number; units: number }>();
  for (const b of boards) {
    for (const t of b.traits) {
      if (t.tier < 1) continue;
      let m = byTier.get(t.id);
      if (!m) byTier.set(t.id, (m = new AggMap<number>(mode)));
      m.add(t.tier, b.place);
      const k = `${t.id}|${t.tier}`;
      const prev = meta.get(k);
      if (!prev || t.units < prev.units) meta.set(k, { style: t.style, units: t.units });
    }
  }
  return [...byTier.entries()]
    .map(([id, m]) => ({
      id,
      levels: m
        .top(minGames)
        .sort((a, b) => a[0] - b[0])
        .map(([tier, a]) => ({
          tier,
          ...meta.get(`${id}|${tier}`)!,
          ...a.toStats(),
          playRate: round(a.games / boards.length, 4),
        })),
    }))
    .filter((t) => t.levels.length);
}

export interface PairStats extends Stats {
  comps: [string, string];
}

/** Double Up: how each pair of comps does when played by the same team. */
export function pairStats(boards: Board[], compOf: Map<Board, string>, minGames: number): PairStats[] {
  const teams = new Map<string, Board[]>();
  for (const b of boards) {
    if (b.partnerGroup === null) continue;
    const k = `${b.matchId}|${b.partnerGroup}`;
    let t = teams.get(k);
    if (!t) teams.set(k, (t = []));
    t.push(b);
  }
  const pairs = new AggMap<string>('double_up');
  for (const team of teams.values()) {
    if (team.length !== 2) continue;
    const ids = team.map((b) => compOf.get(b));
    if (!ids[0] || !ids[1]) continue;
    pairs.add([ids[0], ids[1]].sort().join('&'), team[0].place);
  }
  return pairs
    .top(minGames)
    .map(([k, a]) => ({ comps: k.split('&') as [string, string], ...a.toStats() }))
    .sort((a, b) => a.avgPlace - b.avgPlace);
}
