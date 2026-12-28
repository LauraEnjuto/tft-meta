import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { QUEUES } from './config.ts';
import type { MatchDto } from './riot.ts';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS players (
  puuid            TEXT PRIMARY KEY,
  platform         TEXT NOT NULL,
  tier             TEXT,
  ladder_queue     TEXT,
  league_points    INTEGER,
  updated_at       INTEGER NOT NULL,
  last_checked_at  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS matches (
  match_id       TEXT PRIMARY KEY,
  platform       TEXT NOT NULL,
  queue_id       INTEGER NOT NULL,
  mode           TEXT NOT NULL,          -- 'solo' | 'double_up'
  set_number     INTEGER NOT NULL,
  set_core_name  TEXT,
  patch          TEXT NOT NULL,          -- e.g. '16.24'
  game_version   TEXT NOT NULL,
  game_datetime  INTEGER NOT NULL,       -- ms epoch
  game_length    REAL,
  inserted_at    INTEGER NOT NULL,
  raw_gz         BLOB                    -- full gzipped JSON, for re-analysis
);
CREATE INDEX IF NOT EXISTS idx_matches_patch ON matches(patch, mode);

-- Already seen matches we don't want (normals, hyper roll…), so we never fetch them again
CREATE TABLE IF NOT EXISTS skipped_matches (
  match_id  TEXT PRIMARY KEY,
  reason    TEXT
);

CREATE TABLE IF NOT EXISTS participants (
  match_id        TEXT NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  puuid           TEXT NOT NULL,
  placement       INTEGER NOT NULL,      -- 1..8 per player
  team_placement  INTEGER NOT NULL,      -- solo: = placement; double up: 1..4 per pair
  partner_group   INTEGER,
  level           INTEGER,
  gold_left       INTEGER,
  last_round      INTEGER,
  PRIMARY KEY (match_id, puuid)
);

CREATE TABLE IF NOT EXISTS units (
  match_id      TEXT NOT NULL,
  puuid         TEXT NOT NULL,
  slot          INTEGER NOT NULL,
  character_id  TEXT NOT NULL,
  star          INTEGER,
  rarity        INTEGER,
  item1         TEXT,
  item2         TEXT,
  item3         TEXT,
  PRIMARY KEY (match_id, puuid, slot),
  FOREIGN KEY (match_id, puuid) REFERENCES participants(match_id, puuid) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_units_char ON units(character_id);

CREATE TABLE IF NOT EXISTS traits (
  match_id      TEXT NOT NULL,
  puuid         TEXT NOT NULL,
  name          TEXT NOT NULL,
  num_units     INTEGER,
  style         INTEGER,
  tier_current  INTEGER,
  tier_total    INTEGER,
  PRIMARY KEY (match_id, puuid, name),
  FOREIGN KEY (match_id, puuid) REFERENCES participants(match_id, puuid) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS augments (
  match_id  TEXT NOT NULL,
  puuid     TEXT NOT NULL,
  slot      INTEGER NOT NULL,
  augment   TEXT NOT NULL,
  PRIMARY KEY (match_id, puuid, slot),
  FOREIGN KEY (match_id, puuid) REFERENCES participants(match_id, puuid) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_aug ON augments(augment);
`;

export function openDb(file: string): DatabaseSync {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  // Wait instead of failing when another process (e.g. a manual collect) is writing
  const db = new DatabaseSync(file, { timeout: 15_000 });
  db.exec(SCHEMA);
  return db;
}

/** "Linux Version 16.24.712.3381 (...) [PUBLIC] <Releases/16.24>" -> "16.24" */
export function parsePatch(gameVersion: string): string {
  const rel = gameVersion.match(/<Releases\/(\d+\.\d+)>/);
  if (rel) return rel[1];
  const ver = gameVersion.match(/Version (\d+)\.(\d+)/);
  return ver ? `${ver[1]}.${ver[2]}` : 'unknown';
}

/**
 * In Double Up each player has a 1..8 placement; a pair (partner_group_id)
 * takes its best member's placement. Pairs are then ranked -> 1..4.
 */
export function teamPlacements(match: MatchDto): Map<string, number> {
  const out = new Map<string, number>();
  const ps = match.info.participants;
  if (match.info.queue_id !== QUEUES.DOUBLE_UP) {
    for (const p of ps) out.set(p.puuid, p.placement);
    return out;
  }
  const best = new Map<number, number>();
  for (const p of ps) {
    const g = p.partner_group_id ?? -p.placement; // if missing, each player is their own group
    best.set(g, Math.min(best.get(g) ?? 99, p.placement));
  }
  const order = [...best.entries()].sort((a, b) => a[1] - b[1]).map(([g]) => g);
  for (const p of ps) {
    const g = p.partner_group_id ?? -p.placement;
    out.set(p.puuid, order.indexOf(g) + 1);
  }
  return out;
}

/**
 * Players found in Double Up lobbies of ladder players. They are not on the ladder,
 * so only their Double Up games are kept.
 */
export const LOBBY_TIER = 'double_up_lobby';

export interface PlayerToCheck {
  puuid: string;
  tier: string | null;
  last_checked_at: number;
}

export class Store {
  readonly db: DatabaseSync;
  private readonly stmts;

  constructor(db: DatabaseSync) {
    this.db = db;
    this.stmts = {
      upsertPlayer: db.prepare(`
        INSERT INTO players (puuid, platform, tier, ladder_queue, league_points, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(puuid) DO UPDATE SET
          tier = excluded.tier, ladder_queue = excluded.ladder_queue,
          league_points = excluded.league_points, updated_at = excluded.updated_at`),
      addLobbyPlayer: db.prepare(`
        INSERT INTO players (puuid, platform, tier, ladder_queue, league_points, updated_at)
        VALUES (?, ?, '${LOBBY_TIER}', 'RANKED_TFT_DOUBLE_UP', 0, ?)
        ON CONFLICT(puuid) DO UPDATE SET updated_at = excluded.updated_at
        WHERE players.tier = '${LOBBY_TIER}'`),
      playersToCheck: db.prepare(`
        SELECT puuid, tier, last_checked_at FROM players
        WHERE platform = ? AND updated_at >= ? AND last_checked_at < ?
        ORDER BY CASE tier WHEN '${LOBBY_TIER}' THEN 1 ELSE 0 END,
                 last_checked_at ASC,
                 CASE ladder_queue WHEN 'RANKED_TFT_DOUBLE_UP' THEN 0 ELSE 1 END,
                 CASE tier WHEN 'challenger' THEN 0 WHEN 'grandmaster' THEN 1 WHEN 'master' THEN 2 WHEN 'diamond' THEN 3 ELSE 4 END,
                 league_points DESC
        LIMIT ?`),
      markChecked: db.prepare(`UPDATE players SET last_checked_at = ? WHERE puuid = ?`),
      hasMatch: db.prepare(`
        SELECT 1 FROM matches WHERE match_id = ?
        UNION ALL SELECT 1 FROM skipped_matches WHERE match_id = ? LIMIT 1`),
      skip: db.prepare(`INSERT OR IGNORE INTO skipped_matches (match_id, reason) VALUES (?, ?)`),
      insMatch: db.prepare(`
        INSERT INTO matches (match_id, platform, queue_id, mode, set_number, set_core_name, patch,
                             game_version, game_datetime, game_length, inserted_at, raw_gz)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
      insPart: db.prepare(`
        INSERT INTO participants (match_id, puuid, placement, team_placement, partner_group,
                                  level, gold_left, last_round)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`),
      insUnit: db.prepare(`
        INSERT INTO units (match_id, puuid, slot, character_id, star, rarity, item1, item2, item3)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
      insTrait: db.prepare(`
        INSERT OR IGNORE INTO traits (match_id, puuid, name, num_units, style, tier_current, tier_total)
        VALUES (?, ?, ?, ?, ?, ?, ?)`),
      insAug: db.prepare(`INSERT INTO augments (match_id, puuid, slot, augment) VALUES (?, ?, ?, ?)`),
    };
  }

  upsertPlayers(
    platform: string,
    tier: string,
    queue: string,
    entries: { puuid: string; leaguePoints: number }[],
  ): void {
    const now = Date.now();
    this.tx(() => {
      for (const e of entries) this.stmts.upsertPlayer.run(e.puuid, platform, tier, queue, e.leaguePoints, now);
    });
  }

  playersToCheck(platform: string, seenSince: number, checkedBefore: number, limit: number): PlayerToCheck[] {
    return this.stmts.playersToCheck.all(platform, seenSince, checkedBefore, limit) as unknown as PlayerToCheck[];
  }

  /** Adds the other players of a Double Up lobby, so we find more Double Up games. */
  addLobbyPlayers(platform: string, puuids: string[]): void {
    const now = Date.now();
    this.tx(() => {
      for (const puuid of puuids) this.stmts.addLobbyPlayer.run(puuid, platform, now);
    });
  }

  markChecked(puuid: string, at = Date.now()): void {
    this.stmts.markChecked.run(at, puuid);
  }

  hasMatch(matchId: string): boolean {
    return this.stmts.hasMatch.get(matchId, matchId) !== undefined;
  }

  skipMatch(matchId: string, reason: string): void {
    this.stmts.skip.run(matchId, reason);
  }

  saveMatch(platform: string, m: MatchDto): void {
    const s = this.stmts;
    const id = m.metadata.match_id;
    const mode = m.info.queue_id === QUEUES.DOUBLE_UP ? 'double_up' : 'solo';
    const teams = teamPlacements(m);
    const raw = gzipSync(JSON.stringify(m));

    this.tx(() => {
      s.insMatch.run(
        id, platform, m.info.queue_id, mode, m.info.tft_set_number, m.info.tft_set_core_name ?? null,
        parsePatch(m.info.game_version), m.info.game_version, m.info.game_datetime,
        m.info.game_length ?? null, Date.now(), raw,
      );
      for (const p of m.info.participants) {
        s.insPart.run(
          id, p.puuid, p.placement, teams.get(p.puuid) ?? p.placement, p.partner_group_id ?? null,
          p.level ?? null, p.gold_left ?? null, p.last_round ?? null,
        );
        p.units.forEach((u, i) => {
          const it = u.itemNames ?? [];
          s.insUnit.run(id, p.puuid, i, u.character_id, u.tier ?? null, u.rarity ?? null,
            it[0] ?? null, it[1] ?? null, it[2] ?? null);
        });
        for (const t of p.traits) {
          s.insTrait.run(id, p.puuid, t.name, t.num_units, t.style, t.tier_current, t.tier_total);
        }
        (p.augments ?? []).forEach((a, i) => s.insAug.run(id, p.puuid, i, a));
      }
    });
  }

  /** Latest set seen in the DB (used to ignore matches from older sets). */
  latestSet(): number | null {
    const r = this.db.prepare(`SELECT MAX(set_number) AS s FROM matches`).get() as { s: number | null };
    return r.s;
  }

  private tx(fn: () => void): void {
    this.db.exec('BEGIN');
    try {
      fn();
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
}
