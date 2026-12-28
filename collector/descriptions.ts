/**
 * Ability and trait texts from Community Dragon, turned into plain text.
 * Riot publishes them some time after a set starts: until then nothing is found and the
 * web shows what it can without them. Numbers that Community Dragon can't resolve become "?".
 */

interface CDVariable { name: string; value: number[] | null }
export interface CDChampion { apiName: string; ability?: { name?: string; desc?: string; variables?: CDVariable[] } }
export interface CDTrait { apiName: string; desc?: string; effects?: { minUnits: number; variables?: Record<string, number> }[] }
interface CDSet { champions?: CDChampion[]; traits?: CDTrait[] }
export interface CDragonFile { sets?: Record<string, CDSet>; setData?: CDSet[] | Record<string, CDSet> }

export interface AbilityText { name: string; desc: string }
export interface TraitText { desc: string; rows: string[] }

const UNKNOWN = '?';

function format(value: number): string {
  const rounded = Math.abs(value) < 1 ? Math.round(value * 100) / 100 : Math.round(value * 10) / 10;
  return String(rounded);
}

/** Replaces @Name@ and @Name*100@ using `lookup`; unknown names become "?". */
function fillVariables(text: string, lookup: (name: string) => string | null): string {
  return text.replace(/@([A-Za-z0-9_.{}]+)(?:\*(\d+(?:\.\d+)?))?@/g, (_, name: string, mult?: string) => {
    const value = lookup(name);
    if (value === null) return UNKNOWN;
    if (!mult) return value;
    return value.split('/').map((v) => format(Number(v) * Number(mult))).join('/');
  });
}

/** Strips Riot markup: icons, keywords, line breaks. */
function stripMarkup(text: string): string {
  return text
    .replace(/%i:[A-Za-z]+%/g, '')
    .replace(/\\n|\r\n|\n|<br\s*\/?>/g, '\n')
    .replace(/<rules>[\s\S]*?<\/rules>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,:;)])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Ability text with per-star values ("200/300/450") where Community Dragon has them. */
export function abilityText(ability: NonNullable<CDChampion['ability']>): AbilityText | null {
  if (!ability.desc) return null;
  const vars = new Map((ability.variables ?? []).filter((v) => v.value).map((v) => [v.name, v.value!]));
  const desc = fillVariables(ability.desc, (name) => {
    const v = vars.get(name);
    if (!v) return null;
    const stars = [v[1], v[2], v[3]].filter((x) => x !== undefined);
    return new Set(stars).size === 1 ? format(stars[0]) : stars.map(format).join('/');
  });
  return { name: ability.name ?? '', desc: stripMarkup(desc) };
}

/** Trait text: the general description plus one line per breakpoint. */
export function traitText(trait: CDTrait): TraitText | null {
  if (!trait.desc) return null;
  const effects = trait.effects ?? [];
  const rows: string[] = [];
  let rowIndex = 0;
  const general = trait.desc.replace(/<row>([\s\S]*?)<\/row>/g, (_, row: string) => {
    const effect = effects[rowIndex++];
    rows.push(stripMarkup(fillVariables(row, (name) => {
      if (!effect) return null;
      if (name === 'MinUnits') return String(effect.minUnits);
      const value = effect.variables?.[name];
      return value === undefined ? null : format(value);
    })));
    return '';
  });
  // Variables in the general part take the first breakpoint's values
  const desc = stripMarkup(fillVariables(general, (name) => {
    const value = effects[0]?.variables?.[name];
    return value === undefined ? null : format(value);
  }));
  return { desc, rows: rows.filter(Boolean) };
}

/** Texts for our champion and trait ids, from whichever set of the file contains them. */
export function setTexts(
  cd: CDragonFile,
  championIds: string[],
  traitIds: string[],
): { abilities: Map<string, AbilityText>; traits: Map<string, TraitText> } {
  const sets = [...Object.values(cd.sets ?? {}), ...Object.values(cd.setData ?? {})];
  const champions = new Set(championIds);
  const traitSet = new Set(traitIds);
  const abilities = new Map<string, AbilityText>();
  const traits = new Map<string, TraitText>();
  for (const set of sets) {
    for (const c of set.champions ?? []) {
      if (!champions.has(c.apiName) || abilities.has(c.apiName) || !c.ability) continue;
      const text = abilityText(c.ability);
      if (text) abilities.set(c.apiName, text);
    }
    for (const t of set.traits ?? []) {
      if (!traitSet.has(t.apiName) || traits.has(t.apiName)) continue;
      const text = traitText(t);
      if (text) traits.set(t.apiName, text);
    }
  }
  return { abilities, traits };
}

