import { useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref } from '../data/useHashRoute.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, TraitBadge } from '../components/Icons.jsx'
import ChampionFilters, { EMPTY_FILTERS, filterChampions } from '../components/ChampionFilters.jsx'

const SORTS = {
    cost: null,
    place: (a, b) => (a.stats?.avgPlace ?? 99) - (b.stats?.avgPlace ?? 99),
    playRate: (a, b) => (b.stats?.playRate ?? 0) - (a.stats?.playRate ?? 0)
}

/** Every champion of the set with its average placement, filterable by cost and trait. */
export default function Champions({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const mode = modeData.mode
    const [filters, setFilters] = useState(EMPTY_FILTERS)
    const [sort, setSort] = useState('cost')

    const champions = useMemo(() =>
    {
        const stats = new Map(modeData.champions.map((c) => [c.id, c]))
        const list = filterChampions(staticData, filters, i18n.lang).map((champion) => ({ champion, stats: stats.get(champion.id) }))
        return SORTS[sort] ? list.sort(SORTS[sort]) : list
    }, [modeData, staticData, filters, sort, i18n.lang])

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('championsTitle', { mode: i18n.modeLabel(mode) })}</h1>
                    <p>{t('championsIntro')}</p>
                </div>
            </section>

            <div className="toolbar">
                <ChampionFilters filters={filters} onChange={setFilters} />
                <label className="sort">
                    {t('sortBy')}
                    <select className="select" value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="cost">{t('sortCost')}</option>
                        <option value="place">{i18n.placeLabel(mode)}</option>
                        <option value="playRate">{t('playRate')}</option>
                    </select>
                </label>
            </div>

            {champions.length === 0 && <p className="message">{t('noResults')}</p>}

            <div className="champion-grid">
                {champions.map(({ champion, stats }) =>
                    <a key={champion.id} className="champion-card" href={championHref(mode, champion.id)}>
                        <ChampionIcon id={champion.id} size="lg" />
                        <div className="champion-card-body">
                            <strong>{i18n.nameOf(champion)}</strong>
                            <div className="champion-card-traits">
                                {champion.traits.map((id) => <TraitBadge key={id} id={id} style={0} units="" />)}
                            </div>
                            {stats
                                ? <span className="muted">
                                    <span className={placeClass(stats.avgPlace, mode)}>{decimal(stats.avgPlace, locale)}</span>
                                    {' · '}{percent(stats.playRate, 1)}
                                </span>
                                : <span className="muted">{t('noStats')}</span>
                            }
                        </div>
                    </a>
                )}
            </div>
        </>
    )
}
