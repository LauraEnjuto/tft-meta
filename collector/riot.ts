import { parseRateLimits, type Config, type Tier } from './config.ts';

// ---------- Types (only the fields we use) ----------

export interface LeagueEntry {
  puuid: string;
  leaguePoints: number;
  wins: number;
  losses: number;
}

export interface Account {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface RankEntry {
  queueType: string;
  tier?: string;
  rank?: string;
  leaguePoints?: number;
  wins: number;
  losses: number;
}

export interface MatchUnit {
  character_id: string;
  itemNames?: string[];
  tier: number; // star level
  rarity: number;
}

export interface MatchTrait {
  name: string;
  num_units: number;
  style: number; // 0 inactive, 1 bronze, 2 silver, 3 gold, 4 prismatic
  tier_current: number;
  tier_total: number;
}

export interface MatchParticipant {
  puuid: string;
  placement: number;
  level: number;
  gold_left: number;
  last_round: number;
  partner_group_id?: number;
  augments?: string[];
  traits: MatchTrait[];
  units: MatchUnit[];
}

export interface MatchDto {
  metadata: { match_id: string; participants: string[] };
  info: {
    game_datetime: number;
    game_length: number;
    game_version: string;
    queue_id: number;
    tft_set_number: number;
    tft_set_core_name?: string;
    tft_game_type?: string;
    participants: MatchParticipant[];
  };
}

export class RiotHttpError extends Error {
  readonly status: number;
  readonly url: string;
  constructor(status: number, url: string, body: string) {
    super(`Riot API ${status} en ${url}: ${body.slice(0, 200)}`);
    this.status = status;
    this.url = url;
  }
}

// ---------- Rate limiter ----------

/**
 * Sliding windows (e.g. 20/1 s and 100/120 s). Before each request it
 * waits until every window has room.
 */
export class RateLimiter {
  private windows: { limit: number; windowMs: number }[];
  /** Share of each window this process may use (the rest stays free for other users of the key). */
  private readonly share: number;
  private stamps: number[] = [];
  private pauseUntil = 0;
  private queue: Promise<void> = Promise.resolve();
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(
    windows: { limit: number; windowMs: number }[],
    clock: { now: () => number; sleep: (ms: number) => Promise<void> } = {
      now: Date.now,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    },
    share = 1,
  ) {
    this.share = share;
    this.windows = windows;
    this.now = clock.now;
    this.sleep = clock.sleep;
  }

  /** Updates the windows when Riot reports other limits (X-App-Rate-Limit header). */
  updateFromHeader(header: string | null): void {
    if (!header) return;
    const parsed = parseRateLimits(header);
    if (parsed.length) this.windows = parsed;
  }

  /** Global pause (after a 429 with Retry-After). */
  pauseFor(ms: number): void {
    this.pauseUntil = Math.max(this.pauseUntil, this.now() + ms);
  }

  acquire(): Promise<void> {
    const next = this.queue.then(() => this.waitForSlot());
    this.queue = next.catch(() => {});
    return next;
  }

  private async waitForSlot(): Promise<void> {
    for (;;) {
      const now = this.now();
      if (now < this.pauseUntil) {
        await this.sleep(this.pauseUntil - now);
        continue;
      }
      const maxWindow = Math.max(...this.windows.map((w) => w.windowMs));
      this.stamps = this.stamps.filter((t) => now - t < maxWindow);

      let wait = 0;
      for (const w of this.windows) {
        const inWindow = this.stamps.filter((t) => now - t < w.windowMs);
        const limit = Math.max(1, Math.floor(w.limit * this.share));
        if (inWindow.length >= limit) {
          // room frees up when the oldest excess request expires
          const oldest = inWindow[inWindow.length - limit];
          wait = Math.max(wait, oldest + w.windowMs - now + 5);
        }
      }
      if (wait <= 0) {
        this.stamps.push(now);
        return;
      }
      await this.sleep(wait);
    }
  }
}

// ---------- Client ----------

type FetchFn = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

export class RiotClient {
  private readonly cfg: Config;
  readonly limiter: RateLimiter;
  private readonly fetchFn: FetchFn;
  /** Longest 429 wait (s) worth retrying. Interactive callers fail fast instead of waiting minutes. */
  private readonly max429Wait: number;
  requests = 0;

