import { useMemo } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref, routeHref } from '../data/useHashRoute.js'
import { compName, decimal, placeClass } from '../data/format.js'
import { decodeHeld, encodeHeld, rankComps } from '../data/opener.js'
import { MAX_EMBLEMS } from '../data/emblems.js'
import { ChampionIcon, ItemIcon, TierBadge } from '../components/Icons.jsx'
import EmblemAssistant from '../components/EmblemAssistant.jsx'

/** Most items you can hold in the assistant. */
const MAX_HELD = 10
const RESULTS = 8
/** Page id of the emblem tab while nothing is chosen. */
const EMBLEM_TAB = 'emblems'

/** Completed items any comp of the mode wants, most wanted first. */
function wantedItems(comps, items)
{
    const games = new Map()
    for(const comp of comps)
        for(const carry of comp.carries ?? [])
            for(const x of carry.items)
                if(items[x.id]?.kind === 'completed' && items[x.id].recipe)
                    games.set(x.id, (games.get(x.id) ?? 0) + x.games)
    return [...games.keys()].sort((a, b) => games.get(b) - games.get(a))
}

/** One suggested comp: how it uses your items. */
function OpenerResult({ result, mode })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const { comp, fit, built, partial, unused } = result

    return (
        <a className="card opener-result" href={compHref(mode, comp.id)}>
            <TierBadge tier={comp.tier} />
            <div className="opener-main">
                <div className="opener-name">
                    <strong>{compName(comp, staticData, i18n)}</strong>
                    <span className="opener-carries">
                        {(comp.carries ?? []).map((c) => <ChampionIcon key={c.id} id={c.id} size="xs" />)}
                    </span>
                    <span className={placeClass(comp.avgPlace, mode)}>{t('avgPlaceShort', { avg: decimal(comp.avgPlace, locale) })}</span>
                </div>
                <div className="opener-uses">
                    {built.map((b, i) =>
                        <span key={i} className="opener-use" title={i18n.nameOf(staticData.items[b.item], b.item)}>
                            <ItemIcon id={b.item} size="sm" /> → <ChampionIcon id={b.carry} size="xs" />
                        </span>
                    )}
                    {partial.length > 0 &&
                        <span className="opener-partial muted">
                            {t('openerHalf')} {partial.map((id, i) => <ItemIcon key={i} id={id} size="xs" />)}
                        </span>
                    }
                    {unused.length > 0 &&
                        <span className="opener-unused muted">
                            {t('openerUnused')} {unused.map((id, i) => <ItemIcon key={i} id={id} size="xs" />)}
                        </span>
                    }
                </div>
            </div>
            <div className="opener-fit">
                <strong>{Math.round(fit * 100)}%</strong>
                <span className="muted">{t('openerFit')}</span>
                <div className="opener-bar"><div style={{ width: `${Math.round(fit * 100)}%` }} /></div>
            </div>
        </a>
    )
}

/**
 * Opener assistant: pick the components and items you have and see which comps use them best,
 * or the emblems you were given in the emblem tab.
 * The selection lives in the URL (#/solo/opener/BFSword.RecurveBow) so it can be shared.
 */
export default function Opener({ modeData, id })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const { items } = staticData
    const mode = modeData.mode

    const chosen = useMemo(() => decodeHeld(id, items), [id, items])
    const emblems = useMemo(() => [...new Set(chosen)].filter((x) => items[x].kind === 'emblem').slice(0, MAX_EMBLEMS), [chosen, items])
    const held = useMemo(() => chosen.filter((x) => items[x].kind !== 'emblem').slice(0, MAX_HELD), [chosen, items])
    const emblemTab = id === EMBLEM_TAB || emblems.length > 0
    const components = useMemo(() => Object.values(items).filter((x) => x.kind === 'component').map((x) => x.id), [items])
    const completed = useMemo(() => wantedItems(modeData.comps, items).slice(0, 30), [modeData, items])
    const results = useMemo(() => held.length ? rankComps(modeData.comps, held, items).slice(0, RESULTS) : [], [modeData, held, items])

    const setHeld = (next) =>
    {
        window.location.hash = routeHref(mode, 'opener', next.length ? encodeHeld(next) : null)
    }
    const setEmblems = (next) =>
    {
        window.location.hash = routeHref(mode, 'opener', next.length ? encodeHeld(next) : EMBLEM_TAB)
    }
    const add = (itemId) => held.length < MAX_HELD && setHeld([...held, itemId])
    const removeAt = (index) => setHeld(held.filter((_, i) => i !== index))
    const count = (itemId) => held.filter((x) => x === itemId).length

    const picker = (ids) => ids.map((itemId) =>
        <button key={itemId} type="button" className="opener-pick" onClick={() => add(itemId)}
            title={i18n.nameOf(items[itemId], itemId)} disabled={held.length >= MAX_HELD}>
            <ItemIcon id={itemId} size="md" />
            {count(itemId) > 0 && <span className="opener-count">{count(itemId)}</span>}
        </button>
    )

    return (
        <>
            <header className="page-title">
                <h1>{t(emblemTab ? 'emblemTitle' : 'openerTitle')}</h1>
                <p>{t(emblemTab ? 'emblemIntro' : 'openerIntro', { mode: i18n.modeLabel(mode) })}</p>
            </header>

            <div className="tabs opener-tabs" role="group">
                <button type="button" aria-pressed={!emblemTab} className={emblemTab ? '' : 'active'} onClick={() => setHeld([])}>{t('openerTabItems')}</button>
                <button type="button" aria-pressed={emblemTab} className={emblemTab ? 'active' : ''} onClick={() => setEmblems([])}>{t('openerTabEmblems')}</button>
            </div>

            {emblemTab ? <EmblemAssistant modeData={modeData} chosen={emblems} setChosen={setEmblems} /> : <>
            <section className="card opener-picker">
                <h2>{t('openerComponents')}</h2>
                <div className="opener-picks">{picker(components)}</div>
                <h2>{t('openerCompleted')}</h2>
                <div className="opener-picks">{picker(completed)}</div>
            </section>

            <section className="opener-held">
                <strong>{t('openerHeld', { count: held.length, max: MAX_HELD })}</strong>
                {held.length === 0 && <span className="muted">{t('openerEmpty')}</span>}
                {held.map((itemId, i) =>
                    <button key={i} type="button" className="opener-chip" onClick={() => removeAt(i)} title={t('openerRemove')}>
                        <ItemIcon id={itemId} size="sm" /> ✕
                    </button>
                )}
                {held.length > 0 && <button type="button" className="button-link" onClick={() => setHeld([])}>{t('openerClear')}</button>}
            </section>

            {held.length > 0 &&
                <section className="opener-results">
                    <p className="muted">{t('openerHint')}</p>
                    {results.map((r) => <OpenerResult key={r.comp.id} result={r} mode={mode} />)}
                </section>
            }
            </>}
        </>
    )
}
