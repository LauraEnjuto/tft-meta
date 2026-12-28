/**
 * Offline collector test: fakes the Riot API and checks that the right
 * matches get stored. npm run test:collector
 */
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import type { Config } from './config.ts';
import { openDb, parsePatch, Store, teamPlacements } from './db.ts';
import { RateLimiter, RiotClient, RiotHttpError, type MatchDto } from './riot.ts';
import { run } from './collect.ts';

// ---- 1. Rate limiter with a fake clock ----
{
  let t = 0;
  const lim = new RateLimiter(
    [{ limit: 20, windowMs: 1000 }, { limit: 100, windowMs: 120_000 }],
    { now: () => t, sleep: async (ms) => { t += ms; } },
  );
  for (let i = 0; i < 20; i++) await lim.acquire();
  assert.equal(t, 0, 'first 20 requests do not wait');
  await lim.acquire();
  assert.ok(t >= 1000, '21st request waits for the 1 s window');
  for (let i = 21; i < 100; i++) await lim.acquire();
  const before = t;
  await lim.acquire();
  assert.ok(t >= 120_000 && t > before, '101st request waits for the 120 s window');
  console.log('✓ limitador respeta 20/1s y 100/120s');
}

// ---- 2. Utilities ----
assert.equal(parsePatch('Linux Version 16.24.712.3381 (Dec 01 2026/10:00:00) [PUBLIC] <Releases/16.24>'), '16.24');
assert.equal(parsePatch('Version 16.23.1.2 (x)'), '16.23');
console.log('✓ parche extraído de game_version');

// ---- 3. Collector against a fake API ----
const unit = (id: string, items: string[] = []) => ({ character_id: id, itemNames: items, tier: 2, rarity: 1 });
function fakeMatch(id: string, queue: number, set = 19, pairs = false): MatchDto {
  const participants = Array.from({ length: 8 }, (_, i) => ({
    puuid: `p${i}`,
    placement: i + 1,
    level: 8,
    gold_left: 3,
    last_round: 30,
    partner_group_id: pairs ? [1, 1, 2, 3, 2, 4, 3, 4][i] : undefined,
    augments: ['TFT_Augment_A', 'TFT_Augment_B', 'TFT_Augment_C'],
    traits: [{ name: 'TFT19_Trait', num_units: 4, style: 2, tier_current: 2, tier_total: 3 }],
    units: [unit('TFT19_Carry', ['TFT_Item_A', 'TFT_Item_B', 'TFT_Item_C']), unit('TFT19_Tank')],
  }));
  return {
    metadata: { match_id: id, participants: participants.map((p) => p.puuid) },
    info: {
      game_datetime: Date.now(),
      game_length: 2000,
      game_version: 'Version 16.24.1 <Releases/16.24>',
      queue_id: queue,
      tft_set_number: set,
      participants,
    },
  };
}

/** Last pair replaced by bots, which all share the puuid "BOT". */
function withBots(m: MatchDto): MatchDto {
  m.info.participants.filter((p) => p.placement >= 7).forEach((p) => (p.puuid = 'BOT'));
  return m;
}

const matches: Record<string, MatchDto> = {
  EUW1_1: fakeMatch('EUW1_1', 1100),
  EUW1_2: fakeMatch('EUW1_2', 1160, 19, true),
  EUW1_3: fakeMatch('EUW1_3', 1090), // normal -> skip
  EUW1_4: fakeMatch('EUW1_4', 1100, 18), // old set -> skip
  EUW1_5: fakeMatch('EUW1_5', 1100), // Solo Q of a lobby player -> ignored
  EUW1_6: fakeMatch('EUW1_6', 1160, 19, true), // Double Up of a lobby player -> kept
  EUW1_7: withBots(fakeMatch('EUW1_7', 1160, 19, true)), // bots -> skip
};