/** Fields added to static.json; null until Community Dragon has the set. */
export interface ChampionTexts {
  ability: { name: string; nameEn: string; desc: string; descEn: string; mana?: string; scales?: Scale[]; icon?: string } | null;
  /** How to unlock the champion when it isn't in the shop from the start (written by hand). */
  unlock?: { es: string; en: string } | null;
  /** The rest is only written by hand: role ("Tanque de magia"), base stats and hero augment. */
  role?: { es: string; en: string };
  stats?: ChampionStats;
  heroAugment?: HeroAugment;
}

/** Hero augment; it can turn the champion into another unit with its own role, ability and stats. */
export interface HeroAugment {
  name: string; nameEn: string; desc: string; descEn: string;
  role?: { es: string; en: string };
  ability?: { name: string; nameEn: string; desc: string; descEn: string; mana?: string; scales?: Scale[]; icon?: string };
  stats?: ChampionStats;
}

/** Hand-written hero augment in data/texts.json. */
interface ManualHero {
  name?: string; nameEn?: string; desc?: string; descEn?: string; role?: string; roleEn?: string;
  abilityName?: string; abilityNameEn?: string; abilityDesc?: string; abilityDescEn?: string; mana?: string;
  abilityScales?: string[]; stats?: ChampionStats;
}

const both = (es?: string, en?: string) => ({ es: es!.trim(), en: en?.trim() || es!.trim() });
const numbersOf = (stats?: ChampionStats): ChampionStats | undefined => {
  const kept = Object.fromEntries(Object.entries(stats ?? {}).filter(([, v]) => typeof v === 'number'));
  return Object.keys(kept).length ? kept : undefined;
};

function heroAugmentOf(h: ManualHero | undefined): HeroAugment | undefined {
  if (!h?.name?.trim() || !h.desc?.trim()) return undefined;
  const name = both(h.name, h.nameEn);
  const desc = both(h.desc, h.descEn);
  const hero: HeroAugment = { name: name.es, nameEn: name.en, desc: desc.es, descEn: desc.en };
  if (h.role?.trim()) hero.role = both(h.role, h.roleEn);
  if (h.abilityDesc?.trim()) {
    const an = both(h.abilityName ?? '', h.abilityNameEn);
    const ad = both(h.abilityDesc, h.abilityDescEn);
    hero.ability = { name: an.es, nameEn: an.en, desc: ad.es, descEn: ad.en };
    if (h.mana?.trim()) hero.ability.mana = h.mana.trim();
    const scales = cleanScales(h.abilityScales);
    if (scales) hero.ability.scales = scales;
  }
  const stats = numbersOf(h.stats);
  if (stats) hero.stats = stats;
  return hero;
}

/**
 * What each number group of an ability text ("120/180/270") scales with, in order of appearance:
 * "ap", "ad", "hp", "amp", "as", "armor", "mr", "omnivamp", "crit" or a combination like "ap+ad".
 * "" when it scales with nothing.
 */
export type Scale = string;
const SCALE_PART = /^(ap|ad|hp|amp|as|armor|mr|omnivamp|crit)$/;

/** Keeps only valid tags ("ap", "ad+hp"...); anything else becomes "". */
export function cleanScales(scales: unknown): Scale[] | undefined {
  if (!Array.isArray(scales) || !scales.length) return undefined;
  return scales.map((s) => {
    const parts = String(s).toLowerCase().split('+').map((p) => p.trim());
    return parts.every((p) => SCALE_PART.test(p)) ? parts.join('+') : '';
  });
}

