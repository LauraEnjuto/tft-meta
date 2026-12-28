/**
 * Offline analysis test with hand-made boards. npm run test:analysis
 */
import assert from 'node:assert/strict';
import type { StaticData } from '../collector/static.ts';
import type { Board, Mode } from './boards.ts';
import { buildComps } from './comps.ts';
import { pairStats } from './entities.ts';
import { analyzeMode } from './analyze.ts';
import { Agg, tierFor } from './stats.ts';
import { levelOptions } from './stages.ts';
import { compPlan, type PlanFile } from './plans.ts';
import { applyEdit, isLocalRequest, parseEdit } from '../collector/boards.ts';
import { emblemOpener, emblemUse } from './emblems.ts';

// ---- 1. Stats and tiers ----
{
  const agg = new Agg('solo');
  [1, 2, 3, 8].forEach((p) => agg.add(p));
  assert.deepEqual(agg.toStats(), { games: 4, avgPlace: 3.5, topRate: 0.75, winRate: 0.25 });
  assert.equal(tierFor(3.9, 'solo'), 'S');
  assert.equal(tierFor(4.5, 'solo'), 'B');
  assert.equal(tierFor(5.0, 'solo'), 'D');
  assert.equal(tierFor(2.2, 'double_up'), 'S', 'Double Up uses a half-size scale');
  console.log('✓ estadísticas y tiers');
}

// ---- 2. Comps ----
const champ = (cost: number) => ({ name: '', cost, traits: [], icon: '', splash: '' });
const data = {
  champions: { A: champ(1), B: champ(2), C: champ(4), D: champ(5), X: champ(1), Y: champ(2), Z: champ(3), W: champ(4) },
  traits: { Jazz: { name: 'Jazz', unique: false }, Rock: { name: 'Rock', unique: false }, Solo: { name: 'Solo', unique: true } },
  items: { IE: { kind: 'completed' }, JG: { kind: 'completed' }, GS: { kind: 'completed' }, EM: { kind: 'emblem' } },
} as unknown as StaticData;

let seq = 0;
function board(mode: Mode, place: number, units: [string, string[]][], trait: string, extra: Partial<Board> = {}): Board {
  return {
    mode,
    matchId: `M${seq++}`,
    puuid: `P${seq}`,
    partnerGroup: null,
    place,
    level: 8,
    units: units.map(([id, items]) => ({ id, star: 2, items })),
    traits: [
      { id: trait, units: 4, style: 2, tier: 2 },
      { id: 'Solo', units: 1, style: 3, tier: 1 }, // unique trait must never name a comp
    ],
    ...extra,
  };
}
const full = ['IE', 'JG', 'GS'];
// Jazz comp: early boards itemise A (place badly), late boards itemise D (place well)
const jazzEarly = Array.from({ length: 10 }, () => board('solo', 6, [['A', full], ['B', []], ['C', []], ['D', []]], 'Jazz'));
const jazzLate = Array.from({ length: 10 }, () => board('solo', 2, [['A', []], ['B', []], ['C', ['EM']], ['D', full]], 'Jazz'));
const rock = Array.from({ length: 10 }, () => board('solo', 4, [['X', []], ['Y', []], ['Z', []], ['W', full]], 'Rock'));
const noise = [board('solo', 8, [['A', []], ['X', full]], 'Rock')];

{
  const { comps, compOf } = buildComps([...jazzEarly, ...jazzLate, ...rock, ...noise], 'solo', data, 5);
  assert.equal(comps.length, 2, 'same units with different item holder = one comp');
  const jazz = comps.find((c) => c.primaryTrait === 'Jazz')!;
  assert.equal(jazz.games, 20);
  assert.equal(jazz.avgPlace, 4);
  assert.equal(jazz.mainCarry, 'D', 'named after the carry of the boards that did well');
  assert.equal(jazz.id, 'Jazz+D');
  assert.deepEqual(jazz.carries[0].builds[0], { items: ['GS', 'IE', 'JG'], games: 10, avgPlace: 2 });
  assert.deepEqual(jazz.emblems, [{ id: 'EM', games: 10, avgPlace: 2 }]);
  assert.equal(comps[0].score <= comps[1].score, true, 'sorted best first');
  assert.equal(compOf.has(noise[0]), false, 'boards matching no comp are left out');
  console.log('✓ agrupa composiciones aunque cambie quién lleva los objetos');
}