let served429 = false;
const calls: string[] = [];
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const fetchFn = async (url: string, init: { headers: Record<string, string> }) => {
  calls.push(url);
  assert.equal(init.headers['X-Riot-Token'], 'TEST');
  const u = new URL(url);
  if (u.pathname.startsWith('/tft/league/v1/')) {
    if (u.searchParams.get('queue') === 'RANKED_TFT_DOUBLE_UP' && u.pathname.endsWith('master')) {
      return json({ status: { message: 'Bad request' } }, 400);
    }
    return json({ entries: [{ puuid: 'pA', leaguePoints: 1500 }, { puuid: 'pB', leaguePoints: 900 }] });
  }
  if (u.pathname.includes('/by-puuid/p')) return json(u.pathname.includes('/by-puuid/pA') || u.pathname.includes('/by-puuid/pB')
    ? ['EUW1_1', 'EUW1_2', 'EUW1_3', 'EUW1_4', 'EUW1_7']
    : ['EUW1_5', 'EUW1_6']);
  const id = u.pathname.split('/').pop()!;
  if (id === 'EUW1_2' && !served429) {
    served429 = true;
    return json({}, 429, { 'Retry-After': '0' });
  }
  return matches[id] ? json(matches[id]) : json({}, 404);
};

const cfg: Config = {
  apiKey: 'TEST',
  platform: 'euw1',
  region: 'europe',
  tiers: ['challenger', 'master'],
  rateLimits: [{ limit: 1000, windowMs: 1000 }],
};
const store = new Store(openDb(':memory:'));
// Pretend we already had a set 19 match so the set 18 one gets skipped
store.saveMatch('euw1', fakeMatch('EUW1_0', 1100));

const origWarn = console.warn;
console.warn = () => {};
const res = await run(cfg, new RiotClient(cfg, { fetchFn }), store, {
  minutes: 1,
  maxMatches: 1000,
  days: 3,
  refreshLadder: true,
});
console.warn = origWarn;

assert.ok(calls.every((c) => c.startsWith('https://euw1.') || c.startsWith('https://europe.')), 'correct routing');
assert.ok(served429, 'a 429 was exercised');
assert.equal(res.saved, 3, 'stores 1 Solo Q + 1 Double Up from the ladder, 1 Double Up from the lobby');
assert.equal(res.skipped, 3, 'skips normal, old set and games with bots');
assert.ok(store.hasMatch('EUW1_7') && !store.db.prepare(`SELECT 1 FROM matches WHERE match_id = 'EUW1_7'`).get(), 'games with bots are marked as skipped');
assert.equal(res.playersChecked, 10, '2 ladder players + 8 from the Double Up lobby');
const lobby = store.db.prepare(`SELECT COUNT(*) n FROM players WHERE tier = 'double_up_lobby'`).get() as { n: number };
assert.equal(lobby.n, 8, 'Double Up lobby players are added');
assert.ok(!store.hasMatch('EUW1_5'), 'Solo Q games of lobby players are neither saved nor marked as skipped');

const modes = store.db.prepare(`SELECT mode, COUNT(*) n FROM matches GROUP BY mode ORDER BY mode`).all();
assert.deepEqual(modes.map((r) => ({ ...r })), [{ mode: 'double_up', n: 2 }, { mode: 'solo', n: 2 }]);

const du = store.db
  .prepare(`SELECT puuid, team_placement FROM participants WHERE match_id = 'EUW1_2' ORDER BY puuid`)
  .all()
  .map((r) => [r.puuid, r.team_placement]);
// groups: 1={p0,p1}->1st, 2={p2,p4}->2nd, 3={p3,p6}->3rd, 4={p5,p7}->4th
assert.deepEqual(du, [['p0', 1], ['p1', 1], ['p2', 2], ['p3', 3], ['p4', 2], ['p5', 4], ['p6', 3], ['p7', 4]]);
assert.equal(teamPlacements(matches.EUW1_1).get('p5'), 6);

