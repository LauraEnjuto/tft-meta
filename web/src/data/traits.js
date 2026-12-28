/**
 * Active traits of a board, like the game shows them.
 * Each champion counts once; the style is the highest breakpoint reached (0 = not active).
 */
export function activeTraits(championIds, staticData)
{
    const counts = new Map()
    for(const id of new Set(championIds))
        for(const trait of staticData.champions[id]?.traits ?? [])
            counts.set(trait, (counts.get(trait) ?? 0) + 1)

    return [...counts.entries()]
        .map(([id, units]) =>
        {
            const breakpoints = staticData.traits[id]?.breakpoints ?? []
            const reached = breakpoints.filter((b) => b.units <= units)
            const next = breakpoints.find((b) => b.units > units)
            return {
                id,
                units,
                style: reached.length ? reached[reached.length - 1].style : 0,
                next: next?.units ?? null
            }
        })
        .sort((a, b) => b.style - a.style || b.units - a.units)
}

/** Share of the smaller team that the other one also has (0..1). */
export function overlap(idsA, idsB)
{
    const setB = new Set(idsB)
    const shared = idsA.filter((id) => setB.has(id)).length
    return shared / Math.max(1, Math.min(idsA.length, idsB.length))
}
