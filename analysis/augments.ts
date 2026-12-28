/**
 * Augment affinity. Riot match data has no augments for this set, so we can't
 * rank them by results. Instead each comp gets the augments whose id or text
 * points at its traits, emblems, champions or carry items.
 */
import type { StaticData } from '../collector/static.ts';
import type { Comp } from './comps.ts';
import { round } from './stats.ts';

export type ReasonType = 'trait' | 'champion' | 'item';

export interface AugmentLinks {
  traits: Set<string>;
  champions: Set<string>;
  items: Set<string>;
}

export interface CompAugment {
  id: string;
  score: number;
  reasons: { type: ReasonType; id: string }[];
}

const MAX_PER_COMP = 6;
const MIN_SCORE = 1.5;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word, case-insensitive match that also works with accents. */
function mentions(text: string, name: string | undefined): boolean {
  if (!name || name.length < 2) return false;
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(name)}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
}

/** "DA_Arcanist19" -> "Arcanist" (the key Riot also uses inside augment ids). */
export function traitKey(traitId: string): string {
  return traitId.replace(/^DA_/, '').replace(/19.*$/, '');
}

/** What each augment refers to. Names must show up in both languages to avoid common-word hits. */
export function linkAugments(data: StaticData): Map<string, AugmentLinks> {
  const links = new Map<string, AugmentLinks>();
  const named = <T extends { name: string; nameEn: string }>(entries: Record<string, T> | undefined) =>
    Object.entries(entries ?? {});

  for (const augment of Object.values(data.augments ?? {})) {
    const textEs = `${augment.name} ${augment.description}`;
    const textEn = `${augment.nameEn} ${augment.descriptionEn}`;
    const both = (e: { name: string; nameEn: string }) => mentions(textEs, e.name) && mentions(textEn, e.nameEn);
    const tokens = augment.id.split('_');
    const link: AugmentLinks = { traits: new Set(), champions: new Set(), items: new Set() };

    for (const [id, trait] of named(data.traits)) {
      const key = traitKey(id);
      if (key.length >= 3 && tokens.some((token) => token.startsWith(key))) link.traits.add(id);
      else if (!trait.unique && both(trait)) link.traits.add(id);
    }
    for (const [id, champion] of named(data.champions)) if (both(champion)) link.champions.add(id);
    for (const [id, item] of named(data.items)) {
      if (item.kind !== 'completed' && item.kind !== 'emblem' && item.kind !== 'artifact') continue;
      if (!both(item)) continue;
      // An emblem stands for its trait
      if (item.kind === 'emblem' && item.emblemTrait) link.traits.add(item.emblemTrait);
      else link.items.add(id);
    }

    if (link.traits.size || link.champions.size || link.items.size) links.set(augment.id, link);
  }
  return links;
}

/** Best related augments for one comp, strongest link first. */
export function compAugments(comp: Comp, links: Map<string, AugmentLinks>): CompAugment[] {
  // Secondary traits count less the fewer units they have compared to the primary one
  const primaryUnits = comp.traits.find((t) => t.id === comp.primaryTrait)?.units ?? 1;
  const traitWeight = new Map<string, number>();
  for (const t of comp.traits) {
    traitWeight.set(t.id, t.id === comp.primaryTrait ? 5 : 3 * t.freq * Math.min(1, t.units / primaryUnits));
  }

  const unitWeight = new Map<string, number>();
  for (const u of comp.units) unitWeight.set(u.id, u.id === comp.mainCarry ? 3 : 2 * u.freq);

  const itemWeight = new Map<string, number>();
  comp.carries.forEach((carry, index) => {
    const weight = index === 0 ? 2 : 1;
    for (const item of carry.items) itemWeight.set(item.id, Math.max(itemWeight.get(item.id) ?? 0, weight));
  });

  const result: CompAugment[] = [];
  for (const [id, link] of links) {
    let score = 0;
    const reasons: CompAugment['reasons'] = [];
    const add = (type: ReasonType, ids: Set<string>, weights: Map<string, number>) => {
      for (const target of ids) {
        const w = weights.get(target);
        if (!w) continue;
        score += w;
        reasons.push({ type, id: target });
      }
    };
    add('trait', link.traits, traitWeight);
    add('champion', link.champions, unitWeight);
    add('item', link.items, itemWeight);
    if (score >= MIN_SCORE) result.push({ id, score: round(score), reasons });
  }
  return result.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, MAX_PER_COMP);
}