// ---- 3. Double Up pairs and full mode analysis ----
{
  const du: Board[] = [];
  for (let m = 0; m < 6; m++) {
    const a = board('double_up', 1, [['A', []], ['B', []], ['C', []], ['D', full]], 'Jazz', { matchId: `D${m}`, partnerGroup: 1 });
    const b = board('double_up', 1, [['X', []], ['Y', []], ['Z', []], ['W', full]], 'Rock', { matchId: `D${m}`, partnerGroup: 1 });
    du.push(a, b);
  }
  const { compOf } = buildComps(du, 'double_up', data, 5);
  const pairs = pairStats(du, compOf, 3);
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0].comps, ['Jazz+D', 'Rock+W']);
  assert.equal(pairs[0].games, 6, 'one game per team, not per player');
  assert.equal(pairs[0].winRate, 1);

  const result = analyzeMode([...jazzEarly, ...jazzLate, ...rock], 'solo', data);
  assert.equal(result.comps.length, 2);
  assert.ok(result.champions.find((c) => c.id === 'D')!.items.some((i) => i.id === 'IE'));
  assert.ok(result.items.find((i) => i.id === 'EM')!.kind === 'emblem');
  assert.ok(result.traits.find((t) => t.id === 'Jazz')!.levels.length === 1);
  console.log('✓ parejas de Double Up y análisis completo de un modo');
}

// ---- 4. Augment affinity ----
{
  const { linkAugments, compAugments } = await import('./augments.ts');
  const aug = (id: string, name: string, nameEn: string, description: string, descriptionEn: string) =>
    [id, { id, name, nameEn, description, descriptionEn, icon: '' }];
  const affinityData = {
    traits: {
      DA_Jazz19: { name: 'Jazz', nameEn: 'Jazz', unique: false },
      DA_Frontman19: { name: 'Líder', nameEn: 'Frontman', unique: false },
    },
    champions: { DA_Galio19: { name: 'Galio', nameEn: 'Galio' }, DA_Vi19: { name: 'Vi', nameEn: 'Vi' } },
    items: { DA_InfinityEdge: { name: 'Filo infinito', nameEn: 'Infinity Edge', kind: 'completed' } },
    augments: Object.fromEntries([
      aug('DA_19_JazzCrown', 'Corona de jazz', 'Jazz Crown', 'Obtienes 1 Galio.', 'Gain a Galio.'),
      aug('DA_Leader', 'Gran líder', 'Great leader', 'Tu líder gana vida.', 'Your captain gains health.'),
      aug('DA_Vitality', 'Vitalidad', 'Vitality', 'Ganas vida.', 'Gain health.'),
      aug('DA_Edge', 'Al filo', 'On edge', 'Obtienes 1 Filo infinito.', 'Gain an Infinity Edge.'),
    ]),
  } as unknown as StaticData;
  const links = linkAugments(affinityData);
  assert.deepEqual([...links.get('DA_19_JazzCrown')!.traits], ['DA_Jazz19'], 'trait from the augment id');
  assert.ok(!links.has('DA_Leader'), 'a common word in one language only is not a trait mention');
  assert.ok(!links.has('DA_Vitality'), '"Vi" must not match inside "Vitalidad"');
  assert.deepEqual([...links.get('DA_Edge')!.items], ['DA_InfinityEdge']);

  const comp = {
    primaryTrait: 'DA_Jazz19',
    mainCarry: 'DA_Galio19',
    traits: [{ id: 'DA_Jazz19', units: 4, freq: 1 }],
    units: [{ id: 'DA_Galio19', freq: 1 }],
    carries: [{ id: 'DA_Galio19', items: [{ id: 'DA_InfinityEdge' }] }],
  } as never;
  const ranked = compAugments(comp, links);
  assert.deepEqual(ranked.map((a) => a.id), ['DA_19_JazzCrown', 'DA_Edge'], 'trait + carry beats a carry item');
  console.log('✓ aumentos por afinidad (id, nombres en ES y EN, palabras completas)');
}

