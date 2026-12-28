import { useEffect, useState } from 'react'
import { DEMO } from './demo.js'

export const MODES = ['solo', 'double_up']

/** Pages that take a path after the mode. "tierlist" is the default page. */
const PAGES = ['comp', 'champions', 'champion', 'items', 'augments', 'traits', 'builder', 'player', 'opener', 'learn']
    .filter((page) => !DEMO || page !== 'player')  // The player search needs the local server

/**
 * Tiny hash router:
 *   #/solo                          -> tier list
 *   #/double_up/comp/<id>           -> comp detail
 *   #/solo/champions                -> champion list (also items, augments, traits)
 *   #/solo/champion/<id>            -> champion detail
 *   #/solo/builder/<id>,<id>,...    -> team builder with a board
 *   #/solo/player/<Name#TAG>        -> player search
 *   #/solo/opener/<Item.Item...>    -> opener assistant
 *   #/solo/learn/<lesson>           -> learn to play
 */
function parse(hash)
{
    const [mode, page, ...rest] = hash.replace(/^#\/?/, '').split('/')
    const known = PAGES.includes(page)
    return {
        mode: MODES.includes(mode) ? mode : 'solo',
        page: known ? page : 'tierlist',
        id: known && rest.length ? decodeURIComponent(rest.join('/')) : null
    }
}

export function routeHref(mode, page = 'tierlist', id = null)
{
    let href = `#/${mode}`
    if(page !== 'tierlist')
        href += `/${page}`
    if(id)
        href += `/${encodeURIComponent(id)}`
    return href
}

export const tierListHref = (mode) => routeHref(mode)
export const compHref = (mode, compId) => routeHref(mode, 'comp', compId)
export const championHref = (mode, championId) => routeHref(mode, 'champion', championId)
export const builderHref = (mode, championIds = []) => routeHref(mode, 'builder', championIds.join(',') || null)

export default function useHashRoute()
{
    const [route, setRoute] = useState(() => parse(window.location.hash))

    useEffect(() =>
    {
        const onChange = () =>
        {
            setRoute(parse(window.location.hash))
            window.scrollTo(0, 0)
        }
        window.addEventListener('hashchange', onChange)
        return () => window.removeEventListener('hashchange', onChange)
    }, [])

    return route
}
