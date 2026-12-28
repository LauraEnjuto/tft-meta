import { useEffect, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref, routeHref } from '../data/useHashRoute.js'
import { compName, decimal, placeClass, timeAgo } from '../data/format.js'
import { overlap } from '../data/traits.js'
import { ChampionIcon, TraitBadge } from '../components/Icons.jsx'

/** Share of a board's units that must be in a comp to call it that comp. */
const MIN_COMP_OVERLAP = 0.6
const RECENT_KEY = 'recentPlayers'

/** Best matching comp of the tier list for a game's board, or null. */
function matchComp(game, modes)
{
    const comps = modes[game.mode]?.comps ?? []
    const ids = game.units.map((u) => u.id)
    let best = null
    let bestScore = MIN_COMP_OVERLAP
    for(const comp of comps)
    {
        const score = overlap(ids, comp.units.map((u) => u.id))
        if(score >= bestScore)
        {
            best = comp
            bestScore = score
        }
    }
    return best
}

function loadRecent()
{
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? [] }
    catch { return [] }
}

function rememberPlayer(riotId)
{
    const list = [riotId, ...loadRecent().filter((x) => x.toLowerCase() !== riotId.toLowerCase())].slice(0, 6)
    localStorage.setItem(RECENT_KEY, JSON.stringify(list))
}

/** Fetches a player from the local API. Returns { status: 'idle'|'loading'|'ok'|'error', player, error }. */
function usePlayer(riotId)
{
    const [state, setState] = useState({ status: 'idle' })

    useEffect(() =>
    {
        if(!riotId)
            return
        let alive = true
        setState({ status: 'loading' })
        fetch(`/api/player?id=${encodeURIComponent(riotId)}`)
            .then(async (res) =>
            {
                const body = await res.json().catch(() => ({ error: 'no_api' }))
                if(!alive) return
                if(res.ok)
                {
                    rememberPlayer(`${body.gameName}#${body.tagLine}`)
                    setState({ status: 'ok', player: body })
                }
                else
                    setState({ status: 'error', error: body.error ?? 'other' })
            })
            .catch(() => alive && setState({ status: 'error', error: 'no_api' }))
        return () => { alive = false }
    }, [riotId])

    return state
}

/** One game: placement, mode, board with items, traits and the tier list comp it matches. */
function GameRow({ game, modes })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const comp = game.mode === 'other' ? null : matchComp(game, modes)
    const mode = game.mode === 'other' ? 'solo' : game.mode
    const traits = game.traits.slice(0, 6)

    return (
        <div className="card player-game">
            <div className={`player-place ${placeClass(game.place, mode)}`}>
                <strong>{game.place}º</strong>
                <span>{game.mode === 'other' ? t('playerOtherQueue') : i18n.modeLabel(game.mode)}</span>
                <span className="muted">{timeAgo(new Date(game.date).toISOString(), i18n)}</span>
            </div>
            <div className="player-board">
                <div className="player-meta">
                    {comp
                        ? <a href={compHref(game.mode, comp.id)}>{compName(comp, staticData, i18n)}</a>
                        : <span className="muted">{t('playerNoComp')}</span>
                    }
                    <span className="muted">{t('playerLevel', { level: game.level })}</span>
                </div>
                <div className="player-traits">
                    {traits.map((trait) => <TraitBadge key={trait.id} id={trait.id} style={trait.style} units={trait.units} />)}
                </div>
                <div className="player-units">
                    {game.units.map((unit, i) =>
                        <ChampionIcon key={i} id={unit.id} items={unit.items} stars={unit.star} size="sm" />
                    )}
                </div>
            </div>
        </div>
    )
}

/**
 * Player search by Riot ID: rank and last games, each linked to its tier list comp.
 * Data comes from /api/player, served by the local Vite server with the key from .env.
 */
export default function Player({ modeData, modes, id })
{
    const i18n = useI18n()
    const { t, locale } = i18n
    const [text, setText] = useState(id ?? '')
    const state = usePlayer(id)
    const player = state.status === 'ok' ? state.player : null
    const recent = loadRecent()

    const search = (event) =>
    {
        event.preventDefault()
        const value = text.trim()
        if(value)
            window.location.hash = routeHref(modeData.mode, 'player', value)
    }

    const ranked = player?.games.filter((g) => g.mode !== 'other') ?? []
    const avg = (mode) =>
    {
        const games = ranked.filter((g) => g.mode === mode)
        return games.length ? games.reduce((s, g) => s + g.place, 0) / games.length : null
    }

    return (
        <>
            <header className="page-title">
                <h1>{t('playerTitle')}</h1>
                <p>{t('playerIntro')}</p>
            </header>

            <form className="player-search" onSubmit={search}>
                <input className="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('playerPlaceholder')} />
                <button className="button-link" type="submit">{t('playerSearch')}</button>
            </form>
            {!id && recent.length > 0 &&
                <p className="player-recent">
                    <span className="muted">{t('playerRecent')}</span>
                    {recent.map((r) => <a key={r} href={routeHref(modeData.mode, 'player', r)}>{r}</a>)}
                </p>
            }

            {state.status === 'loading' && <p className="message">{t('playerLoading')}</p>}
            {state.status === 'error' && <p className="message message-error">{t(`playerError_${state.error}`)}</p>}

            {player &&
                <>
                    <section className="card player-head">
                        <h2>{player.gameName}<span className="muted">#{player.tagLine}</span></h2>
                        <div className="player-ranks">
                            {player.ranks.length === 0 && <span className="muted">{t('playerUnranked')}</span>}
                            {player.ranks.map((r) =>
                                <span key={r.mode} className="player-rank">
                                    <strong>{i18n.modeLabel(r.mode)}</strong>{' '}
                                    {r.tier} {['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(r.tier) ? '' : r.division} · {r.lp} LP
                                    <span className="muted"> · {t('playerRecord', { wins: r.wins, games: r.wins + r.losses })}</span>
                                </span>
                            )}
                        </div>
                        <p className="muted">
                            {['solo', 'double_up'].filter((m) => avg(m) !== null).map((m) =>
                                t('playerAvg', { mode: i18n.modeLabel(m), avg: decimal(avg(m), locale), games: ranked.filter((g) => g.mode === m).length })
                            ).join(' · ') || t('playerNoRanked')}
                        </p>
                    </section>
                    {player.games.length === 0 && <p className="message">{t('playerNoGames')}</p>}
                    {player.games.map((game) => <GameRow key={game.matchId} game={game} modes={modes} />)}
                </>
            }
        </>
    )
}