const items = store.db.prepare(`SELECT item1, item2, item3 FROM units WHERE match_id='EUW1_1' AND slot=0 LIMIT 1`).get();
assert.deepEqual({ ...items }, { item1: 'TFT_Item_A', item2: 'TFT_Item_B', item3: 'TFT_Item_C' });
const nAug = store.db.prepare(`SELECT COUNT(*) n FROM augments WHERE match_id='EUW1_1'`).get() as { n: number };
assert.equal(nAug.n, 24);

const raw = store.db.prepare(`SELECT raw_gz FROM matches WHERE match_id='EUW1_2'`).get() as { raw_gz: Uint8Array };
assert.equal(JSON.parse(gunzipSync(raw.raw_gz).toString()).metadata.match_id, 'EUW1_2');

// Second run: must not fetch already seen matches again
calls.length = 0;
await run(cfg, new RiotClient(cfg, { fetchFn }), store, { minutes: 1, maxMatches: 1000, days: 3, refreshLadder: false });
assert.ok(!calls.some((c) => /\/matches\/EUW1_[1-467]$/.test(c)), 'does not refetch saved or skipped matches');

console.log('✓ guarda Solo Q y Double Up, descarta normales, sets viejos y partidas con bots');
console.log('✓ puesto por pareja en Double Up, objetos, aumentos y JSON comprimido');
console.log('✓ reintenta tras 429 y no repite partidas ya guardadas');
console.log('✓ añade a los jugadores de las partidas de Double Up y solo guarda su Double Up');

// ---- 4. Static data: trait and breakpoint inference ----
{
  const { inferChampionTraits, inferBreakpoints, isSetEntry, classifyItem } = await import('./static.ts');
  // A and B are "Jazz"; C is "Rock". A always plays next to C, so Rock shows up
  // on every A board: the contribution test must reject it.
  const mk = (units: string[], traits: Record<string, [number, number]>) => ({
    units: new Set(units),
    traits: new Map(Object.entries(traits).map(([t, [num, tier]]) => [t, { num, tier, style: tier }])),
  });
  const boards = [
    ...Array.from({ length: 10 }, () => mk(['A', 'C'], { Jazz: [1, 0], Rock: [1, 0] })),
    ...Array.from({ length: 10 }, () => mk(['A', 'B', 'C'], { Jazz: [2, 1], Rock: [1, 0] })),
    ...Array.from({ length: 10 }, () => mk(['B'], { Jazz: [1, 0] })),
    ...Array.from({ length: 10 }, () => mk(['C'], { Rock: [1, 0] })),
  ];
  const ct = inferChampionTraits(boards);
  assert.deepEqual(ct.get('A'), ['Jazz'], 'A is not Rock even though Rock is on all its boards');
  assert.deepEqual(ct.get('B'), ['Jazz']);
  assert.deepEqual(ct.get('C'), ['Rock'], 'C is Rock');
  const bp = inferBreakpoints([mk(['A'], { Jazz: [2, 1] }), mk(['A'], { Jazz: [3, 1] }), mk(['A'], { Jazz: [4, 2] })]);
  assert.deepEqual(bp.get('Jazz')?.map((b) => b.units), [2, 4]);
  assert.ok(isSetEntry('DA_19_Ahri', 19) && isSetEntry('DA_Galio19', 19) && isSetEntry('DA_Bodyguard19_Emblem', 19));
  assert.ok(!isSetEntry('DA_Gromp18_AP', 19) && !isSetEntry('DA_InfinityEdge', 19));
  assert.equal(classifyItem('DA_Component_BFSword', false), 'component');
  assert.equal(classifyItem('DA_InfinityEdgeRadiant', false), 'radiant');
  assert.equal(classifyItem('DA_Arcanist19_Emblem', false), 'emblem');
  assert.equal(classifyItem('TFT_Emblem_CHANGEME', false), 'emblem', 'Prodigy emblem');
  assert.equal(classifyItem('DA_InfinityEdge', true), 'completed');
  console.log('✓ deducción de rasgos por campeón y umbrales; filtro de set y tipos de objeto');
}

