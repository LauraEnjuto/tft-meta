/**
 * TFT match collector (Solo Q + Double Up) using the official Riot API.
 *
 *   npm run collect                       -> collect for 30 min
 *   npm run collect -- --minutes 120      -> 2 hours
 *   npm run collect -- --max-matches 500  -> stop after 500 new matches
 *   npm run collect -- --days 2           -> only matches from the last 2 days
 *   npm run collect -- --refresh-ladder   -> force a ladder reload
 *
 * Safe to stop with Ctrl+C: everything saved so far is kept.
 */
import { parseArgs } from 'node:util';
import { DB_PATH, QUEUES, WANTED_QUEUES, loadConfig, type Config, type Tier, COLLECTOR_RATE_SHARE } from './config.ts';
import { LOBBY_TIER, openDb, Store } from './db.ts';
import { RiotClient, RiotHttpError, type LeagueEntry } from './riot.ts';

const LADDER_QUEUES = ['RANKED_TFT', 'RANKED_TFT_DOUBLE_UP'];
const LADDER_MAX_AGE_MS = 6 * 3600_000;

export interface RunOptions {
  minutes: number;
  maxMatches: number;
  days: number;
  refreshLadder: boolean;
}

export interface RunResult {
  saved: number;
  skipped: number;
  playersChecked: number;
  requests: number;
}

/** True when a game has bots or repeated players (bots all use the puuid "BOT"). */
export function hasBots(match: { info: { participants: { puuid: string }[] } }): boolean {
  const puuids = match.info.participants.map((p) => p.puuid);
  return puuids.includes('BOT') || new Set(puuids).size !== puuids.length;
}

/** Max pages of 200 players read per Diamond division. */
const MAX_DIVISION_PAGES = 10;

/** Players of one ladder tier: apex leagues in one call, Diamond divisions page by page. */
async function ladderEntries(riot: RiotClient, tier: Tier, queue: string): Promise<LeagueEntry[]> {
  if (!tier.startsWith('diamond')) return riot.getApexLeague(tier, queue);
  const division = tier === 'diamond1' ? 'I' : 'II';
  const entries: LeagueEntry[] = [];
  for (let page = 1; page <= MAX_DIVISION_PAGES; page++) {
    const batch = await riot.getLeagueEntries('DIAMOND', division, queue, page);
    entries.push(...batch);
    if (batch.length < 200) break;
  }
  return entries;
}

async function refreshLadder(cfg: Config, riot: RiotClient, store: Store): Promise<void> {
  for (const queue of LADDER_QUEUES) {
    for (const tier of cfg.tiers) {
      try {
        const entries = await ladderEntries(riot, tier, queue);
        store.upsertPlayers(cfg.platform, tier.startsWith('diamond') ? 'diamond' : tier, queue, entries);
        console.log(`  ${queue} ${tier}: ${entries.length} jugadores`);
      } catch (e) {
        if (e instanceof RiotHttpError && [400, 403, 404].includes(e.status)) {
          console.warn(`  ${queue} ${tier}: no disponible (${e.status}), se omite`);
          continue;
        }
        throw e;
      }
    }
  }
}

function ladderIsStale(store: Store, platform: string): boolean {
  const r = store.db
    .prepare(`SELECT MAX(updated_at) AS t FROM players WHERE platform = ?`)
    .get(platform) as { t: number | null };
  return !r.t || Date.now() - r.t > LADDER_MAX_AGE_MS;
}

