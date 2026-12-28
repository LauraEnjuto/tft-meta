/**
 * Stage plans: Riot only gives final boards, so what to play early (level 4), mid (level 6)
 * and at level 9 is in data/plans.json (examples based on public guides, credited in the README).
 *
 * Each comp takes the plan with the most similar final team, so a plan keeps working when a
 * unit or the carry changes. Positions are not here: they come from the board editor.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../collector/config.ts';
import type { Comp } from './comps.ts';

const PLANS_FILE = path.join(ROOT, 'data', 'plans.json');
/** Share of units a plan must have in common with the comp. */
const MIN_OVERLAP = 0.6;

export interface CompPlan {
  early: string[];
  mid: string[];
  /** Level 9 changes: `out` is empty when the unit is just added. */
  swaps: { out: string[]; in: string[] }[];
}

export interface WrittenPlan extends Partial<CompPlan> {
  name: string;
  final: string[];
}

export interface PlanFile {
  setNumber: number;
  plans: WrittenPlan[];
}

/** Plans of the set, or null when there are none for it. */
export function loadPlans(setNumber: number | null, file = PLANS_FILE): PlanFile | null {
  if (!existsSync(file)) return null;
  const plans = JSON.parse(readFileSync(file, 'utf8')) as PlanFile;
  return plans.setNumber === setNumber ? plans : null;
}

/** 0-1: units in common, counting each unit of the comp by how often it is played. */
export function planOverlap(comp: Pick<Comp, 'units'>, plan: WrittenPlan): number {
  const freq = new Map(comp.units.map((u) => [u.id, u.freq]));
  const total = comp.units.reduce((s, u) => s + u.freq, 0);
  const shared = plan.final.reduce((s, id) => s + (freq.get(id) ?? 0), 0);
  const extra = plan.final.filter((id) => !freq.has(id)).length;
  return shared / Math.max(1, total + extra);
}

/** Stage plan for a comp, or null when no written plan looks like it. */
export function compPlan(comp: Pick<Comp, 'units'>, file: PlanFile): CompPlan | null {
  const best = file.plans
    .map((plan) => ({ plan, overlap: planOverlap(comp, plan) }))
    .sort((a, b) => b.overlap - a.overlap)[0];
  if (!best || best.overlap < MIN_OVERLAP) return null;
  const { early = [], mid = [], swaps = [] } = best.plan;
  return { early, mid, swaps };
}
