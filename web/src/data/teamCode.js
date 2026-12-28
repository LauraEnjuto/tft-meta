/**
 * In-game team planner code: "02" + 10 slots of 3 hex digits + set name.
 * Same format as collector/planner.ts.
 */
export const MAX_TEAM_SIZE = 10
const MIN_TEAM_SIZE = 8

/** Champions shown for a comp: the common ones, at least 8, cheapest first. */
export function compBoardUnits(comp, staticData)
{
    return [...comp.units]
        .sort((a, b) => b.freq - a.freq)
        .filter((u, i) => u.freq >= 0.45 || i < MIN_TEAM_SIZE)
        .slice(0, MAX_TEAM_SIZE)
        .sort((a, b) => (staticData.champions[a.id]?.cost ?? 0) - (staticData.champions[b.id]?.cost ?? 0))
}

/** Team code for a list of champion ids, or null when a champion's code is still unknown. */
export function teamCodeFor(championIds, staticData)
{
    if(!staticData.setCoreName || !championIds.length)
        return null
    const codes = championIds.slice(0, MAX_TEAM_SIZE).map((id) => staticData.champions[id]?.plannerCode)
    if(codes.some((code) => !code))
        return null

    const slots = codes.map((code) => code.toString(16).padStart(3, '0'))
    while(slots.length < MAX_TEAM_SIZE)
        slots.push('000')
    return `02${slots.join('')}${staticData.setCoreName}`
}

export function compTeamCode(comp, staticData)
{
    return teamCodeFor(compBoardUnits(comp, staticData).map((u) => u.id), staticData)
}
