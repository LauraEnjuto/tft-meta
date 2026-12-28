import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { compName, decimal, percent, shortDate } from '../data/format.js'
import { ChampionIcon, TierBadge } from './Icons.jsx'

/** "Last 80 games: avg. 3.9 → 3.6 · play rate 2.1% → 3.4%" */
export function trendText(trend, i18n)
{
    const { t, locale } = i18n
    return t('trendDetail', {
        games: trend.recent.games,
        placeBefore: decimal(trend.before.avgPlace, locale),
        placeNow: decimal(trend.recent.avgPlace, locale),
        playBefore: percent(trend.before.playRate, 1),
        playNow: percent(trend.recent.playRate, 1)
    })
}

/** Small badge: new / better / worse placement, plus popularity when it moved. Nothing when stable. */
export function TrendBadge({ trend })
{
    const i18n = useI18n()
    const { t } = i18n
    if(!trend || (!trend.direction && !trend.popularity))
        return null

    const title = trendText(trend, i18n)
    return (
        <span className="trend-badges" title={title}>
            {trend.direction === 'new' && <span className="trend trend-new">{t('trendNew')}</span>}
            {trend.direction === 'up' && <span className="trend trend-up">▲ {t('trendUp')}</span>}
            {trend.direction === 'down' && <span className="trend trend-down">▼ {t('trendDown')}</span>}
            {trend.popularity && trend.direction !== 'new' &&
                <span className={`trend trend-pop-${trend.popularity}`}>
                    {trend.popularity === 'up' ? '↗' : '↘'} {t('trendPopularity')}
                </span>
            }
        </span>
    )
}

/** Card above the tier list: comps rising and falling since the trend cut. */
export function TrendSummary({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const moving = modeData.comps.filter((c) => c.trend?.direction || c.trend?.popularity)
    if(!modeData.trendSince || !modeData.comps.length)
        return null

    const score = (c) => ({ new: 0, up: 1, down: 3 })[c.trend.direction] ?? (c.trend.popularity === 'up' ? 2 : 4)
    const since = shortDate(modeData.trendSince, i18n.locale)

    return (
        <section className="card trend-summary">
            <h2>{t('trendsTitle')}</h2>
            {moving.length === 0
                ? <p className="muted">{t('trendsStable', { since })}</p>
                : <>
                    <p className="muted">{t('trendsHint', { since })}</p>
                    <div className="trend-list">
                        {[...moving].sort((a, b) => score(a) - score(b)).map((comp) =>
                            <a key={comp.id} className="trend-item" href={compHref(modeData.mode, comp.id)} title={trendText(comp.trend, i18n)}>
                                <TierBadge tier={comp.tier} size="sm" />
                                <ChampionIcon id={comp.mainCarry} size="xs" />
                                <span>{compName(comp, staticData, i18n)}</span>
                                <TrendBadge trend={comp.trend} />
                            </a>
                        )}
                    </div>
                </>
            }
        </section>
    )
}
