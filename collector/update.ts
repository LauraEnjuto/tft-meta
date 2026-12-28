/**
 * Full refresh: collect games, refresh static data (and detect a new patch), analyse.
 * This is what the scheduled task runs.
 *
 *   npm run update                  -> collect for 45 min, then refresh the web data
 *   npm run update -- --minutes 90
 *
 * Writes web/public/data/status.json so the web can warn when something failed
 * (e.g. an expired Riot key). Only one update runs at a time (data/update.lock).
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DB_PATH, ROOT, loadConfig, COLLECTOR_RATE_SHARE } from './config.ts';
import { openDb, Store } from './db.ts';
import { RiotClient, RiotHttpError } from './riot.ts';
import { run } from './collect.ts';
import { WEB_PUBLIC, buildStatic } from './static.ts';
import { runAnalysis } from '../analysis/analyze.ts';

const LOCK_FILE = path.join(ROOT, 'data', 'update.lock');
const STATUS_FILE = path.join(WEB_PUBLIC, 'data', 'status.json');

export type UpdateError = 'key_expired' | 'riot' | 'network' | 'other' | null;

export interface UpdateStatus {
  finishedAt: string;
  ok: boolean;
  error: UpdateError;
  message: string | null;
  newMatches: number;
  newPatch: boolean;
}

/** Riot answers 401/403 when the key is wrong or expired (dev keys last 24 h). */
export function classifyError(e: unknown): UpdateError {
  if (e instanceof RiotHttpError) return [401, 403].includes(e.status) ? 'key_expired' : 'riot';
  if (e instanceof Error && /RIOT_API_KEY/.test(e.message)) return 'key_expired';
  if (e instanceof TypeError && /fetch/i.test(e.message)) return 'network';
  return 'other';
}

/** True while another update holds the lock (its process is still alive). */
function lockedByOther(): boolean {
  if (!existsSync(LOCK_FILE)) return false;
  const pid = Number(readFileSync(LOCK_FILE, 'utf8'));
  try {
    process.kill(pid, 0);
    return pid !== process.pid;
  } catch {
    return false; // stale lock from a crashed run
  }
}

async function collect(minutes: number): Promise<number> {
  const cfg = loadConfig();
  const store = new Store(openDb(DB_PATH));
  try {
    const r = await run(cfg, new RiotClient(cfg, { rateShare: COLLECTOR_RATE_SHARE }), store, { minutes, maxMatches: 1_000_000, days: 3, refreshLadder: false });
    console.log(`Recogida: ${r.saved} partidas nuevas, ${r.playersChecked} jugadores, ${r.requests} peticiones.`);
    return r.saved;
  } finally {
    store.db.close();
  }
}

export async function update(minutes: number): Promise<UpdateStatus> {
  const status: UpdateStatus = { finishedAt: '', ok: true, error: null, message: null, newMatches: 0, newPatch: false };

  // A failed collection (expired key, Riot down) still refreshes the web with the games we have
  try {
    status.newMatches = await collect(minutes);
  } catch (e) {
    status.ok = false;
    status.error = classifyError(e);
    status.message = e instanceof Error ? e.message : String(e);
    console.error(`Recogida fallida (${status.error}): ${status.message}`);
  }

  try {
    status.newPatch = (await buildStatic({ images: true })).newPatch;
    runAnalysis();
  } catch (e) {
    status.ok = false;
    status.error ??= classifyError(e);
    status.message ??= e instanceof Error ? e.message : String(e);
    console.error(`Actualización de datos fallida: ${status.message}`);
  }

  status.finishedAt = new Date().toISOString();
  writeFileSync(STATUS_FILE, JSON.stringify(status, null, 1));
  return status;
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { minutes: { type: 'string', default: '45' } } });
  if (lockedByOther()) {
    console.log('Ya hay una actualización en marcha; no se lanza otra.');
    return;
  }
  writeFileSync(LOCK_FILE, String(process.pid));
  console.log(`\n=== Actualización ${new Date().toLocaleString('es-ES')} ===`);
  try {
    const s = await update(Number(values.minutes));
    console.log(s.ok ? 'Actualización completa.' : `Actualización con errores: ${s.error}`);
    if (!s.ok) process.exitCode = 1;
  } finally {
    rmSync(LOCK_FILE, { force: true });
  }
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
