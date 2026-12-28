/**
 * Static data for the current set (Spanish + English names, costs, icons, recipes,
 * champion traits and trait breakpoints).
 *
 *   npm run static              -> writes web/public/data/static.json + icons
 *   npm run static -- --no-images
 *
 * Sources:
 *  - Data Dragon (Riot): names, cost and images for champions, traits, items and augments.
 *  - Community Dragon: item recipes (DA_Component_* components).
 *  - Our own matches (data/tft.db): each champion's traits and trait breakpoints,
 *    since no public source has them for this set yet.
 */
import { applyManualTexts, attachTexts, type CDragonFile, type ChampionTexts, type TraitTexts } from './descriptions.ts';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadPatches, majorMinor, recordPatch, savePatches } from './patches.ts';
import type { DatabaseSync } from 'node:sqlite';
import { DB_PATH, ROOT } from './config.ts';
import { openDb } from './db.ts';

const DDRAGON = 'https://ddragon.leagueoflegends.com';
const CDRAGON_TFT = 'https://raw.communitydragon.org/latest/cdragon/tft/es_es.json';
export const WEB_PUBLIC = path.join(ROOT, 'web', 'public');

// ---------- Output types ----------

export type ItemKind =
  | 'component' | 'completed' | 'radiant' | 'artifact' | 'emblem'
  | 'unique' | 'consumable' | 'other';

export interface StaticData {
  generatedAt: string;
  ddragonVersion: string;
  setNumber: number | null;
  /** Suffix of in-game team planner codes, e.g. "TFTSet19". */
  setCoreName: string | null;
  champions: Record<string, {
    id: string; name: string; nameEn: string; cost: number; traits: string[]; icon: string; splash: string;
    /** In-game team planner code, null until learnt with npm run planner. */
    plannerCode: number | null;
  } & Partial<ChampionTexts>>;
  traits: Record<string, {
    id: string; name: string; nameEn: string; icon: string; unique: boolean; breakpoints: { units: number; style: number }[];
  } & Partial<TraitTexts>>;
  items: Record<string, { id: string; name: string; nameEn: string; kind: ItemKind; icon: string; recipe: string[] | null; emblemTrait: string | null }>;
  augments: Record<string, { id: string; name: string; nameEn: string; description: string; descriptionEn: string; icon: string }>;
}

interface DDEntry { id: string; name: string; cost?: number; description?: string; image: { full: string; icon?: string } }

