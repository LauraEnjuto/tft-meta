import type { DatabaseSync } from 'node:sqlite';

export type Mode = 'solo' | 'double_up';

export interface BoardUnit {
  id: string;
  star: number;
  items: string[];
}

export interface BoardTrait {
  id: string;
  units: number;
  style: number; // 0 inactive, 1 bronze, 2 silver, 3 gold, 4 prismatic
  tier: number;
}

/** One player's final board in one match. */
export interface Board {
  mode: Mode;
  matchId: string;
  /** Game start, ms epoch */
  time: number;
  puuid: string;
  partnerGroup: number | null;
  /** Solo: 1..8. Double Up: team placement 1..4. */
  place: number;
  level: number;
  units: BoardUnit[];
  traits: BoardTrait[];
}

export interface BoardFilter {
  setNumber: number;
  since: number; // ms epoch, 0 = no limit
}

/** Loads every final board of the given set (both modes) from the database. */
export function loadBoards(db: DatabaseSync, filter: BoardFilter): Board[] {
  const boards = new Map<string, Board>();
  const key = (matchId: string, puuid: string) => `${matchId}|${puuid}`;
  const params = [filter.setNumber, filter.since];

  const participants = db.prepare(`
    SELECT p.match_id, p.puuid, p.placement, p.team_placement, p.partner_group, p.level, m.mode, m.game_datetime
    FROM participants p JOIN matches m ON m.match_id = p.match_id
    WHERE m.set_number = ? AND m.game_datetime >= ?`).all(...params) as Record<string, any>[];
  for (const p of participants) {
    boards.set(key(p.match_id, p.puuid), {
      mode: p.mode,
      matchId: p.match_id,
      time: p.game_datetime,
      puuid: p.puuid,
      partnerGroup: p.partner_group,
      place: p.mode === 'double_up' ? p.team_placement : p.placement,
      level: p.level ?? 0,
      units: [],
      traits: [],
    });
  }

  const units = db.prepare(`
    SELECT u.match_id, u.puuid, u.character_id, u.star, u.item1, u.item2, u.item3
    FROM units u JOIN matches m ON m.match_id = u.match_id
    WHERE m.set_number = ? AND m.game_datetime >= ?
    ORDER BY u.match_id, u.puuid, u.slot`).all(...params) as Record<string, any>[];
  for (const u of units) {
    const board = boards.get(key(u.match_id, u.puuid));
    if (!board) continue;
    const items = [u.item1, u.item2, u.item3].filter(Boolean) as string[];
    board.units.push({ id: u.character_id, star: u.star ?? 1, items });
  }

  const traits = db.prepare(`
    SELECT t.match_id, t.puuid, t.name, t.num_units, t.style, t.tier_current
    FROM traits t JOIN matches m ON m.match_id = t.match_id
    WHERE m.set_number = ? AND m.game_datetime >= ?`).all(...params) as Record<string, any>[];
  for (const t of traits) {
    const board = boards.get(key(t.match_id, t.puuid));
    if (!board) continue;
    board.traits.push({ id: t.name, units: t.num_units, style: t.style, tier: t.tier_current });
  }

  return [...boards.values()].filter((b) => b.units.length > 0);
}