// ---- 5. Team planner codes ----
{
  const { decodeTeamCode, encodeTeamCode, learnCodes } = await import('./planner.ts');
  const example = '0241044441642743442d40141d431000TFTSet19';
  const decoded = decodeTeamCode(example);
  assert.equal(decoded.setCoreName, 'TFTSet19');
  assert.deepEqual(decoded.codes, [0x410, 0x444, 0x416, 0x427, 0x434, 0x42d, 0x401, 0x41d, 0x431]);
  assert.equal(encodeTeamCode(decoded.codes, 'TFTSet19'), example, 'encode(decode(x)) === x');
  assert.throws(() => decodeTeamCode('hola'));

  const champs = { DA_Galio19: { id: 'DA_Galio19', name: 'Galio', nameEn: 'Galio' }, DA_Bard19: { id: 'DA_Bard19', name: 'Bardo', nameEn: 'Bard' } };
  const data = { champions: champs } as never;
  const learnt = learnCodes(encodeTeamCode([0x405, 0x40a], 'TFTSet19'), ['Galio', 'bard'], data, { setCoreName: null, codes: {} });
  assert.deepEqual(learnt, { setCoreName: 'TFTSet19', codes: { DA_Galio19: 0x405, DA_Bard19: 0x40a } }, 'order and ES/EN names');
  assert.throws(() => learnCodes(encodeTeamCode([0x405], 'TFTSet19'), ['Galio', 'Bardo'], data, learnt), /campeones/);
  assert.throws(() => learnCodes(encodeTeamCode([0x40a], 'TFTSet19'), ['Galio'], data, learnt), /ya era/);
  assert.equal(learnCodes(encodeTeamCode([0x405], 'TFTSet19'), ['DA_Galio19'], data, learnt).codes.DA_Galio19, 0x405, 'ids work too');
  console.log('✓ códigos del planificador de equipos (formato, orden y nombres ES/EN)');
}

// ---- 6. Patches, player order and update errors ----
{
  const { recordPatch, analysisWindow, majorMinor, startPatch } = await import('./patches.ts');
  const { classifyError } = await import('./update.ts');
  const { RiotHttpError } = await import('./riot.ts');
  const t0 = new Date('2026-12-01T10:00:00Z');
  const t1 = new Date('2026-12-15T10:00:00Z');

  assert.equal(majorMinor('16.24.1'), '16.24');
  let r = recordPatch([], '16.24.1', t0, '19.1b');
  assert.deepEqual(r.patches, [{ version: '16.24', firstSeen: null, label: '19.1b' }], 'first patch keeps the .env label');
  assert.equal(r.isNew, false);
  r = recordPatch(r.patches, '16.24.3', t1);
  assert.equal(r.patches.length, 1, 'a hotfix is not a new patch');
  r = recordPatch(r.patches, '17.1.1', t1);
  assert.equal(r.isNew, true);
  assert.deepEqual(r.patches[1], { version: '17.1', firstSeen: t1.toISOString(), label: null });

  assert.deepEqual(analysisWindow(r.patches, () => 500, 300), { since: t1.getTime(), mixed: false }, 'enough games: new patch only');
  assert.deepEqual(analysisWindow(r.patches, () => 20, 300), { since: 0, mixed: true }, 'few games: include the previous patch');
  assert.deepEqual(analysisWindow(r.patches.slice(0, 1), () => 0, 300), { since: 0, mixed: false });
  const manual = startPatch(r.patches.slice(0, 1), '19.2', t1.toISOString());
  assert.equal(recordPatch(manual, '16.24.1', t1).patches, manual, 'manual patch waits for Data Dragon');
  const adopted = recordPatch(manual, '16.25.1', new Date(t1.getTime() + 2 * 86400e3));
  assert.equal(adopted.isNew, false);
  assert.deepEqual(adopted.patches.at(-1), { version: '16.25', firstSeen: t1.toISOString(), label: '19.2' }, 'late version joins the manual patch');
  assert.equal(recordPatch(manual, '16.25.1', new Date(t1.getTime() + 20 * 86400e3)).isNew, true, 'much later it is another patch');

  assert.equal(classifyError(new RiotHttpError(401, 'u', '')), 'key_expired');
  assert.equal(classifyError(new RiotHttpError(403, 'u', '')), 'key_expired');
  assert.equal(classifyError(new RiotHttpError(503, 'u', '')), 'riot');
  assert.equal(classifyError(new Error('Falta RIOT_API_KEY')), 'key_expired');

  // Ladder players come before Double Up lobby players, even if those were never checked
  const s2 = new Store(openDb(':memory:'));
  s2.upsertPlayers('euw1', 'master', 'RANKED_TFT', [{ puuid: 'ladder', leaguePoints: 10 }]);
  s2.markChecked('ladder', 1000);
  s2.addLobbyPlayers('euw1', ['lobby']);
  assert.deepEqual(s2.playersToCheck('euw1', 0, Date.now(), 10).map((p) => p.puuid), ['ladder', 'lobby'], 'ladder first');
  console.log('✓ parches por versión de Data Dragon, orden de jugadores y clave caducada');
}

