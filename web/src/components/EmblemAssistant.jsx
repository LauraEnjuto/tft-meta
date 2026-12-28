import { useMemo } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { compName, decimal, placeClass } from '../data/format.js'
import { MAX_EMBLEMS, emblemStarters, rankByEmblems } from '../data/emblems.js'
import { ChampionIcon, ItemIcon, TierBadge } from './Icons.jsx'

const RESULTS = 6

/** One suggested comp: who holds each emblem and how much it is used there. */
function EmblemResult({ result, mode })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const { comp, uses, unused, late } = result
    return (
        <a className="card opener-result emblem-result" href={compHref(mode, comp.id)}>
            <TierBadge tier={comp.tier} />
            <div className="opener-main">
                <div className="opener-name">
                    <strong>{compName(comp, staticData, i18n)}</strong>
                    <span className="opener-carries">
                        {comp.carries.map((c) => <ChampionIcon key={c.id} id={c.id} size="xs" />)}
                    </span>
                    <span className={placeClass(comp.avgPlace, mode)}>{t('avgPlaceShort', { avg: decimal(comp.avgPlace, locale) })}</span>
                </div>
                <div className="opener-uses">
                    {uses.map((use) =>
                        <span key={use.id} className="opener-use">
                            <ItemIcon id={use.id} size="sm" /> →
                            {use.holders.map((id) => <ChampionIcon key={id} id={id} size="xs" />)}
                            <span className="muted">{t('emblemGames', { games: use.games })}</span>
                            {use.goodFit && <span className="emblem-fit">{t('emblemFit')}</span>}
                        </span>
                    )}
                    {unused.length > 0 &&
                        <span className="opener-unused muted">
                            {t('emblemUnused')} {unused.map((id) => <ItemIcon key={id} id={id} size="xs" />)}
                        </span>
                    }
                </div>
                {late && <p className="emblem-late">{t('emblemLate', { carry: i18n.nameOf(staticData.champions[comp.mainCarry], comp.mainCarry) })}</p>}
            </div>
        </a>
    )
}

/**
 * Picks up to three emblems (the opener that gives them to every player) and suggests comps.
 * `chosen` and `setChosen` come from the page, which keeps the selection in the URL.
 */
export default function EmblemAssistant({ modeData, chosen, setChosen })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale, nameOf } = i18n
    const { items, traits } = staticData
    const mode = modeData.mode
    const opener = modeData.emblemOpener ?? { games: 0, emblems: [] }

    const label = (id) => nameOf(traits[items[id].emblemTrait], nameOf(items[id], id))
    const emblems = Object.values(items)
        .filter((x) => x.kind === 'emblem' && x.icon)
        .map((x) => x.id)
        .sort((a, b) => label(a).localeCompare(label(b), locale))
    const results = useMemo(() => chosen.length ? rankByEmblems(modeData.comps, chosen, mode, staticData.champions).slice(0, RESULTS) : [], [modeData, chosen, mode, staticData])
    const full = chosen.length >= MAX_EMBLEMS
    const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])

    // How the emblems do in games with this opener, best first
    const ranked = opener.emblems.filter((e) => !chosen.length || chosen.includes(e.id))
    const starters = emblemStarters(chosen, staticData)

    return (
        <>
            <section className="card opener-picker">
                <h2>{t('emblemPick', { count: chosen.length, max: MAX_EMBLEMS })}</h2>
                <div className="emblem-picks">
                    {emblems.map((id) =>
                        <button key={id} type="button" aria-pressed={chosen.includes(id)} disabled={full && !chosen.includes(id)}
                            className={chosen.includes(id) ? 'emblem-pick active' : 'emblem-pick'} onClick={() => toggle(id)}>
                            <ItemIcon id={id} size="md" /> {label(id)}
                        </button>
                    )}
                </div>
                {chosen.length > 0 && <button type="button" className="button-link emblem-clear" onClick={() => setChosen([])}>{t('openerClear')}</button>}
            </section>

            {ranked.length > 0 &&
                <section className="card emblem-ranking">
                    <h2>{t(chosen.length ? 'emblemYours' : 'emblemBest')}</h2>
                    <p className="muted">{t('emblemOpenerNote', { games: opener.games, mode: i18n.modeLabel(mode) })}</p>
                    <ol>
                        {ranked.map((e) =>
                            <li key={e.id}>
                                <ItemIcon id={e.id} size="sm" /> {label(e.id)}
                                <strong className={placeClass(e.avgPlace, mode)}>{decimal(e.avgPlace, locale)}</strong>
                            </li>
                        )}
                    </ol>
                </section>
            }

            {starters.length > 0 &&
                <section className="card emblem-starters">
                    <h2>{t('emblemStart')}</h2>
                    <p className="muted">{t('emblemStartHint')}</p>
                    <div className="first-row">{starters.map((id) => <ChampionIcon key={id} id={id} showName />)}</div>
                </section>
            }

            {chosen.length > 0 &&
                <section className="opener-results">
                    <h2>{t('emblemComps')}</h2>
                    <p className="muted">{t('emblemHint')}</p>
                    {results.map((r) => <EmblemResult key={r.comp.id} result={r} mode={mode} />)}
                    {results.length === 0 && <p className="message">{t('noEmblems')}</p>}
                </section>
            }
        </>
    )
}
