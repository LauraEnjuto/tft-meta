/**
 * Builds the public demo with invented statistics:
 *
 *   npm run demo
 *
 * Writes web/demo-public (icons, names and simulated results) and then web/dist-demo with Vite.
 * It never reads the match database, data/plans.json or the JSON of the real analysis.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { ROOT } from '../collector/config.ts';
import { WEB_PUBLIC, type StaticData } from '../collector/static.ts';
import { analyzeMode } from '../analysis/analyze.ts';
import type { Mode } from '../analysis/boards.ts';
import type { Comp } from '../analysis/comps.ts';
import type { CompPlan } from '../analysis/plans.ts';
import { emblemOpener } from '../analysis/emblems.ts';
import { Random } from './random.ts';
import { simulate } from './simulate.ts';
import { inventComps } from './teams.ts';

const DEMO_PUBLIC = path.join(ROOT, 'web', 'demo-public');
/** Made-up calendar: only used to split old and recent games. */
const START = Date.parse('2026-12-01T00:00:00Z');
const HOURS = 240;
const MODES: { mode: Mode; matches: number; comps: number; seed: number }[] = [
  { mode: 'solo', matches: 2500, comps: 24, seed: 19 },
  { mode: 'double_up', matches: 1500, comps: 18, seed: 91 },
];

/** Early and mid boards made from the comp itself: its cheapest units, always with the main carry later on. */
function simplePlan(comp: Comp, data: StaticData): CompPlan {
  const cost = (id: string) => data.champions[id]?.cost ?? 0;
  const byCost = comp.units.map((u) => u.id).sort((a, b) => cost(a) - cost(b));
  const board = (size: number) => byCost.slice(0, size);
  const late = comp.levels?.find((l) => l.level === 9)?.adds[0];
  return { early: board(4), mid: board(6), swaps: late ? [{ out: [], in: [late.id] }] : [] };
}

function writeData(): void {
  const staticFile = path.join(WEB_PUBLIC, 'data', 'static.json');
  if (!existsSync(staticFile)) throw new Error('Falta static.json. Ejecuta primero: npm run static');
  const data = JSON.parse(readFileSync(staticFile, 'utf8')) as StaticData;

  rmSync(DEMO_PUBLIC, { recursive: true, force: true });
  mkdirSync(path.join(DEMO_PUBLIC, 'data'), { recursive: true });
  for (const folder of ['assets', 'icons']) cpSync(path.join(WEB_PUBLIC, folder), path.join(DEMO_PUBLIC, folder), { recursive: true });
  const write = (name: string, content: unknown) =>
    writeFileSync(path.join(DEMO_PUBLIC, 'data', `${name}.json`), JSON.stringify(content));

  write('static', data);
  for (const { mode, matches, comps, seed } of MODES) {
    const random = new Random(seed);
    const boards = simulate(inventComps(data, comps, random), data, { mode, matches, start: START, hours: HOURS }, random);
    const result = analyzeMode(boards, mode, data, null);
    for (const comp of result.comps) comp.plan = simplePlan(comp, data);
    write(mode, { ...result, emblemOpener: emblemOpener(boards, mode, data) });
    console.log(`${mode}: ${matches} partidas simuladas, ${result.comps.length} composiciones inventadas`);
  }
  write('meta', {
    demo: true,
    patch: 'demo',
    patchStart: null,
    patchMixed: { solo: false, double_up: false },
    setNumber: data.setNumber,
    lastGameAt: null,
    matches: Object.fromEntries(MODES.map(({ mode, matches }) => [mode, matches])),
  });
  write('status', null);
}

writeData();
await build({ configFile: path.join(ROOT, 'web', 'vite.config.js'), mode: 'demo' });
