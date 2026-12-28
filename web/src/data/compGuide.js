/**
 * Guide-style facts about a comp, derived from final boards.
 * Riot only gives the final board: no positions and no early game. The early game comes from the
 * comp's written plan (analysis/plans.ts); the rest is inferred from the units and items.
 */

const TANK_ITEMS = new Set([
    'DA_AdaptiveHelm', 'DA_BrambleVest', 'DA_DragonsClaw', 'DA_Evenshroud', 'DA_GargoyleStoneplate',
    'DA_ProtectorsVow', 'DA_SpiritVisage', 'DA_SteadfastHeart', 'DA_SunfireCape', 'DA_WarmogsArmor'
])
const FIGHTER_ITEMS = new Set([
    'DA_Bloodthirster', 'DA_SteraksGage', 'DA_TitansResolve', 'DA_HandOfJustice', 'DA_EdgeOfNight', 'DA_HextechGunblade'
])
const NEUTRAL_ITEMS = new Set(['DA_ThiefsGloves', 'DA_Quicksilver', 'DA_Crownguard'])

const ROWS = 4
const COLUMNS = 7
/** Fill order per row: front rows from the centre, back row from the corners. */
const FILL_ORDER = {
    0: [3, 2, 4, 1, 5, 0, 6],
    1: [3, 2, 4, 1, 5, 0, 6],
    2: [3, 2, 4, 1, 5, 0, 6],
    3: [6, 0, 5, 1, 4, 2, 3]
}
const ROLE_ROW = { tank: 0, fighter: 1, flex: 1, carry: 3 }

const cost = (staticData, id) => staticData.champions[id]?.cost ?? 0

/** Reroll when 2+ cheap units (cost 1-3) usually end at 3 stars. Level rounded to 7, 8 or 9. */
export function playstyle(comp, staticData)
{
    const threeStars = comp.units
        .filter((u) => u.avgStar >= 2.5 && cost(staticData, u.id) <= 3)
        .map((u) => u.id)
    return {
        reroll: threeStars.length >= 2,
        threeStars,
        level: Math.min(9, Math.max(7, Math.round(comp.avgLevel)))
    }
}

/** Level to stay at while looking for the 3-star units: higher when they cost more. */
export function rerollLevel(style, staticData)
{
    return Math.min(7, 4 + Math.max(...style.threeStars.map((id) => cost(staticData, id)), 2))
}

/**
 * Easiest comps among the best tiers of the current list: few locked champions, few 5-costs,
 * a carry that isn't one of them, and enough games to trust the numbers. Easiest first.
 */
export function beginnerComps(modeData, staticData, count = 3)
{
    const core = (comp) => comp.units.filter((u) => u.freq >= 0.45).map((u) => staticData.champions[u.id])
    const difficulty = (comp) =>
        core(comp).filter((c) => c?.unlock).length * 2 +
        core(comp).filter((c) => c?.cost >= 5).length +
        (cost(staticData, comp.mainCarry) >= 5 ? 2 : 0)
    const pool = []
    // Go down the tiers only while there aren't enough comps to choose from
    for(const tier of ['S', 'A', 'B', 'C'])
    {
        if(pool.length >= count)
            break
        pool.push(...modeData.comps.filter((c) => c.tier === tier && c.games >= modeData.minGames * 2))
    }
    return pool.sort((a, b) => difficulty(a) - difficulty(b) || a.avgPlace - b.avgPlace).slice(0, count)
}

/** Stage 2 board: from the comp's plan, else cheap champions of the comp or sharing its traits. */
export function earlyUnits(comp, units, staticData, count = 4)
{
    if(comp.plan?.early.length)
        return comp.plan.early
    const early = (c) => c && c.cost <= 2 && !c.unlock
    const own = units.map((u) => staticData.champions[u.id]).filter(early)
    const traits = comp.traits.filter((t) => t.style > 0 && t.freq >= 0.5).map((t) => t.id)
    const shared = (c) => c.traits.filter((t) => traits.includes(t)).length
    const similar = Object.values(staticData.champions)
        .filter((c) => early(c) && shared(c) > 0 && !own.includes(c))
        .sort((a, b) => shared(b) - shared(a) || a.cost - b.cost)
    return [...own, ...similar].slice(0, count).map((c) => c.id)
}