export async function run(cfg: Config, riot: RiotClient, store: Store, opt: RunOptions): Promise<RunResult> {
  const runStart = Date.now();
  const deadline = runStart + opt.minutes * 60_000;
  const lookbackStart = Date.now() - opt.days * 86400_000;
  let stop = false;
  const onSigint = () => {
    console.log('\nParando tras la petición actual…');
    stop = true;
  };
  process.once('SIGINT', onSigint);

  const res: RunResult = { saved: 0, skipped: 0, playersChecked: 0, requests: 0 };
  const done = () => stop || Date.now() >= deadline || res.saved >= opt.maxMatches;

  try {
    if (opt.refreshLadder || ladderIsStale(store, cfg.platform)) {
      console.log('Actualizando lista de jugadores top…');
      await refreshLadder(cfg, riot, store);
    }

    // Only players still on the ladder (seen in the last 48 h)
    const seenSince = Date.now() - 48 * 3600_000;
    let latestSet = store.latestSet();

    while (!done()) {
      // Each player is checked at most once per run
      const batch = store.playersToCheck(cfg.platform, seenSince, runStart, 50);
      if (!batch.length) {
        console.log(res.playersChecked ? 'Revisados todos los jugadores.' : 'No hay jugadores en la base de datos.');
        break;
      }
      for (const player of batch) {
        if (done()) break;
        // Only ask for matches since the last check (1 h overlap)
        const startTime = Math.max(lookbackStart, player.last_checked_at - 3600_000);
        let ids: string[];
        try {
          ids = await riot.getMatchIds(player.puuid, { startTime, count: 20 });
        } catch (e) {
          if (e instanceof RiotHttpError && e.status < 500) {
            console.warn(`  jugador omitido (${e.status})`);
            store.markChecked(player.puuid);
            continue;
          }
          throw e;
        }

        for (const id of ids) {
          if (done()) break;
          if (store.hasMatch(id)) continue;
          let match;
          try {
            match = await riot.getMatch(id);
          } catch (e) {
            if (e instanceof RiotHttpError && e.status === 404) {
              store.skipMatch(id, 'not_found');
              continue;
            }
            throw e;
          }
          if (!WANTED_QUEUES.has(match.info.queue_id)) {
            store.skipMatch(id, `queue_${match.info.queue_id}`);
            res.skipped++;
            continue;
          }
          // Lobby players are not on the ladder: their Solo Q games would lower the level.
          // Not marked as skipped, so a ladder player in the same game can still save it.
          if (player.tier === LOBBY_TIER && match.info.queue_id !== QUEUES.DOUBLE_UP) continue;
          // Games with bots (all of them share the puuid "BOT") don't reflect real play
          if (hasBots(match)) {
            store.skipMatch(id, 'bots');
            res.skipped++;
            continue;
          }
          if (latestSet !== null && match.info.tft_set_number < latestSet) {
            store.skipMatch(id, `old_set_${match.info.tft_set_number}`);
            res.skipped++;
            continue;
          }
          try {
            store.saveMatch(cfg.platform, match);
          } catch (e) {
            // One odd game must not stop a long run: note it and go on
            console.warn(`  partida ${id} no se pudo guardar (${e instanceof Error ? e.message : e}), se omite`);
            store.skipMatch(id, 'save_error');
            res.skipped++;
            continue;
          }
          if (match.info.queue_id === QUEUES.DOUBLE_UP) {
            store.addLobbyPlayers(cfg.platform, match.metadata.participants.filter((p) => p !== player.puuid));
          }
          latestSet = Math.max(latestSet ?? 0, match.info.tft_set_number);
          res.saved++;
          if (res.saved % 25 === 0) {
            const mins = Math.max(0, Math.round((deadline - Date.now()) / 60_000));
            console.log(`  ${res.saved} partidas nuevas · ${riot.requests} peticiones · quedan ~${mins} min`);
          }
        }
        store.markChecked(player.puuid);
        res.playersChecked++;
      }
    }
  } finally {
    process.off('SIGINT', onSigint);
    res.requests = riot.requests;
  }
  return res;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      minutes: { type: 'string', default: '30' },
      'max-matches': { type: 'string', default: '1000000' },
      days: { type: 'string', default: '3' },
      'refresh-ladder': { type: 'boolean', default: false },
    },
  });
  const cfg = loadConfig();
  const store = new Store(openDb(DB_PATH));
  const riot = new RiotClient(cfg, { rateShare: COLLECTOR_RATE_SHARE });

  console.log(`Servidor ${cfg.platform} (${cfg.region}) · ligas: ${cfg.tiers.join(', ')}`);
  const r = await run(cfg, riot, store, {
    minutes: Number(values.minutes),
    maxMatches: Number(values['max-matches']),
    days: Number(values.days),
    refreshLadder: values['refresh-ladder'] ?? false,
  });
  console.log(
    `\nListo: ${r.saved} partidas guardadas, ${r.skipped} descartadas (otras colas/sets), ` +
      `${r.playersChecked} jugadores revisados, ${r.requests} peticiones.`,
  );
  console.log('Resumen: npm run stats');
  store.db.close();
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
