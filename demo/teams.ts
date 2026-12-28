/**
 * Invents the comps of the demo. Teams come from the traits of the champions and a random seed:
 * no real match, tier list or guide is used.
 */
import type { StaticData } from '../collector/static.ts';
import type { BoardTrait } from '../analysis/boards.ts';
import type { Random } from './random.ts';

type Champion = StaticData['champions'][string];

export interface DemoComp {
  carry: string;
  /** Champion that holds the second set of damage items. */
  support: string;
  tank: string;
  /** Level 8 board. */
  core: string[];
  /** Units added at level 9 and 10. */
  late: string[];
  /** Usual items of the three item holders, best first. */
  items: Record<string, string[]>;
  /** Placement strength; higher is better. */
  strength: number;
  popularity: number;
  /** Change of strength and popularity in the newest games. */
  strengthShift: number;
  popularityShift: number;
}

const TEAM_SIZE = 8;
const MAX_SHARED_UNITS = 4;

const ITEMS = {
  tank: ['WarmogsArmor', 'GargoyleStoneplate', 'DragonsClaw', 'BrambleVest', 'SunfireCape', 'SpiritVisage', 'Crownguard', 'ProtectorsVow', 'SteadfastHeart', 'Evenshroud', 'IonicSpark'],
  fighter: ['TitansResolve', 'Bloodthirster', 'SteraksGage', 'HandOfJustice', 'EdgeOfNight', 'Quicksilver', 'HextechGunblade'],
  magic: ['JeweledGauntlet', 'RabadonsDeathcap', 'BlueBuff', 'SpearOfShojin', 'ArchangelsStaff', 'GiantSlayer', 'NashorsTooth', 'AdaptiveHelm', 'VoidStaff', 'Morellonomicon', 'StrikersFlail'],
  attack: ['InfinityEdge', 'LastWhisper', 'GuinsoosRageblade', 'Deathblade', 'GiantSlayer', 'KrakensFury', 'RedBuff', 'SpearOfShojin', 'StrikersFlail'],
};

export function isTank(champion: Champion): boolean {
  return champion.role?.en.endsWith('Tank') ?? false;
}

/** Items that make sense on a champion, from its role in the game. */
export function itemPool(champion: Champion): string[] {
  const role = champion.role?.en ?? '';
  const damage = role.startsWith('Magic') ? ITEMS.magic : ITEMS.attack;
  const pool = isTank(champion) ? ITEMS.tank : /Fighter|Assassin/.test(role) ? [...ITEMS.fighter, ...damage.slice(0, 4)] : damage;
  return pool.map((name) => `DA_${name}`);
}

/** Champions that can be on a normal board. */
export function playable(data: StaticData): Champion[] {
  return Object.values(data.champions).filter((c) => c.cost >= 1 && c.cost <= 5 && c.traits.length > 0);
}

/** Active traits of a board. Emblems count as one more unit of their trait. */
export function activeTraits(units: string[], emblemTraits: string[], data: StaticData): BoardTrait[] {
  const counts = new Map<string, number>();
  const traits = [...new Set(units)].flatMap((id) => data.champions[id]?.traits ?? []);
  for (const id of [...traits, ...emblemTraits]) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, count]) => {
    const reached = (data.traits[id]?.breakpoints ?? []).filter((b) => b.units <= count);
    return { id, units: count, style: reached.at(-1)?.style ?? 0, tier: new Set(reached.map((b) => b.units)).size };
  });
}

/** How well a team fits together: active traits, enough tanks and a price players can pay. */
function teamScore(team: string[], primary: string, data: StaticData): number {
  const champions = team.map((id) => data.champions[id]);
  const traits = activeTraits(team, [], data).filter((t) => !data.traits[t.id]?.unique);
  // Two-unit prismatic traits would give their name to every comp, so they only count as the main trait
  const value = (t: BoardTrait) => (t.id === primary ? t.style * 3 : t.style === 4 && t.units <= 2 ? -3 : t.style);
  const synergy = traits.reduce((sum, t) => sum + value(t), 0);
  const tanks = champions.filter(isTank).length;
  const cost = champions.reduce((sum, c) => sum + c.cost, 0) / champions.length;
  const expensive = champions.filter((c) => c.cost === 5).length;
  return synergy - Math.abs(tanks - 3.5) * 2 - Math.abs(cost - 2.9) * 2 - Math.max(0, expensive - 1) * 3;
}

/** Improves a random team by swapping one unit at a time. The carry never changes. */
function buildTeam(carry: string, primary: string, pool: Champion[], data: StaticData, random: Random): string[] {
  let team = [carry, ...random.sample(pool.map((c) => c.id).filter((id) => id !== carry), TEAM_SIZE - 1)];
  let score = teamScore(team, primary, data);
  for (let step = 0; step < 3000; step++) {
    const unit = random.pick(pool).id;
    if (team.includes(unit)) continue;
    const next = [...team];
    next[1 + Math.floor(random.next() * (TEAM_SIZE - 1))] = unit;
    const nextScore = teamScore(next, primary, data);
    if (nextScore >= score) [team, score] = [next, nextScore];
  }
  return team;
}

/** Invents `count` comps that are different enough to be listed apart. */
export function inventComps(data: StaticData, count: number, random: Random): DemoComp[] {
  const pool = playable(data);
  const carries = pool.filter((c) => !isTank(c));
  const comps: DemoComp[] = [];
  for (let attempt = 0; comps.length < count && attempt < count * 30; attempt++) {
    const carry = random.pick(carries);
    const primary = random.pick(carry.traits.filter((id) => !data.traits[id]?.unique && data.traits[id]?.breakpoints.length));
    if (!primary || comps.some((c) => c.carry === carry.id)) continue;
    const core = buildTeam(carry.id, primary, pool, data, random);
    if (comps.some((c) => c.core.filter((id) => core.includes(id)).length > MAX_SHARED_UNITS)) continue;

    const byCost = core.filter((id) => id !== carry.id).sort((a, b) => data.champions[b].cost - data.champions[a].cost);
    const tank = byCost.find((id) => isTank(data.champions[id]));
    const support = byCost.find((id) => !isTank(data.champions[id]));
    if (!tank || !support) continue;
    const legendary = pool.filter((c) => c.cost === 5 && !core.includes(c.id)).map((c) => c.id);
    comps.push({
      carry: carry.id,
      support,
      tank,
      core,
      late: random.sample(legendary, 2),
      items: Object.fromEntries([carry.id, support, tank].map((id) => [id, random.sample(itemPool(data.champions[id]), 6)])),
      strength: random.normal(0.75),
      popularity: random.between(0.5, 2.5),
      strengthShift: random.chance(0.25) ? random.pick([-1, 1]) * random.between(0.6, 1) : 0,
      popularityShift: random.chance(0.3) ? random.pick([0.5, 1.9]) : 1,
    });
  }
  return comps;
}
