import type { StaticData } from '../collector/static.ts';
import type { Board, Mode } from './boards.ts';
import { AggMap, round, type Stats } from './stats.ts';

/** Emblems the opener gives to every player. */
const OPENER_EMBLEMS = 3;
/** Players that must show them to detect the opener (someone may lose before equipping them all). */
const OPENER_PLAYERS = 7;

export interface EmblemUse {
  id: string;
  games: number;
  avgPlace: number;
  /** Champions that usually hold it, most common first. Units over cost 5 only appear in games already won. */
  holders: string[];
}

/** Different emblems equipped on a board, with the champions holding each one. */
function emblemsOf(board: Board, data: StaticData): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  for (const u of board.units) {
    for (const it of u.items) {
      if (data.items[it]?.kind !== 'emblem') continue;
      found.set(it, (found.get(it) ?? new Set<string>()).add(u.id));
    }
  }
  return found;
}

/** How each emblem does inside one comp. */
export function emblemUse(boards: Board[], mode: Mode, data: StaticData, minGames = 3): EmblemUse[] {
  const places = new AggMap<string>(mode);
  const holders = new Map<string, Map<string, number>>();
  for (const b of boards) {
    for (const [emblem, units] of emblemsOf(b, data)) {
      places.add(emblem, b.place);
      const counts = holders.get(emblem) ?? new Map<string, number>();
      holders.set(emblem, counts);
      for (const u of units) counts.set(u, (counts.get(u) ?? 0) + 1);
    }
  }
  return places.top(minGames).map(([id, a]) => ({
    id,
    games: a.games,
    avgPlace: round(a.avgPlace),
    holders: [...holders.get(id)!].filter(([u]) => (data.champions[u]?.cost ?? 0) <= 5).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([u]) => u),
  }));
}

/**
 * Boards of the games that started with three emblems per player. Riot doesn't say which opener
 * a game had, but normal games never end with almost everyone holding three or more.
 */
export function emblemOpenerBoards(boards: Board[], data: StaticData): Board[] {
  const games = new Map<string, Board[]>();
  for (const b of boards) {
    const list = games.get(b.matchId);
    if (list) list.push(b);
    else games.set(b.matchId, [b]);
  }
  const count = (b: Board) => b.units.flatMap((u) => u.items).filter((it) => data.items[it]?.kind === 'emblem').length;
  return [...games.values()]
    .filter((list) => list.filter((b) => count(b) >= OPENER_EMBLEMS).length >= OPENER_PLAYERS)
    .flat();
}

export interface EmblemOpener {
  games: number;
  emblems: ({ id: string } & Stats)[];
}

/** Which emblems win the most when everyone starts with three. Best first. */
export function emblemOpener(boards: Board[], mode: Mode, data: StaticData, minGames = 20): EmblemOpener {
  const opener = emblemOpenerBoards(boards, data);
  const places = new AggMap<string>(mode);
  for (const b of opener) for (const id of emblemsOf(b, data).keys()) places.add(id, b.place);
  return {
    games: new Set(opener.map((b) => b.matchId)).size,
    emblems: places
      .top(minGames)
      .map(([id, a]) => ({ id, ...a.toStats() }))
      .sort((a, b) => a.avgPlace - b.avgPlace),
  };
}
