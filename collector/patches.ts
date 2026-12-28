/**
 * Patch history, detected from Data Dragon: its version changes with every patch.
 * Set 19 games don't carry a patch number, so this is how we know when a patch starts.
 *
 *   npm run patch -- 19.2                              -> names the current patch (shown on the web)
 *   npm run patch -- 19.2 --since 2026-12-16T05:00:00Z -> starts a new patch at that time, when
 *                                                         Data Dragon is late to publish it
 *
 * Saved in data/patches.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.ts';

export const PATCHES_FILE = path.join(ROOT, 'data', 'patches.json');

export interface Patch {
  /** Data Dragon major.minor, e.g. "16.24" (hotfixes don't change it) */
  version: string;
  /** When we first saw it (ISO). null = the patch we started with: use the whole set */
  firstSeen: string | null;
  /** Name shown on the web, e.g. "19.1b". null = unknown */
  label: string | null;
  /** Started by hand: Data Dragon hasn't published its version yet */
  manual?: true;
}

/** A Data Dragon version this soon after a manual patch belongs to that patch. */
const MANUAL_PATCH_MS = 10 * 24 * 3600 * 1000;

/** "16.24.1" -> "16.24" */
export function majorMinor(version: string): string {
  return version.split('.').slice(0, 2).join('.');
}

export function loadPatches(file = PATCHES_FILE): Patch[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Patch[]) : [];
}

export function savePatches(patches: Patch[], file = PATCHES_FILE): void {
  writeFileSync(file, JSON.stringify(patches, null, 1) + '\n');
}

/**
 * Adds the Data Dragon version if it is new. The first patch ever recorded takes the
 * label from PATCH_LABEL (.env) so existing setups keep their name.
 */
export function recordPatch(patches: Patch[], ddragonVersion: string, now: Date, envLabel?: string): { patches: Patch[]; isNew: boolean } {
  const version = majorMinor(ddragonVersion);
  const last = patches.at(-1);
  if (last?.version === version) return { patches, isNew: false };
  if (last?.manual && now.getTime() - Date.parse(last.firstSeen!) < MANUAL_PATCH_MS) {
    const { manual, ...patch } = last;
    return { patches: [...patches.slice(0, -1), { ...patch, version }], isNew: false };
  }
  const patch: Patch = last
    ? { version, firstSeen: now.toISOString(), label: null }
    : { version, firstSeen: null, label: envLabel?.trim() || null };
  return { patches: [...patches, patch], isNew: Boolean(last) };
}

/** Starts a patch by hand, keeping the current Data Dragon version until the new one appears. */
export function startPatch(patches: Patch[], label: string, since: string): Patch[] {
  const start = Date.parse(since);
  const last = patches.at(-1)!;
  if (Number.isNaN(start)) throw new Error(`Fecha no válida: ${since}`);
  if (last.firstSeen && start <= Date.parse(last.firstSeen)) throw new Error('La fecha debe ser posterior al inicio del parche actual.');
  return [...patches, { version: last.version, firstSeen: new Date(start).toISOString(), label, manual: true }];
}

/**
 * Games to analyse: from the current patch start, or from the previous patch too when
 * the new one doesn't have enough games yet (`mixed`).
 */
export function analysisWindow(patches: Patch[], gamesSince: (since: number) => number, minGames: number): { since: number; mixed: boolean } {
  const current = patches.at(-1);
  if (!current?.firstSeen) return { since: 0, mixed: false };
  const since = Date.parse(current.firstSeen);
  if (gamesSince(since) >= minGames) return { since, mixed: false };
  const previous = patches.at(-2);
  return { since: previous?.firstSeen ? Date.parse(previous.firstSeen) : 0, mixed: true };
}

function main(): void {
  const label = process.argv[2]?.trim();
  const patches = loadPatches();
  if (!label || !patches.length) {
    console.log(patches.length ? 'Uso: npm run patch -- 19.2' : 'Aún no hay parches: ejecuta npm run static o npm run update.');
    for (const p of patches) console.log(`  ${p.version} · desde ${p.firstSeen ?? 'el inicio del set'} · ${p.label ?? 'sin nombre'}`);
    process.exit(label ? 1 : 0);
  }
  const sinceAt = process.argv.indexOf('--since');
  if (sinceAt > 0) {
    const started = startPatch(patches, label, process.argv[sinceAt + 1] ?? '');
    savePatches(started);
    console.log(`Parche ${label} iniciado el ${started.at(-1)!.firstSeen}. Se verá tras npm run analyze.`);
    return;
  }
  patches.at(-1)!.label = label;
  savePatches(patches);
  console.log(`Parche actual (${patches.at(-1)!.version}) llamado ${label}. Se verá tras npm run analyze.`);
}

if (import.meta.main) main();