/** Base stats at 1 star. */
export interface ChampionStats { hp?: number; armor?: number; mr?: number; ad?: number; as?: number; range?: number }
export interface TraitTexts { desc: string | null; descEn: string | null; rows: string[]; rowsEn: string[] }

/**
 * Adds ability and trait texts to the static data in place. The English file (~25 MB) is
 * only downloaded when the Spanish one already has texts for this set.
 */
export async function attachTexts(
  out: { champions: Record<string, Partial<ChampionTexts>>; traits: Record<string, Partial<TraitTexts>> },
  cdEs: CDragonFile,
  loadEn: () => Promise<CDragonFile>,
): Promise<{ abilities: number; traits: number }> {
  const championIds = Object.keys(out.champions);
  const traitIds = Object.keys(out.traits);
  const es = setTexts(cdEs, championIds, traitIds);
  const en = es.abilities.size || es.traits.size ? setTexts(await loadEn(), championIds, traitIds) : es;
  for (const id of championIds) {
    const a = es.abilities.get(id);
    const b = en.abilities.get(id) ?? a;
    out.champions[id].ability = a ? { name: a.name, nameEn: b!.name, desc: a.desc, descEn: b!.desc } : null;
  }
  for (const id of traitIds) {
    const a = es.traits.get(id);
    const b = en.traits.get(id) ?? a;
    Object.assign(out.traits[id], { desc: a?.desc ?? null, descEn: b?.desc ?? null, rows: a?.rows ?? [], rowsEn: b?.rows ?? [] });
  }
  return { abilities: es.abilities.size, traits: es.traits.size };
}

/** data/texts.json: texts written by hand, used before Riot's. */
export interface ManualTexts {
  traits?: Record<string, { desc?: string; descEn?: string; rows?: string[]; rowsEn?: string[] }>;
  champions?: Record<string, {
    name?: string; nameEn?: string; desc?: string; descEn?: string; mana?: string; scales?: string[];
    unlock?: string; unlockEn?: string; role?: string; roleEn?: string; stats?: ChampionStats;
    heroAugment?: ManualHero;
  }>;
}

/** Rows like "(2) " without text after the units are template leftovers. */
const filledRows = (rows: string[] | undefined) => (rows ?? []).map((r) => r.trim()).filter((r) => r && !/^\(\d+\)$/.test(r));

/** Applies hand-written texts on top of Riot's. English falls back to the Spanish text. Returns how many were used. */
export function applyManualTexts(
  out: { champions: Record<string, Partial<ChampionTexts>>; traits: Record<string, Partial<TraitTexts>> },
  manual: ManualTexts,
): number {
  let used = 0;
  for (const [id, m] of Object.entries(manual.traits ?? {})) {
    const trait = out.traits[id];
    const rows = filledRows(m.rows);
    if (!trait || (!m.desc?.trim() && !rows.length)) continue;
    const rowsEn = filledRows(m.rowsEn);
    if (m.desc?.trim()) Object.assign(trait, { desc: m.desc.trim(), descEn: m.descEn?.trim() || m.desc.trim() });
    if (rows.length) Object.assign(trait, { rows, rowsEn: rowsEn.length ? rowsEn : rows });
    used++;
  }
  for (const [id, m] of Object.entries(manual.champions ?? {})) {
    const champion = out.champions[id];
    if (!champion) continue;
    if (m.unlock?.trim()) {
      champion.unlock = { es: m.unlock.trim(), en: m.unlockEn?.trim() || m.unlock.trim() };
      used++;
    }
    if (m.role?.trim()) champion.role = both(m.role, m.roleEn);
    const stats = numbersOf(m.stats);
    if (stats) champion.stats = stats;
    const hero = heroAugmentOf(m.heroAugment);
    if (hero) champion.heroAugment = hero;
    if (!m.desc?.trim()) continue;
    const name = m.name?.trim() ?? '';
    champion.ability = { name, nameEn: m.nameEn?.trim() || name, desc: m.desc.trim(), descEn: m.descEn?.trim() || m.desc.trim() };
    if (m.mana?.trim()) champion.ability.mana = m.mana.trim();
    const scales = cleanScales(m.scales);
    if (scales) champion.ability.scales = scales;
    used++;
  }
  return used;
}