// ---------- Utilities ----------

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} al descargar ${url}`);
  return (await res.json()) as T;
}

/** Entries of set N: DA_19_Ahri, DA_Galio19, DA_Bodyguard19_Emblem… */
export function isSetEntry(id: string, set: number): boolean {
  return new RegExp(`(^DA_${set}_|[A-Za-z]${set}(_|$))`).test(id);
}

/** Emblems whose id doesn't name their trait. */
const EMBLEM_TRAITS: Record<string, string> = { TFT_Emblem_CHANGEME: 'DA_Prodigy19' };

export function classifyItem(id: string, hasRecipe: boolean): ItemKind {
  if (/_Component_/.test(id)) return 'component';
  if (/_Emblem$/.test(id) || id in EMBLEM_TRAITS) return 'emblem';
  if (/Radiant$|_Radiant$/.test(id)) return 'radiant';
  if (/_Artifact_|Item_Artifact/.test(id)) return 'artifact';
  if (/_UniqueItem$/.test(id)) return 'unique';
  if (/Consumable|Remover|Reforger|Salvager|Duplicator|LuckyItemChest/.test(id)) return 'consumable';
  if (hasRecipe || /^DA_Tacticians/.test(id)) return 'completed';
  return 'other';
}

// ---------- Inference from matches ----------

interface Board { units: Set<string>; traits: Map<string, { num: number; tier: number; style: number }> }

function loadBoards(db: DatabaseSync, set: number): Board[] {
  const boards = new Map<string, Board>();
  const key = (m: string, p: string) => `${m}|${p}`;
  const units = db.prepare(`
    SELECT u.match_id, u.puuid, u.character_id FROM units u
    JOIN matches m ON m.match_id = u.match_id WHERE m.set_number = ?`).all(set) as Record<string, string>[];
  for (const u of units) {
    const k = key(u.match_id, u.puuid);
    let b = boards.get(k);
    if (!b) boards.set(k, (b = { units: new Set(), traits: new Map() }));
    b.units.add(u.character_id);
  }
  const traits = db.prepare(`
    SELECT t.match_id, t.puuid, t.name, t.num_units, t.tier_current, t.style FROM traits t
    JOIN matches m ON m.match_id = t.match_id WHERE m.set_number = ?`).all(set) as Record<string, string & number>[];
  for (const t of traits) {
    const b = boards.get(key(t.match_id, t.puuid));
    if (b) b.traits.set(t.name, { num: t.num_units, tier: t.tier_current, style: t.style });
  }
  return [...boards.values()];
}

/**
 * A trait belongs to a champion if it shows up (even inactive) on nearly
 * every board with that champion and the champion adds to the trait's
 * num_units. It's an approximation: fix it by hand in data/overrides.json.
 */
export function inferChampionTraits(boards: Board[], minBoards = 5): Map<string, string[]> {
  const seen = new Map<string, number>();
  const together = new Map<string, Map<string, number>>();
  for (const b of boards) {
    for (const c of b.units) {
      seen.set(c, (seen.get(c) ?? 0) + 1);
      let m = together.get(c);
      if (!m) together.set(c, (m = new Map()));
      for (const [t, v] of b.traits) if (v.num > 0) m.set(t, (m.get(t) ?? 0) + 1);
    }
  }
  // 1) candidates: present on >= 99.5 % of the champion's boards
  const cand = new Map<string, Set<string>>();
  for (const [c, n] of seen) {
    if (n < minBoards) continue;
    const s = new Set<string>();
    for (const [t, k] of together.get(c) ?? []) if (k / n >= 0.995) s.add(t);
    cand.set(c, s);
  }
  // 2) confirmed: boards where c is the only candidate for t and t still shows up
  const confirmed = new Map<string, Set<string>>();
  for (const [c, traits] of cand) {
    const s = new Set<string>();
    for (const t of traits) {
      let alone = 0, present = 0;
      for (const b of boards) {
        if (!b.units.has(c)) continue;
        let others = false;
        for (const u of b.units) if (u !== c && cand.get(u)?.has(t)) { others = true; break; }
        if (others) continue;
        alone++;
        if ((b.traits.get(t)?.num ?? 0) > 0) present++;
      }
      if (alone >= 3 && present / alone >= 0.995) s.add(t);
    }
    confirmed.set(c, s);
  }
  // 3) remaining candidates (c always plays with another possible member): accept
  //    them if num_units(t) exceeds what the confirmed members add up to.
  //    Emblems only raise num_units, so they don't break the test.
  for (let pass = 0; pass < 2; pass++) {
    for (const [c, traits] of cand) {
      for (const t of traits) {
        if (confirmed.get(c)!.has(t)) continue;
        let ok = 0, total = 0;
        for (const b of boards) {
          if (!b.units.has(c)) continue;
          let others = 0;
          for (const u of b.units) if (u !== c && confirmed.get(u)?.has(t)) others++;
          total++;
          if ((b.traits.get(t)?.num ?? 0) >= others + 1) ok++;
        }
        if (total && ok / total >= 0.95) confirmed.get(c)!.add(t);
      }
    }
  }
  return new Map([...confirmed].map(([c, s]) => [c, [...s].sort()]));
}

/** Breakpoints: minimum num_units seen for each active trait tier. */
export function inferBreakpoints(boards: Board[]): Map<string, { units: number; style: number }[]> {
  const acc = new Map<string, Map<number, { min: number; styles: Map<number, number> }>>();
  for (const b of boards) {
    for (const [t, v] of b.traits) {
      if (v.tier < 1) continue;
      let m = acc.get(t);
      if (!m) acc.set(t, (m = new Map()));
      let e = m.get(v.tier);
      if (!e) m.set(v.tier, (e = { min: v.num, styles: new Map() }));
      e.min = Math.min(e.min, v.num);
      e.styles.set(v.style, (e.styles.get(v.style) ?? 0) + 1);
    }
  }
  const out = new Map<string, { units: number; style: number }[]>();
  for (const [t, m] of acc) {
    out.set(
      t,
      [...m.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, e]) => ({ units: e.min, style: [...e.styles.entries()].sort((a, b) => b[1] - a[1])[0][0] }))
        // some traits repeat tiers (variants); keep only increasing steps
        .filter((bp, i, arr) => i === 0 || bp.units > arr[i - 1].units),
    );
  }
  return out;
}

// ---------- Images ----------

async function downloadImages(jobs: { url: string; file: string }[], concurrency = 8): Promise<{ ok: number; failed: string[] }> {
  let ok = 0;
  const failed: string[] = [];
  const pending = jobs.filter((j) => !existsSync(j.file));
  let i = 0;
  async function worker() {
    while (i < pending.length) {
      const job = pending[i++];
      try {
        const res = await fetch(job.url);
        if (!res.ok) throw new Error(String(res.status));
        mkdirSync(path.dirname(job.file), { recursive: true });
        writeFileSync(job.file, Buffer.from(await res.arrayBuffer()));
        ok++;
      } catch {
        failed.push(job.url);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return { ok: ok + (jobs.length - pending.length), failed };
}

// ---------- Main ----------

/** Downloads names and icons, infers traits, records the patch and writes static.json. */
export async function buildStatic(options: { images: boolean }): Promise<{ newPatch: boolean }> {

  // Current set: the highest one in our matches
  const db = existsSync(DB_PATH) ? openDb(DB_PATH) : null;
  const setNumber =
    (db?.prepare(`SELECT MAX(set_number) s FROM matches`).get() as { s: number | null } | undefined)?.s ?? null;
  if (!setNumber) console.warn('Aviso: no hay partidas; sin rasgos por campeón ni umbrales. Ejecuta npm run collect.');

  const versions = await getJson<string[]>(`${DDRAGON}/api/versions.json`);
  const ver = versions[0];
  console.log(`Data Dragon ${ver} · set ${setNumber ?? '?'}`);
  const recorded = recordPatch(loadPatches(), ver, new Date(), process.env.PATCH_LABEL);
  if (recorded.isNew) console.log(`Parche nuevo detectado (${majorMinor(ver)}). Ponle nombre con: npm run patch -- <nombre>`);
  savePatches(recorded.patches);

  const dd = async (f: string, locale = 'es_ES') =>
    (await getJson<{ data: Record<string, DDEntry> }>(`${DDRAGON}/cdn/${ver}/data/${locale}/${f}.json`)).data;
  const [ddChamps, ddTraits, ddItems, ddAugs] = await Promise.all([
    dd('tft-champion'), dd('tft-trait'), dd('tft-item'), dd('tft-augments'),
  ]);
  // English names for the language switch on the web
  const [enChamps, enTraits, enItems, enAugs] = await Promise.all([
    dd('tft-champion', 'en_US'), dd('tft-trait', 'en_US'), dd('tft-item', 'en_US'), dd('tft-augments', 'en_US'),
  ]);

  console.log('Descargando recetas de Community Dragon (~25 MB)…');
  const cd = await getJson<{ items: { apiName: string; composition?: string[] }[] } & CDragonFile>(CDRAGON_TFT);
  const recipes = new Map(cd.items.filter((i) => i.composition?.length === 2).map((i) => [i.apiName, i.composition!]));

  const inSet = (id: string) => (setNumber ? isSetEntry(id, setNumber) : true);
  const boards = db && setNumber ? loadBoards(db, setNumber) : [];
  const champTraits = inferChampionTraits(boards);
  const breakpoints = inferBreakpoints(boards);
  console.log(`Inferencia con ${boards.length} tableros.`);

  const img = (group: string, file: string) => `/assets/${group}/${file}`;
  const jobs: { url: string; file: string }[] = [];
  const job = (group: string, file: string) =>
    jobs.push({ url: `${DDRAGON}/cdn/${ver}/img/${group}/${encodeURIComponent(file)}`, file: path.join(WEB_PUBLIC, 'assets', group, file) });

  // Team planner codes learnt from in-game codes (npm run planner)
  const plannerFile = path.join(ROOT, 'data', 'team-planner-codes.json');
  const planner: { setCoreName: string | null; codes: Record<string, number> } = existsSync(plannerFile)
    ? JSON.parse(readFileSync(plannerFile, 'utf8'))
    : { setCoreName: null, codes: {} };

  const out: StaticData = {
    generatedAt: new Date().toISOString(),
    ddragonVersion: ver,
    setNumber,
    setCoreName:
      (db?.prepare(`SELECT set_core_name s FROM matches WHERE set_number = ? LIMIT 1`).get(setNumber) as { s: string } | undefined)?.s ??
      planner.setCoreName ?? null,
    champions: {},
    traits: {},
    items: {},
    augments: {},
  };

  // Manual fixes: data/overrides.json -> { "championTraits": { "DA_Galio19": ["DA_Jazz19", ...] } }
  const overridesFile = path.join(ROOT, 'data', 'overrides.json');
  const overrides: { championTraits?: Record<string, string[]> } = existsSync(overridesFile)
    ? JSON.parse(readFileSync(overridesFile, 'utf8'))
    : {};
  for (const [c, t] of Object.entries(overrides.championTraits ?? {})) champTraits.set(c, t);

  for (const c of Object.values(ddChamps)) {
    if (!inSet(c.id)) continue;
    const icon = c.image.icon ?? c.image.full;
    out.champions[c.id] = {
      id: c.id, name: c.name, nameEn: enChamps[c.id]?.name ?? c.name, cost: c.cost ?? 0, traits: champTraits.get(c.id) ?? [],
      plannerCode: planner.codes[c.id] ?? null,
      icon: img('tft-champion', icon), splash: img('tft-champion', c.image.full),
    };
    job('tft-champion', icon);
    job('tft-champion', c.image.full);
  }
  for (const t of Object.values(ddTraits)) {
    if (!inSet(t.id)) continue;
    out.traits[t.id] = {
      id: t.id, name: t.name, nameEn: enTraits[t.id]?.name ?? t.name, icon: img('tft-trait', t.image.full),
      unique: /_UniqueTrait$/.test(t.id), breakpoints: breakpoints.get(t.id) ?? [],
    };
    job('tft-trait', t.image.full);
  }
  const texts = await attachTexts(out, cd, () => getJson<CDragonFile>(CDRAGON_TFT.replace('es_es', 'en_us')));
  console.log(texts.abilities || texts.traits
    ? `Textos de Community Dragon: ${texts.abilities} habilidades, ${texts.traits} rasgos`
    : 'Community Dragon aún no tiene los textos de habilidades y rasgos de este set.');
  const textsFile = path.join(ROOT, 'data', 'texts.json');
  if (existsSync(textsFile)) console.log(`Textos propios (data/texts.json): ${applyManualTexts(out, JSON.parse(readFileSync(textsFile, 'utf8')))}`);
  // Ability icons saved by hand: web/public/icons/abilities/<champion>.png (and <champion>_hero.png for hero augments)
  const abilityIcons = path.join(WEB_PUBLIC, 'icons', 'abilities');
  let icons = 0;
  for (const [id, champion] of Object.entries(out.champions)) {
    if (champion.ability && existsSync(path.join(abilityIcons, `${id}.png`))) (champion.ability.icon = `icons/abilities/${id}.png`), icons++;
    const hero = champion.heroAugment?.ability;
    if (hero && existsSync(path.join(abilityIcons, `${id}_hero.png`))) (hero.icon = `icons/abilities/${id}_hero.png`), icons++;
  }
  if (icons) console.log(`Iconos de habilidad propios: ${icons}`);
  // Items: everything from the set + generic DA_ ones (components, completed, radiant, artifacts)
  for (const it of Object.values(ddItems)) {
    const generic = !/\d{2}(_|$)/.test(it.id);
    if (!inSet(it.id) && !generic) continue;
    const recipe = recipes.get(it.id) ?? null;
    const kind = classifyItem(it.id, !!recipe);
    // Emblem ids don't always match trait casing (DA_IllBeats19_Emblem -> DA_Illbeats19)
    const base = kind === 'emblem' ? it.id.replace(/_Emblem$/, '').toLowerCase() : null;
    const emblemTrait = EMBLEM_TRAITS[it.id] ?? (base ? (Object.keys(ddTraits).find((t) => t.toLowerCase() === base) ?? null) : null);
    out.items[it.id] = { id: it.id, name: it.name, nameEn: enItems[it.id]?.name ?? it.name, kind, icon: img('tft-item', it.image.full), recipe, emblemTrait };
    job('tft-item', it.image.full);
  }
  for (const a of Object.values(ddAugs)) {
    if (!inSet(a.id) && !/^DA_[A-Z]/.test(a.id)) continue;
    out.augments[a.id] = {
      id: a.id, name: a.name, nameEn: enAugs[a.id]?.name ?? a.name,
      description: (a.description ?? '').replace(/<[^>]+>/g, ''),
      descriptionEn: (enAugs[a.id]?.description ?? '').replace(/<[^>]+>/g, ''),
      icon: img('tft-augment', a.image.full),
    };
    job('tft-augment', a.image.full);
  }

  // Items used in matches but missing from Data Dragon
  if (db && setNumber) {
    const used = db.prepare(`
      SELECT DISTINCT it FROM (SELECT item1 it FROM units UNION SELECT item2 FROM units UNION SELECT item3 FROM units)
      WHERE it IS NOT NULL`).all() as { it: string }[];
    const missing = used.map((r) => r.it).filter((id) => !out.items[id]);
    for (const id of missing) {
      const fallbackName = id.replace(/^DA_|\d+|_/g, ' ').trim();
      const emblemTrait = id.endsWith('_Emblem') ? id.replace(/_Emblem$/, '') : null;
      const trait = emblemTrait ? out.traits[emblemTrait] : undefined;
      out.items[id] = {
        id, kind: classifyItem(id, false), recipe: null, emblemTrait,
        name: trait ? `Emblema de ${trait.name.toLowerCase()}` : fallbackName,
        nameEn: trait ? `${trait.nameEn} Emblem` : fallbackName,
        icon: trait?.icon ?? '',
      };
    }
    if (missing.length) console.warn(`Objetos sin datos en Data Dragon: ${missing.join(', ')}`);
    const champsNoTraits = Object.values(out.champions).filter((c) => !c.traits.length).length;
    console.log(`Campeones sin rasgos inferidos (pocas partidas o no jugables): ${champsNoTraits}/${Object.keys(out.champions).length}`);
  }

  mkdirSync(path.join(WEB_PUBLIC, 'data'), { recursive: true });
  const file = path.join(WEB_PUBLIC, 'data', 'static.json');
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log(
    `static.json: ${Object.keys(out.champions).length} campeones, ${Object.keys(out.traits).length} rasgos, ` +
      `${Object.keys(out.items).length} objetos, ${Object.keys(out.augments).length} aumentos`,
  );

  if (options.images) {
    console.log(`Descargando ${jobs.length} iconos (solo los que falten)…`);
    const r = await downloadImages(jobs);
    console.log(`Iconos: ${r.ok} listos${r.failed.length ? `, ${r.failed.length} fallidos` : ''}`);
    if (r.failed.length) console.warn(r.failed.slice(0, 10).join('\n'));
  }
  db?.close();
  return { newPatch: recorded.isNew };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { 'no-images': { type: 'boolean', default: false } } });
  buildStatic({ images: !values['no-images'] }).catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