// ---- 5. Trends ----
{
  const { compTrend, recentCut } = await import('./trends.ts');
  const mk = (time: number, place: number) => ({ mode: 'solo', matchId: `m${time}`, time, puuid: 'p', partnerGroup: null, place, level: 8, units: [], traits: [] }) as never;
  const many = (from: number, n: number, places: number[]) => Array.from({ length: n }, (_, i) => mk(from + i, places[i % places.length]));
  const totals = { before: 1000, recent: 500 };

  // Clearly better lately: 2-4 before, 1-2 now
  const better = [...many(0, 60, [5, 6, 4, 5]), ...many(1000, 40, [2, 3, 2, 1])];
  assert.equal(compTrend(better, 1000, totals, 'solo').direction, 'up', 'big significant improvement');
  // Same distribution on both sides: no arrow
  const same = [...many(0, 60, [1, 8, 4, 5]), ...many(1000, 40, [8, 1, 5, 4])];
  assert.equal(compTrend(same, 1000, totals, 'solo').direction, null, 'noise gives no arrow');
  // Few recent games: no arrow even if the average moved
  const few = [...many(0, 60, [6, 6, 5, 7]), ...many(1000, 5, [1])];
  assert.equal(compTrend(few, 1000, totals, 'solo').direction, null, 'needs 15 games on each side');
  // Barely played before, popular now
  const fresh = [...many(0, 3, [4]), ...many(1000, 40, [4, 3, 5])];
  const t = compTrend(fresh, 1000, totals, 'solo');
  assert.equal(t.direction, 'new');
  assert.equal(t.popularity, 'up');
  assert.equal(recentCut(many(0, 9, [4])), 6, 'cut is the start of the newest third');
  console.log('✓ tendencias: mejora clara, ruido, pocas partidas y composición nueva');
}

// ---- 6. Opener assistant (web/src/data/opener.js) ----
{
  // @ts-ignore plain JS module of the web
  const { fitComp, rankComps, encodeHeld, decodeHeld } = await import('../web/src/data/opener.js');
  const items = {
    BF: { kind: 'component' }, Bow: { kind: 'component' }, Rod: { kind: 'component' }, Vest: { kind: 'component' },
    Deathblade: { kind: 'completed', recipe: ['BF', 'BF'] },
    GiantSlayer: { kind: 'completed', recipe: ['BF', 'Bow'] },
    Rabadon: { kind: 'completed', recipe: ['Rod', 'Rod'] },
    Guinsoo: { kind: 'completed', recipe: ['Rod', 'Bow'] },
  };
  const ad = { id: 'ad', tier: 'B', avgPlace: 4, games: 100, carries: [{ id: 'adc', items: [{ id: 'GiantSlayer', games: 80 }, { id: 'Deathblade', games: 40 }] }] };
  const ap = { id: 'ap', tier: 'S', avgPlace: 3.5, games: 100, carries: [{ id: 'apc', items: [{ id: 'Rabadon', games: 90 }, { id: 'Guinsoo', games: 30 }] }] };

  const fit = fitComp(ad, ['BF', 'Bow'], items);
  assert.equal(fit.built[0].item, 'GiantSlayer', 'builds the wanted item from its components');
  assert.equal(fit.fit, 1, 'the core item uses everything');
  assert.deepEqual(fitComp(ad, ['Vest'], items).unused, ['Vest'], 'unwanted components are unused');
  assert.equal(fitComp(ad, ['GiantSlayer'], items).built[0].fromComponents, false, 'completed items count directly');
  // Two leftover swords can only half-fill one Giant Slayer and one Deathblade... but they make a Deathblade
  assert.equal(fitComp(ad, ['BF', 'BF'], items).built[0].item, 'Deathblade');
  // One sword alone: half of the core item, never more than half
  assert.ok(fitComp(ad, ['BF'], items).fit <= 0.5);

  const ranked = rankComps([ad, ap], ['BF', 'Bow'], items);
  assert.equal(ranked[0].comp.id, 'ad', 'AD items point to the AD comp even if the AP one has a better tier');
  assert.equal(rankComps([ad, ap], ['Rod', 'Rod'], items)[0].comp.id, 'ap');

  const real = { DA_Component_BFSword: {}, DA_Deathblade: {} };
  assert.equal(encodeHeld(['DA_Component_BFSword', 'DA_Deathblade']), 'BFSword.Deathblade');
  assert.deepEqual(decodeHeld('BFSword.Deathblade.Nope', real), ['DA_Component_BFSword', 'DA_Deathblade']);
  console.log('✓ asistente de objetos: recetas, objetos completos, sobrantes y orden');
}


// ---- 7. High levels ----
{
  // Level 9 boards add W
  const low = Array.from({ length: 10 }, () => board('solo', 4, [['A', []], ['B', []]], 'Jazz'));
  const high = Array.from({ length: 10 }, () => board('solo', 2, [['A', []], ['B', []], ['W', []]], 'Jazz', { level: 9 }));
  const options = levelOptions([...low, ...high], 5);
  assert.equal(options[0].level, 9);
  assert.deepEqual(options[0].adds.map((a) => a.id), ['W']);
  assert.equal(options[0].avgPlace, 2);
  console.log('✓ opciones de nivel alto');
}

