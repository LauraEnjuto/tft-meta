/**
 * Player lookup by Riot ID for the web's player page.
 * Runs inside the Vite server (see web/vite.config.js) so the API key never reaches the browser.
 *
 *   GET /api/player?id=Name%23TAG   -> PlayerResult as JSON
 */
import { loadConfig, QUEUES } from './config.ts';
import { RiotClient, RiotHttpError, type MatchDto, type RankEntry } from './riot.ts';

/** Games shown per player. Each one is a request the first time, so keep it small. */
export const MATCH_COUNT = 10;
const RESULT_TTL_MS = 2 * 60_000;
const MATCH_CACHE_SIZE = 500;

export interface PlayerGame {
  matchId: string;
  date: number;
  mode: 'solo' | 'double_up' | 'other';
  /** Solo: 1..8, Double Up: team placement 1..4 */
  place: number;
  level: number;
  units: { id: string; star: number; items: string[] }[];
  traits: { id: string; units: number; style: number }[];
  augments: string[];
}

export interface PlayerResult {
  gameName: string;
  tagLine: string;
  ranks: { mode: 'solo' | 'double_up'; tier: string | null; division: string | null; lp: number; wins: number; losses: number }[];
  games: PlayerGame[];
}

/** "Name#TAG" -> parts, or null when it isn't a Riot ID. */
export function parseRiotId(text: string): { gameName: string; tagLine: string } | null {
  const match = /^\s*([^#]{3,16})#([^#\s]{2,5})\s*$/u.exec(text);
  return match ? { gameName: match[1].trim(), tagLine: match[2] } : null;
}

/** Riot's match DTO -> the compact game the page shows, from one player's point of view. */
export function toGame(match: MatchDto, puuid: string): PlayerGame | null {
  const p = match.info.participants.find((x) => x.puuid === puuid);
  if (!p) return null;
  const queue = match.info.queue_id;
  const mode = queue === QUEUES.RANKED ? 'solo' : queue === QUEUES.DOUBLE_UP ? 'double_up' : 'other';
  return {
    matchId: match.metadata.match_id,
    date: match.info.game_datetime,
    mode,
    place: mode === 'double_up' ? Math.ceil(p.placement / 2) : p.placement,
    level: p.level,
    units: p.units.map((u) => ({ id: u.character_id, star: u.tier, items: u.itemNames ?? [] })),
    traits: p.traits
      .filter((t) => t.style > 0)
      .sort((a, b) => b.style - a.style || b.num_units - a.num_units)
      .map((t) => ({ id: t.name, units: t.num_units, style: t.style })),
    augments: p.augments ?? [],
  };
}

const RANK_MODES: Record<string, 'solo' | 'double_up'> = { RANKED_TFT: 'solo', RANKED_TFT_DOUBLE_UP: 'double_up' };

function toRanks(entries: RankEntry[]): PlayerResult['ranks'] {
  return entries
    .filter((e) => RANK_MODES[e.queueType])
    .map((e) => ({
      mode: RANK_MODES[e.queueType],
      tier: e.tier ?? null,
      division: e.rank ?? null,
      lp: e.leaguePoints ?? 0,
      wins: e.wins,
      losses: e.losses,
    }));
}

let client: RiotClient | null = null;
const results = new Map<string, { at: number; result: PlayerResult }>();
const matches = new Map<string, MatchDto>();

async function getMatchCached(riot: RiotClient, matchId: string): Promise<MatchDto> {
  let match = matches.get(matchId);
  if (!match) {
    match = await riot.getMatch(matchId);
    matches.set(matchId, match);
    if (matches.size > MATCH_CACHE_SIZE) matches.delete(matches.keys().next().value!);
  }
  return match;
}

export async function lookupPlayer(riotId: string): Promise<PlayerResult> {
  const parsed = parseRiotId(riotId);
  if (!parsed) throw new PlayerError(400, 'bad_id');
  const cacheKey = `${parsed.gameName}#${parsed.tagLine}`.toLowerCase();
  const cached = results.get(cacheKey);
  if (cached && Date.now() - cached.at < RESULT_TTL_MS) return cached.result;

  // Long rate-limit waits mean the collector is using the key: fail fast and let the page say so
  client ??= new RiotClient(loadConfig(), { max429Wait: 5 });
  const account = await client.getAccountByRiotId(parsed.gameName, parsed.tagLine);
  const [ranks, ids] = await Promise.all([client.getRanks(account.puuid), client.getMatchIds(account.puuid, { count: MATCH_COUNT })]);
  const games: PlayerGame[] = [];
  for (const id of ids) {
    const game = toGame(await getMatchCached(client, id), account.puuid);
    if (game) games.push(game);
  }
  const result = { gameName: account.gameName, tagLine: account.tagLine, ranks: toRanks(ranks), games };
  results.set(cacheKey, { at: Date.now(), result });
  return result;
}

export class PlayerError extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

/** Error -> HTTP status and a code the page translates. */
export function errorResponse(e: unknown): { status: number; error: string } {
  if (e instanceof PlayerError) return { status: e.status, error: e.message };
  if (e instanceof RiotHttpError) {
    if (e.status === 404) return { status: 404, error: 'not_found' };
    if (e.status === 401 || e.status === 403) return { status: 503, error: 'key_expired' };
    if (e.status === 429) return { status: 503, error: 'busy' };
    return { status: 502, error: 'riot' };
  }
  if (e instanceof Error && /RIOT_API_KEY/.test(e.message)) return { status: 503, error: 'key_expired' };
  return { status: 500, error: 'other' };
}

/** Connect-style middleware for Vite's dev and preview servers. */
export async function playerMiddleware(req: { url?: string }, res: any, next: () => void): Promise<void> {
  const url = new URL(req.url ?? '', 'http://localhost');
  if (url.pathname !== '/api/player') return next();
  let status = 200;
  let body: unknown;
  try {
    body = await lookupPlayer(url.searchParams.get('id') ?? '');
  } catch (e) {
    const err = errorResponse(e);
    status = err.status;
    body = { error: err.error };
    if (err.error === 'other') console.error('Buscador de jugadores:', e);
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}
