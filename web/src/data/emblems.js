/**
 * Emblem assistant: which comps do well with the emblems you were given.
 * Based on real boards: how often each comp uses each emblem and how it places with it.
 */
export const MAX_EMBLEMS = 3

/** Games of "same as the comp's other emblems" added to each one, so a lucky handful can't win. */
const PRIOR_GAMES = 60
/** Placement penalty for an emblem the comp never uses (solo scale, halved for Double Up). */
const UNUSED_PENALTY = 1
/** Placements gained per doubling of how often players pick the emblem for this comp. */
const PICK_WEIGHT = 0.3
/** Placement penalty when the carry costs more than 5: you can't plan for it from the first round. */
const LATE_PENALTY = 0.3
/** Used at least this many times more than in other comps: a natural fit. */
const GOOD_FIT = 1.5
const GOOD_FIT_GAMES = 10

const sumGames = (list) => list.reduce((sum, x) => sum + x.games, 0)

/**
 * Comps sorted by expected placement with the chosen emblems: [{ comp, uses, unused, late, place }].
 * Boards with spare emblems are usually already winning, so an emblem is only compared
 * with the other emblems of the same comp, never with the comp's overall average.
 */
export function rankByEmblems(comps, chosen, mode, champions)
{
    const scale = mode === 'solo' ? 1 : 0.5
    const allGames = sumGames(comps)
    const overall = (id) => comps.reduce((sum, c) => sum + (c.emblemUse?.find((e) => e.id === id)?.games ?? 0), 0) / allGames

    return comps
        .map((comp) =>
        {
            const all = comp.emblemUse ?? []
            const usual = all.reduce((sum, e) => sum + e.avgPlace * e.games, 0) / Math.max(1, sumGames(all))
            const uses = all
                .filter((e) => chosen.includes(e.id))
                .map((e) => ({ ...e, lift: (e.games / comp.games) / overall(e.id) }))
                .map((e) => ({ ...e, goodFit: e.lift >= GOOD_FIT && e.games >= GOOD_FIT_GAMES }))
            const unused = chosen.filter((id) => !uses.some((u) => u.id === id))
            const change = uses.reduce((sum, u) =>
                sum + (u.avgPlace - usual) * u.games / (u.games + PRIOR_GAMES)
                - scale * PICK_WEIGHT * Math.max(-2, Math.min(2, Math.log2(u.lift))), 0)
            const late = champions[comp.mainCarry]?.cost > 5
            const place = comp.score + (change + unused.length * UNUSED_PENALTY * scale) / chosen.length + (late ? LATE_PENALTY * scale : 0)
            return { comp, uses, unused, late, place }
        })
        .filter((r) => r.uses.length > 0)
        .sort((a, b) => a.place - b.place)
}

/** Cheap champions (cost 1-2, not locked) with the traits of the chosen emblems: your first buys. */
export function emblemStarters(chosen, staticData, count = 8)
{
    const traits = chosen.map((id) => staticData.items[id]?.emblemTrait).filter(Boolean)
    const shared = (c) => c.traits.filter((t) => traits.includes(t)).length
    return Object.values(staticData.champions)
        .filter((c) => c.cost <= 2 && !c.unlock && shared(c) > 0)
        .sort((a, b) => shared(b) - shared(a) || a.cost - b.cost)
        .slice(0, count)
        .map((c) => c.id)
}