// ---- 8. Emblems ----
{
  const three = (matchId: string, emblems: number) => Array.from({ length: 8 }, (_, i) =>
    board('solo', i + 1, [['A', i < emblems ? ['EM', 'EM', 'EM'] : ['IE']]], 'Jazz', { matchId }));
  const opener = emblemOpener([...three('opener', 7), ...three('normal', 3)], 'solo', data, 1);
  assert.equal(opener.games, 1, 'only the game where almost everyone has three emblems');
  assert.equal(opener.emblems[0].games, 7, 'one per board, even with three copies');

  const use = emblemUse([board('solo', 2, [['A', ['EM']]], 'Jazz'), board('solo', 4, [['A', ['EM']], ['B', ['IE']]], 'Jazz')], 'solo', data, 2);
  assert.deepEqual(use, [{ id: 'EM', games: 2, avgPlace: 3, holders: ['A'] }]);

  // @ts-ignore plain JS module of the web
  const { rankByEmblems } = await import('../web/src/data/emblems.js');
  const comp = (id: string, emblemUse: object[]) => ({ id, games: 500, avgPlace: 4.2, score: 4.2, emblemUse });
  const order = rankByEmblems([
    comp('lucky', [{ id: 'E1', games: 3, avgPlace: 2 }]),
    comp('proven', [{ id: 'E1', games: 100, avgPlace: 3.4 }, { id: 'E2', games: 50, avgPlace: 3.8 }]),
    // Great with every emblem: these boards were already winning, so it proves nothing about E1
    comp('winning', [{ id: 'E1', games: 10, avgPlace: 2 }, { id: 'E9', games: 300, avgPlace: 2 }]),
    comp('never', []),
  ], ['E1', 'E2'], 'solo', {});
  assert.equal(order[0].comp.id, 'proven');
  assert.equal(order.length, 3, 'evidence wins, comps without data are left out');
  console.log('✓ emblemas: apertura de tres emblemas y uso por composición');
}

// ---- 9. Stage plans and saved boards ----
{
  const plans = { setNumber: 19, plans: [
    { name: 'Other', final: ['X', 'Y'], early: ['X'] },
    { name: 'Same', final: ['A', 'B'], early: ['A'], mid: ['B'], swaps: [{ out: [], in: ['W'] }] },
  ] } as PlanFile;
  const unit = (id: string, freq = 1) => ({ id, freq, avgStar: 2, items: [] });
  const plan = compPlan({ units: [unit('A'), unit('B'), unit('C', 0.4)] }, plans);
  assert.deepEqual(plan, { early: ['A'], mid: ['B'], swaps: [{ out: [], in: ['W'] }] }, 'the most similar plan');
  assert.deepEqual(compPlan({ units: [unit('X'), unit('Y')] }, plans), { early: ['X'], mid: [], swaps: [] });
  assert.equal(compPlan({ units: [unit('W'), unit('Z')] }, plans), null, 'no similar plan, no stages');

  const edit = { key: 'solo/Jazz+D', units: ['DA_A'], stage: 'final', positions: { DA_A: [3, 6] } };
  assert.ok(parseEdit(edit));
  for (const wrong of [
    { key: '__proto__' }, { stage: 'late' }, { positions: { DA_A: [4, 0] } }, { positions: { DA_A: [0, 0], DA_B: [0, 0] } }, { positions: {} },
  ]) assert.equal(parseEdit({ ...edit, ...wrong }), null);
  const saved = applyEdit({}, parseEdit(edit)!);
  assert.deepEqual(saved['solo/Jazz+D'].stages.final, { DA_A: [3, 6] });
  assert.deepEqual(applyEdit(saved, parseEdit({ ...edit, positions: null })!), {}, 'resetting the last stage removes the comp');

  const from = (remoteAddress: string, headers: Record<string, string>) => isLocalRequest({ socket: { remoteAddress }, headers });
  assert.ok(from('::1', { host: 'localhost:5173', origin: 'http://localhost:5173' }));
  assert.ok(!from('192.168.1.20', { host: 'localhost:5173' }), 'another device, even faking the host');
  assert.ok(!from('127.0.0.1', { host: 'abc.trycloudflare.com' }), 'through a tunnel');
  assert.ok(!from('127.0.0.1', { host: 'localhost:5173', 'x-forwarded-for': '1.2.3.4' }), 'through a proxy');
  assert.ok(!from('127.0.0.1', { host: 'localhost:5173', origin: 'https://evil.example' }), 'from another site');
  console.log('✓ planes por fases y editor de tableros solo en este ordenador');
}

console.log('\nTodo OK');