// ---- 7. Player search ----
{
  const { parseRiotId, toGame, errorResponse } = await import('./player.ts');
  assert.deepEqual(parseRiotId(' Señor Pepe #EUW '), { gameName: 'Señor Pepe', tagLine: 'EUW' });
  assert.equal(parseRiotId('sin etiqueta'), null);
  assert.equal(parseRiotId('a#b#c'), null);

  const dto = {
    metadata: { match_id: 'EUW1_9', participants: ['me', 'x'] },
    info: {
      game_datetime: 1, game_length: 1, game_version: '', queue_id: 1160, tft_set_number: 19,
      participants: [
        { puuid: 'me', placement: 3, level: 8, gold_left: 0, last_round: 30,
          traits: [{ name: 'A', num_units: 2, style: 1, tier_current: 1, tier_total: 3 }, { name: 'B', num_units: 1, style: 0, tier_current: 0, tier_total: 3 }],
          units: [{ character_id: 'U1', tier: 2, rarity: 1, itemNames: ['I1'] }] },
      ],
    },
  } as never;
  const game = toGame(dto, 'me')!;
  assert.equal(game.mode, 'double_up');
  assert.equal(game.place, 2, 'Double Up place is the pair placement');
  assert.deepEqual(game.traits.map((t) => t.id), ['A'], 'only active traits');
  assert.equal(toGame(dto, 'nobody'), null);

  assert.deepEqual(errorResponse(new RiotHttpError(404, 'u', '')), { status: 404, error: 'not_found' });
  assert.deepEqual(errorResponse(new RiotHttpError(429, 'u', '')), { status: 503, error: 'busy' });
  assert.deepEqual(errorResponse(new RiotHttpError(403, 'u', '')), { status: 503, error: 'key_expired' });

  // The collector keeps 20% of each window free
  let now = 0;
  const limiter = new RateLimiter([{ limit: 10, windowMs: 1000 }], { now: () => now, sleep: async (ms) => { now += ms; } }, 0.8);
  for (let i = 0; i < 9; i++) await limiter.acquire();
  assert.ok(now >= 1000, 'the 9th request waits: only 8 of 10 are used');
  console.log('✓ buscador: Riot ID, partida desde su punto de vista, errores y cupo reservado');
}

