/**
 * In-game team planner codes ("paste team").
 *
 * Format: "02" + 10 slots of 3 hex digits (one champion code each, "000" = empty) + set name,
 * e.g. 0241044441642743442d40141d431000TFTSet19. Champions keep the order they were added in.
 *
 * Riot doesn't publish the champion codes for this set, so we learn them from codes made in game:
 *
 *   npm run planner -- "<code>" "Galio, Swain, Mel, ..."
 *
 * The champions must be listed in the same order they were added in the planner.
 * Names can be Spanish or English; use the id (e.g. DA_AkaliKDA19) when two champions share a name.
 * Results go to data/team-planner-codes.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.ts';
import { WEB_PUBLIC, type StaticData } from './static.ts';

export const PLANNER_FILE = path.join(ROOT, 'data', 'team-planner-codes.json');
const SLOTS = 10;

export interface PlannerCodes {
  setCoreName: string | null;
  /** champion id -> planner code */
  codes: Record<string, number>;
}

export function decodeTeamCode(code: string): { codes: number[]; setCoreName: string } {
  const match = code.trim().match(/^02((?:[0-9a-f]{3}){10})(\w+)$/i);
  if (!match) throw new Error(`Código de equipo no válido: ${code}`);
  const codes = match[1].match(/.{3}/g)!.map((hex) => parseInt(hex, 16)).filter((n) => n > 0);
  return { codes, setCoreName: match[2] };
}

export function encodeTeamCode(codes: number[], setCoreName: string): string {
  const slots = codes.slice(0, SLOTS).map((n) => n.toString(16).padStart(3, '0'));
  while (slots.length < SLOTS) slots.push('000');
  return `02${slots.join('')}${setCoreName}`;
}

export function loadPlannerCodes(): PlannerCodes {
  return existsSync(PLANNER_FILE)
    ? (JSON.parse(readFileSync(PLANNER_FILE, 'utf8')) as PlannerCodes)
    : { setCoreName: null, codes: {} };
}

/** Finds a champion by id, or by Spanish or English name (accents and case ignored). */
export function findChampion(data: StaticData, name: string): string | null {
  if (data.champions[name.trim()]) return name.trim();
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const wanted = norm(name);
  const hits = Object.values(data.champions).filter((c) => norm(c.name) === wanted || norm(c.nameEn) === wanted);
  return hits.length === 1 ? hits[0].id : null;
}

/** Pairs every code with the champion added at that position. */
export function learnCodes(code: string, names: string[], data: StaticData, known: PlannerCodes): PlannerCodes {
  const decoded = decodeTeamCode(code);
  if (decoded.codes.length !== names.length) {
    throw new Error(`El código tiene ${decoded.codes.length} campeones y la lista ${names.length}.`);
  }
  const codes = { ...known.codes };
  decoded.codes.forEach((value, i) => {
    const id = findChampion(data, names[i]);
    if (!id) throw new Error(`No encuentro el campeón "${names[i]}" (o hay más de uno con ese nombre).`);
    const clash = Object.entries(codes).find(([other, v]) => v === value && other !== id);
    if (clash) throw new Error(`El código ${value.toString(16)} ya era de ${clash[0]}; revisa el orden.`);
    codes[id] = value;
  });
  return { setCoreName: decoded.setCoreName, codes };
}

function main(): void {
  const [code, list] = process.argv.slice(2);
  if (!code || !list) {
    console.log('Uso: npm run planner -- "<código>" "Campeón 1, Campeón 2, ..." (en el orden en que los añadiste)');
    process.exit(1);
  }
  const data = JSON.parse(readFileSync(path.join(WEB_PUBLIC, 'data', 'static.json'), 'utf8')) as StaticData;
  const names = list.split(',').map((s) => s.trim()).filter(Boolean);
  const result = learnCodes(code, names, data, loadPlannerCodes());
  writeFileSync(PLANNER_FILE, JSON.stringify(result, null, 1) + '\n');
  const missing = Object.values(data.champions).filter((c) => !(c.id in result.codes)).map((c) => c.name);
  console.log(`Guardados ${names.length} códigos. Total: ${Object.keys(result.codes).length}/${Object.keys(data.champions).length}.`);
  if (missing.length) console.log(`Faltan: ${missing.join(', ')}`);
  console.log('Después ejecuta: npm run static');
}

if (import.meta.main) {
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
