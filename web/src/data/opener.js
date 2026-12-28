/**
 * Opener assistant: which comps make the best use of the items you already have.
 * Each comp wants the top completed items of its carries; the components you hold are
 * combined greedily into those items, and leftovers that fit a wanted recipe count half.
 */

/** Completed items kept per carry. */
const ITEMS_PER_CARRY = 3
/** Credit for a component that is half of a wanted item, relative to completing it. */
const PARTIAL_CREDIT = 0.5
/** Share of an item's credit that depends on how often the comp builds it (the rest is flat). */
const WEIGHT_SHARE = 0.5
/** How much a tier step down costs against item fit (fit goes 0..1). */
const TIER_PENALTY = 0.08
const TIERS = ['S', 'A', 'B', 'C', 'D']

/** Items a comp wants, most important first: [{ item, carry, weight }]. */
export function compWishlist(comp, items)
{
    const wanted = []
    for(const carry of comp.carries ?? [])
    {
        const top = carry.items
            .filter((x) => items[x.id]?.kind === 'completed' && items[x.id].recipe)
            .slice(0, ITEMS_PER_CARRY)
        for(const x of top)
            wanted.push({ item: x.id, carry: carry.id, weight: x.games / Math.max(1, comp.games) })
    }
    return wanted.sort((a, b) => b.weight - a.weight)
}

/**
 * How well a set of components and completed items fits one comp.
 * Returns { fit 0..1, built: [{ item, carry, fromComponents }], partial: [component], unused: [id] }.
 */
export function fitComp(comp, held, items)
{
    const wanted = compWishlist(comp, items)
    const maxWeight = Math.max(1e-6, ...wanted.map((w) => w.weight))
    // Two components' worth, more for the comp's core items
    const worth = (w) => 2 * (1 - WEIGHT_SHARE + WEIGHT_SHARE * w.weight / maxWeight)
    const pool = held.filter((id) => items[id]?.kind === 'component')
    const completed = held.filter((id) => items[id]?.kind !== 'component')
    const built = []
    const taken = new Set()
    let credit = 0

    // Completed items: worth two components when a carry wants them
    const unused = []
    for(const id of completed)
    {
        const i = wanted.findIndex((w, index) => w.item === id && !taken.has(index))
        if(i < 0)
        {
            unused.push(id)
            continue
        }
        taken.add(i)
        built.push({ item: id, carry: wanted[i].carry, fromComponents: false })
        credit += worth(wanted[i])
    }

    // Components: build the most wanted items first
    wanted.forEach((w, index) =>
    {
        if(taken.has(index))
            return
        const [a, b] = items[w.item].recipe
        const ia = pool.indexOf(a)
        if(ia < 0)
            return
        pool.splice(ia, 1)
        const ib = pool.indexOf(b)
        if(ib < 0)
        {
            pool.push(a)
            return
        }
        pool.splice(ib, 1)
        taken.add(index)
        built.push({ item: w.item, carry: w.carry, fromComponents: true })
        credit += worth(w)
    })

    // Leftovers that are half of something still wanted
    // Each wanted item can absorb one leftover (it would need the other half to be built)
    const partial = []
    for(const id of pool)
    {
        let best = -1
        wanted.forEach((w, index) =>
        {
            if(!taken.has(index) && items[w.item].recipe.includes(id) && (best < 0 || worth(w) > worth(wanted[best])))
                best = index
        })
        if(best >= 0)
        {
            taken.add(best)
            partial.push(id)
            credit += PARTIAL_CREDIT * worth(wanted[best]) / 2
        }
        else
            unused.push(id)
    }

    const total = held.filter((id) => items[id]?.kind === 'component').length + 2 * completed.length
    return { fit: total ? credit / total : 0, built, partial, unused }
}

/** Comps sorted by how well they use the held items, with stronger tiers breaking near ties. */
export function rankComps(comps, held, items)
{
    return comps
        .map((comp) => ({ comp, ...fitComp(comp, held, items) }))
        .map((r) => ({ ...r, rank: r.fit - TIER_PENALTY * Math.max(0, TIERS.indexOf(r.comp.tier)) }))
        .sort((a, b) => b.rank - a.rank || a.comp.avgPlace - b.comp.avgPlace)
}

/** URL form: "BFSword.BFSword.RecurveBow" without the set prefix. */
export function encodeHeld(held)
{
    return held.map((id) => id.replace(/^DA_(Component_)?/, '')).join('.')
}

export function decodeHeld(text, items)
{
    if(!text)
        return []
    return text.split('.')
        .map((short) => [`DA_Component_${short}`, `DA_${short}`, short].find((id) => items[id]))
        .filter(Boolean)
}