  constructor(
    cfg: Config,
    opts: { fetchFn?: FetchFn; limiter?: RateLimiter; max429Wait?: number; rateShare?: number } = {},
  ) {
    this.cfg = cfg;
    this.max429Wait = opts.max429Wait ?? Infinity;
    this.limiter = opts.limiter ?? new RateLimiter(cfg.rateLimits, undefined, opts.rateShare);
    this.fetchFn = opts.fetchFn ?? ((url, init) => fetch(url, init));
  }

  private async get<T>(url: string, attempt = 0): Promise<T> {
    await this.limiter.acquire();
    this.requests++;
    let res: Response;
    try {
      res = await this.fetchFn(url, { headers: { 'X-Riot-Token': this.cfg.apiKey } });
    } catch (err) {
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        return this.get<T>(url, attempt + 1);
      }
      throw err;
    }
    this.limiter.updateFromHeader(res.headers.get('X-App-Rate-Limit'));

    if (res.ok) return (await res.json()) as T;

    const retryAfter = Number(res.headers.get('Retry-After') ?? '10');
    if (res.status === 429 && attempt < 6 && retryAfter <= this.max429Wait) {
      console.warn(`  429 límite alcanzado, esperando ${retryAfter}s…`);
      this.limiter.pauseFor(retryAfter * 1000);
      return this.get<T>(url, attempt + 1);
    }
    if (res.status >= 500 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      return this.get<T>(url, attempt + 1);
    }
    throw new RiotHttpError(res.status, url, await res.text().catch(() => ''));
  }

  private platformUrl(path: string): string {
    return `https://${this.cfg.platform}.api.riotgames.com${path}`;
  }
  private regionUrl(path: string): string {
    return `https://${this.cfg.region}.api.riotgames.com${path}`;
  }

  /** Players of an apex league. queue: RANKED_TFT or RANKED_TFT_DOUBLE_UP. */
  async getApexLeague(tier: Tier, queue: string): Promise<LeagueEntry[]> {
    const data = await this.get<{ entries: LeagueEntry[] }>(
      this.platformUrl(`/tft/league/v1/${tier}?queue=${encodeURIComponent(queue)}`),
    );
    return (data.entries ?? []).filter((e) => e.puuid);
  }

  /** One page (up to 200) of a divided league, e.g. DIAMOND I. */
  async getLeagueEntries(tier: string, division: string, queue: string, page: number): Promise<LeagueEntry[]> {
    const data = await this.get<LeagueEntry[]>(
      this.platformUrl(`/tft/league/v1/entries/${tier}/${division}?queue=${encodeURIComponent(queue)}&page=${page}`),
    );
    return data.filter((e) => e.puuid);
  }

  async getMatchIds(puuid: string, opts: { startTime?: number; count?: number } = {}): Promise<string[]> {
    const q = new URLSearchParams({ count: String(opts.count ?? 20) });
    if (opts.startTime) q.set('startTime', String(Math.floor(opts.startTime / 1000)));
    return this.get<string[]>(
      this.regionUrl(`/tft/match/v1/matches/by-puuid/${encodeURIComponent(puuid)}/ids?${q}`),
    );
  }

  /** Riot ID (name#tag) -> account with puuid. Account routing is regional. */
  async getAccountByRiotId(gameName: string, tagLine: string): Promise<Account> {
    return this.get<Account>(
      this.regionUrl(`/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`),
    );
  }

  async getAccountByPuuid(puuid: string): Promise<Account> {
    return this.get<Account>(this.regionUrl(`/riot/account/v1/accounts/by-puuid/${encodeURIComponent(puuid)}`));
  }

  /** Ranked entries (Solo Q, Double Up, ...) of a player on our platform. */
  async getRanks(puuid: string): Promise<RankEntry[]> {
    return this.get<RankEntry[]>(this.platformUrl(`/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`));
  }

  async getMatch(matchId: string): Promise<MatchDto> {
    return this.get<MatchDto>(this.regionUrl(`/tft/match/v1/matches/${encodeURIComponent(matchId)}`));
  }
}