// ---- 8. Ability and trait texts ----
{
  const { abilityText, traitText, setTexts } = await import('./descriptions.ts');
  const ability = abilityText({
    name: 'Golpe',
    desc: 'Inflige @Damage@ %i:scaleAP% de daño y @Ratio*100@% más. Escudo de @ShieldCalc@.<br><rules>Regla oculta</rules>',
    variables: [{ name: 'Damage', value: [0, 100, 150, 225, 0, 0, 0] }, { name: 'Ratio', value: [0, 0.2, 0.2, 0.2, 0, 0, 0] }],
  })!;
  assert.equal(ability.desc, 'Inflige 100/150/225 de daño y 20% más. Escudo de ?.', 'per-star values, multipliers, unknowns and markup');

  const trait = traitText({
    apiName: 'T', desc: 'Base @Bonus@.<br><row>(@MinUnits@) Uno @Bonus@.</row><br><row>(@MinUnits@) Dos @Hash@.</row>',
    effects: [{ minUnits: 2, variables: { Bonus: 10 } }, { minUnits: 4, variables: { Bonus: 25 } }],
  })!;
  assert.equal(trait.desc, 'Base 10.');
  assert.deepEqual(trait.rows, ['(2) Uno 10.', '(4) Dos ?.']);

  const found = setTexts({ sets: { '19': { champions: [{ apiName: 'C', ability: { name: 'A', desc: 'x' } }], traits: [] } } }, ['C', 'D'], []);
  assert.equal(found.abilities.size, 1, 'only our ids, from any set of the file');
  // Hand-written texts win; empty template rows are ignored; English falls back to Spanish
  const { applyManualTexts } = await import('./descriptions.ts');
  const out = {
    champions: { C: { ability: null } } as Record<string, any>,
    traits: { T: { desc: 'Riot', descEn: 'Riot', rows: [], rowsEn: [] }, U: { desc: null, descEn: null, rows: [], rowsEn: [] } } as Record<string, any>,
  };
  const used = applyManualTexts(out, {
    traits: { T: { desc: 'Mío', rows: ['(2) Uno', '(4) '] }, U: { desc: '', rows: ['(2) '] }, Missing: { desc: 'x' } },
    champions: {
      C: {
        name: 'Golpe', desc: 'Pega fuerte', mana: '30/90', scales: ['AD', 'ap+ad', 'nope', 'amp+crit'], role: 'Tanque de magia',
        stats: { hp: 700, range: 1 }, heroAugment: { name: 'Héroe', desc: 'Obtienes 1 C.', role: 'Luchador', abilityName: 'Gira', abilityDesc: 'Da vueltas', mana: '0/30', stats: { ad: 20 } },
      },
    },
  });
  assert.equal(used, 2);
  assert.deepEqual(out.traits.T, { desc: 'Mío', descEn: 'Mío', rows: ['(2) Uno'], rowsEn: ['(2) Uno'] });
  assert.equal(out.traits.U.desc, null, 'an empty template entry changes nothing');
  assert.equal(out.champions.C.ability.nameEn, 'Golpe');
  assert.equal(out.champions.C.ability.mana, '30/90');
  assert.deepEqual(out.champions.C.ability.scales, ['ad', 'ap+ad', '', 'amp+crit'], 'scales are lower case; unknown tags are dropped');
  assert.deepEqual(out.champions.C.role, { es: 'Tanque de magia', en: 'Tanque de magia' });
  assert.deepEqual(out.champions.C.stats, { hp: 700, range: 1 });
  assert.equal(out.champions.C.heroAugment.descEn, 'Obtienes 1 C.', 'English falls back to Spanish');
  assert.deepEqual(out.champions.C.heroAugment.ability, { name: 'Gira', nameEn: 'Gira', desc: 'Da vueltas', descEn: 'Da vueltas', mana: '0/30' });
  assert.deepEqual(out.champions.C.heroAugment.stats, { ad: 20 });
  console.log('✓ textos de habilidades y rasgos: valores por estrella, niveles, desconocidos y textos propios');
}

console.log('\nTodo OK');
