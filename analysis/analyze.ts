/**
 * Turns the stored matches into the JSON files the web reads.
 *
 *   npm run analyze
 *
 * Writes web/public/data/meta.json, solo.json and double_up.json.
 * Needs web/public/data/static.json (npm run static).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DB_PATH } from '../collector/config.ts';
import { openDb } from '../collector/db.ts';
import { WEB_PUBLIC, type StaticData } from '../collector/static.ts';
import { loadBoards, type Board, type Mode } from './boards.ts';
import { buildComps } from './comps.ts';
import { compAugments, linkAugments } from './augments.ts';
import { compTrend, recentCut } from './trends.ts';
import { emblemOpener, emblemUse } from './emblems.ts';
import { levelOptions } from './stages.ts';
import { compPlan, loadPlans, type PlanFile } from './plans.ts';
import { championStats, itemStats, pairStats, traitStats } from './entities.ts';
import { analysisWindow, loadPatches } from '../collector/patches.ts';

const DATA_DIR = path.join(WEB_PUBLIC, 'data');

/** Smallest sample worth showing: grows with the amount of data. */
export function minGamesFor(boardCount: number): number {
  return Math.max(5, Math.round(boardCount * 0.003));
}

export function analyzeMode(boards: Board[], mode: Mode, data: StaticData, plans: PlanFile | null = null) {
  const minGames = minGamesFor(boards.length);
  const { comps, compOf } = buildComps(boards, mode, data, minGames);
  const augmentLinks = linkAugments(data);
  for (const comp of comps) comp.augments = compAugments(comp, augmentLinks);

  // Trends: newest third of games against the rest
  const cut = recentCut(boards);
  const totals = { before: boards.filter((b) => b.time < cut).length, recent: boards.filter((b) => b.time >= cut).length };
  const boardsOf = new Map<string, Board[]>();
  for (const [board, id] of compOf) boardsOf.set(id, [...(boardsOf.get(id) ?? []), board]);
  for (const comp of comps) comp.trend = compTrend(boardsOf.get(comp.id) ?? [], cut, totals, mode);

  // Units added at level 9 and 10
  for (const comp of comps) {
    comp.levels = levelOptions(boardsOf.get(comp.id) ?? [], Math.max(5, Math.round(minGames / 2)));
  }

  // Early, mid and level 9 teams from data/plans.json
  if (plans) for (const comp of comps) comp.plan = compPlan(comp, plans);

  for (const comp of comps) comp.emblemUse = emblemUse(boardsOf.get(comp.id) ?? [], mode, data);

  return {
    mode,
    trendSince: cut ? new Date(cut).toISOString() : null,
    boards: boards.length,
    minGames,
    comps,
    champions: championStats(boards, mode, compOf, minGames),
    items: itemStats(boards, mode, data, minGames),
    traits: traitStats(boards, mode, minGames),
    pairs: mode === 'double_up' ? pairStats(boards, compOf, Math.max(3, Math.round(minGames / 2))) : [],
  };
}

/** A new patch needs this many games in a mode before it is analysed on its own. */
const MIN_PATCH_GAMES = 300;

/** Reads the database and writes meta.json, solo.json and double_up.json. */
export function runAnalysis(): void {
  const staticFile = path.join(DATA_DIR, 'static.json');
  if (!existsSync(staticFile)) throw new Error('Falta static.json. Ejecuta primero: npm run static');
  if (!existsSync(DB_PATH)) throw new Error('No hay partidas. Ejecuta primero: npm run collect');
  const data = JSON.parse(readFileSync(staticFile, 'utf8')) as StaticData;

  const db = openDb(DB_PATH);
  const setNumber =
    data.setNumber ?? (db.prepare(`SELECT MAX(set_number) s FROM matches`).get() as { s: number }).s;
  // PATCH_START (.env) overrides the detected patch start
  const patchStart = process.env.PATCH_START?.trim();
  const patches = loadPatches();
  const windowOf = (mode: Mode) => {
    if (patchStart) return { since: Date.parse(`${patchStart}T00:00:00`), mixed: false };
    const count = db.prepare(`SELECT COUNT(*) n FROM matches WHERE set_number = ? AND mode = ? AND game_datetime >= ?`);
    return analysisWindow(patches, (t) => (count.get(setNumber, mode, t) as { n: number }).n, MIN_PATCH_GAMES);
  };
  // Each mode on its own: Double Up has far fewer games than Solo Q
  const windows = { solo: windowOf('solo'), double_up: windowOf('double_up') };
  const since = Math.min(windows.solo.since, windows.double_up.since);
  if (Number.isNaN(since)) throw new Error(`PATCH_START no es una fecha válida (AAAA-MM-DD): ${patchStart}`);
  const current = patches.at(-1);

  // The whole set: the emblem opener is rare, so it needs every game there is
  const boards = loadBoards(db, { setNumber, since: 0 });
  const lastGame = db
    .prepare(`SELECT MAX(game_datetime) t FROM matches WHERE set_number = ? AND game_datetime >= ?`)
    .get(setNumber, since) as { t: number | null };
  db.close();

  const meta = {
    generatedAt: new Date().toISOString(),
    patch: current?.label ?? (patches.length ? null : process.env.PATCH_LABEL?.trim() || null),
    patchStart: patchStart || current?.firstSeen || null,
    /** New patch with few games yet: the previous patch is included */
    patchMixed: { solo: windows.solo.mixed, double_up: windows.double_up.mixed },
    setNumber,
    lastGameAt: lastGame.t ? new Date(lastGame.t).toISOString() : null,
    matches: {} as Record<Mode, number>,
  };

  const plans = loadPlans(setNumber);
  if (!plans) console.log('Sin planes de este set (data/plans.json): no habrá tableros de early ni de nivel 9.');
  for (const mode of ['solo', 'double_up'] as const) {
    const modeBoards = boards.filter((b) => b.mode === mode && b.time >= windows[mode].since);
    const result = {
      ...analyzeMode(modeBoards, mode, data, plans),
      emblemOpener: emblemOpener(boards.filter((b) => b.mode === mode), mode, data),
    };
    meta.matches[mode] = new Set(modeBoards.map((b) => b.matchId)).size;
    writeFileSync(path.join(DATA_DIR, `${mode}.json`), JSON.stringify(result));
    const tiers = result.comps.reduce<Record<string, number>>((acc, c) => ((acc[c.tier] = (acc[c.tier] ?? 0) + 1), acc), {});
    console.log(
      `${mode === 'solo' ? 'Solo Q' : 'Double Up'}: ${meta.matches[mode]} partidas, ${result.comps.length} composiciones ` +
        `(mín. ${result.minGames} partidas) · tiers ${JSON.stringify(tiers)} · ${result.champions.length} campeones · ` +
        `${result.items.length} objetos${mode === 'double_up' ? ` · ${result.pairs.length} parejas` : ''}`,
    );
  }
  writeFileSync(path.join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(`Datos en ${DATA_DIR}`);
}

if (import.meta.main) {
  try {
    runAnalysis();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
