/** Plays invented games with the invented comps, in the same shape as the boards read from the database. */
import type { StaticData } from '../collector/static.ts';
import type { Board, BoardUnit, Mode } from '../analysis/boards.ts';
import type { Random } from './random.ts';
import { activeTraits, itemPool, playable, type DemoComp } from './teams.ts';

const HOUR = 3600_000;
const PLAYERS = 8;
/** Newest share of the games, where the comp shifts apply. */
const RECENT_SHARE = 1 / 3;
/** Share of games where everybody starts with three emblems. */
const EMBLEM_OPENER_SHARE = 0.06;
/** How much luck weighs against the strength of the comp. */
const LUCK = 2.2;

export interface SimulationOptions {
  mode: Mode;
  matches: number;
  /** Start of the first game, ms epoch. */
  start: number;
  hours: number;
}

/** Hidden quality of every item and emblem, so their results differ. */
function itemQuality(data: StaticData, random: Random): Map<string, number> {
  return new Map(Object.keys(data.items).map((id) => [id, random.normal(0.3)]));
}

function starsFor(cost: number, isCarry: boolean, random: Random): number {
  if (cost <= 2) return random.chance(isCarry ? 0.75 : 0.25) ? 3 : 2;
  if (cost === 3) return random.chance(isCarry ? 0.5 : 0.1) ? 3 : 2;
  return random.chance(cost === 4 ? 0.75 : 0.35) ? 2 : 1;
}

export function simulate(comps: DemoComp[], data: StaticData, options: SimulationOptions, random: Random): Board[] {
  const { mode, matches, start, hours } = options;
  const quality = itemQuality(data, random);
  const everyone = playable(data).map((c) => c.id);
  const items = Object.values(data.items).filter((i) => i.icon);
  const emblems = items.filter((i) => i.kind === 'emblem' && i.emblemTrait);
  const special = items.filter((i) => i.kind === 'artifact' || i.kind === 'radiant' || i.kind === 'completed').map((i) => i.id);

  /** Mostly the usual items of the champion, now and then something else. The main carry is the priciest unit with three. */
  const itemsFor = (unit: string, comp: DemoComp): string[] => {
    const count = unit === comp.carry || data.champions[unit].cost < data.champions[comp.carry].cost ? 3 : 2;
    const usual = comp.items[unit] ?? itemPool(data.champions[unit]);
    const chosen = new Set<string>();
    while (chosen.size < count) {
      chosen.add(random.chance(0.12) ? random.pick(special) : random.weighted(usual, (id) => 1 / (1 + usual.indexOf(id))));
    }
    return [...chosen];
  };

  const playBoard = (comp: DemoComp, recent: boolean, opener: boolean) => {
    const level = random.weighted([7, 8, 9, 10], (l) => ({ 7: 15, 8: 50, 9: 30, 10: 5 })[l]!);
    const team = [...comp.core];
    // Players don't always find every unit
    for (let i = 0; i < team.length; i++) {
      const holder = team[i] in comp.items;
      if (!holder && random.chance(0.14)) team[i] = random.pick(everyone);
    }
    if (level === 7) team.splice(team.findLastIndex((id) => !(id in comp.items)), 1);
    if (level >= 9) team.push(random.chance(0.75) ? comp.late[0] : random.pick(everyone));
    if (level === 10) team.push(comp.late[1]);
    const ids = [...new Set(team)];

    const units: BoardUnit[] = ids.map((id) => ({
      id,
      star: starsFor(data.champions[id].cost, id === comp.carry, random),
      items: id === comp.carry || (id in comp.items && random.chance(0.8)) ? itemsFor(id, comp) : [],
    }));
    const emblemCount = opener ? 3 : random.chance(0.2) ? 1 : 0;
    const held = random.sample(emblems, emblemCount);
    held.forEach((emblem) => {
      const free = units.filter((u) => u.items.length < 3 && !data.champions[u.id].traits.includes(emblem.emblemTrait!));
      if (free.length) random.pick(free).items.push(emblem.id);
    });

    const equipped = units.flatMap((u) => u.items);
    const power =
      comp.strength + (recent ? comp.strengthShift : 0) + (level - 8) * 0.9 +
      equipped.reduce((sum, id) => sum + (quality.get(id) ?? 0), 0) + random.normal(LUCK);
    const emblemTraits = equipped.flatMap((id) => data.items[id].emblemTrait ?? []);
    return { level, units, power, traits: activeTraits(ids, emblemTraits, data) };
  };

  const boards: Board[] = [];
  for (let m = 0; m < matches; m++) {
    const recent = m / matches >= 1 - RECENT_SHARE;
    const opener = random.chance(EMBLEM_OPENER_SHARE);
    const teamSize = mode === 'solo' ? 1 : 2;
    const players = Array.from({ length: PLAYERS }, () =>
      playBoard(random.weighted(comps, (c) => c.popularity * (recent ? c.popularityShift : 1)), recent, opener));
    const teams = Array.from({ length: PLAYERS / teamSize }, (_, i) => players.slice(i * teamSize, (i + 1) * teamSize))
      .map((members, group) => ({ members, group, power: members.reduce((sum, p) => sum + p.power, 0) }))
      .sort((a, b) => b.power - a.power);
    teams.forEach(({ members, group }, index) => members.forEach(({ level, units, traits }, i) => boards.push({
      mode,
      matchId: `demo-${mode}-${m}`,
      time: start + (m / matches) * hours * HOUR,
      puuid: `demo-player-${group * teamSize + i}`,
      partnerGroup: mode === 'solo' ? null : group,
      place: index + 1,
      level,
      units,
      traits,
    })));
  }
  return boards;
}