/** The main carry's most used items that can be built from components. */
export function carryItems(comp, staticData, count = 3)
{
    const carry = comp.carries.find((c) => c.id === comp.mainCarry)
    return (carry?.items ?? [])
        .map((i) => i.id)
        .filter((id) => staticData.items[id]?.recipe && !NEUTRAL_ITEMS.has(id))
        .slice(0, count)
}

/** Units to start with: the early team of the plan, else the cheapest of the comp. */
export function starterUnits(comp, staticData, count = 5)
{
    if(comp.plan?.early.length)
        return comp.plan.early.map((id) => ({ id }))
    return [...comp.units]
        .sort((a, b) => cost(staticData, a.id) - cost(staticData, b.id) || b.freq - a.freq)
        .slice(0, count)
}

/** Most used items across the comp's carries, main carry first. */
export function itemPriority(comp, count = 4)
{
    const games = new Map()
    for(const carry of comp.carries)
    {
        const weight = carry.id === comp.mainCarry ? 1.5 : 1
        for(const item of carry.items)
            games.set(item.id, (games.get(item.id) ?? 0) + item.games * weight)
    }
    return [...games.entries()]
        .filter(([id]) => !NEUTRAL_ITEMS.has(id))
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([id]) => id)
}

/** tank / fighter / carry from the unit's items in this comp, else its usual items overall. */
export function roleOf(unit, modeData)
{
    let items = unit.items
    if(!items.length)
        items = (modeData.champions.find((c) => c.id === unit.id)?.items ?? []).slice(0, 3).map((i) => i.id)

    const score = { tank: 0, fighter: 0, carry: 0 }
    for(const id of items)
    {
        if(TANK_ITEMS.has(id)) score.tank++
        else if(FIGHTER_ITEMS.has(id)) score.fighter++
        else if(!NEUTRAL_ITEMS.has(id)) score.carry++
    }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]
    return best[1] > 0 ? best[0] : 'flex'
}

/** First free hex for a role, trying the nearby rows when its row is full. `taken` holds "row.col". */
export function freeSpot(taken, role)
{
    const row = ROLE_ROW[role] ?? 1
    for(const r of [row, row + 1, row - 1, row + 2, row - 2, row + 3, row - 3].filter((r) => r >= 0 && r < ROWS))
    {
        const col = FILL_ORDER[r].find((c) => !taken.has(`${r}.${c}`))
        if(col !== undefined)
            return { row: r, col }
    }
    return null
}

/**
 * Suggested board. `spots` are the positions saved by hand, { id: [row, col] }.
 * The rest go by role: tanks in front, fighters behind them, carries in the back row (main carry in a corner).
 */
export function suggestedPositions(units, comp, modeData, spots = {})
{
    const order = ['tank', 'fighter', 'flex', 'carry']
    const withRoles = units
        .map((u) => ({ unit: u, role: roleOf(u, modeData) }))
        .sort((a, b) =>
            order.indexOf(a.role) - order.indexOf(b.role) ||
            (b.unit.id === comp.mainCarry) - (a.unit.id === comp.mainCarry))

    const taken = new Set()
    const placed = []
    const place = (entry, spot) =>
    {
        taken.add(`${spot.row}.${spot.col}`)
        placed.push({ ...entry, ...spot })
    }
    const pending = withRoles.filter((entry) =>
    {
        const [row, col] = spots[entry.unit.id] ?? []
        if(row === undefined || taken.has(`${row}.${col}`))
            return true
        place(entry, { row, col })
        return false
    })
    for(const entry of pending)
    {
        const spot = freeSpot(taken, entry.role)
        if(spot)
            place(entry, spot)
    }
    return placed
}

export const BOARD_SIZE = { rows: ROWS, columns: COLUMNS }
