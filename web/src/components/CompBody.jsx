import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref, compHref } from '../data/useHashRoute.js'
import { compName, decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, ItemIcon } from './Icons.jsx'
import AugmentList from './AugmentList.jsx'
import { Sample, Stat } from './Stats.jsx'
import { GuideCards } from './CompGuide.jsx'
import HexBoard from './HexBoard.jsx'
import { TrendBadge, trendText } from './Trend.jsx'
import { roleOf } from '../data/compGuide.js'

/** A carry with its most played full builds and single items. */
function CarryCard({ carry, role, mode })
{
    const { t, nameOf } = useI18n()
    const name = nameOf(useStatic().champions[carry.id], carry.id)
    return (
        <article className="card carry-card">
            <header className="carry-header">
                <ChampionIcon id={carry.id} size="lg" />
                <h3>{name}</h3>
                <span className={`role-tag role-${role}`}>{t(`role_${role}`)}</span>
            </header>
            <h4>{t('fullBuilds')}</h4>
            {carry.builds.length === 0 && <p className="muted">{t('fewFullBuilds')}</p>}
            <ul className="build-list">
                {carry.builds.map((build) =>
                    <li key={build.items.join()}>
                        <span className="build-items">
                            {build.items.map((item, i) => <ItemIcon key={`${item}-${i}`} id={item} size="md" />)}
                        </span>
                        <Sample games={build.games} avgPlace={build.avgPlace} mode={mode} />
                    </li>
                )}
            </ul>
            <h4>{t('singleItems')}</h4>
            <ul className="item-list">
                {carry.items.map((item) =>
                    <li key={item.id}>
                        <ItemIcon id={item.id} size="sm" />
                        <Sample games={item.games} avgPlace={item.avgPlace} mode={mode} />
                    </li>
                )}
            </ul>
        </article>
    )
}

/** A tank that is not among the carries: its usual items in this comp. */
function TankCard({ unit })
{
    const { t, nameOf } = useI18n()
    return (
        <article className="card carry-card">
            <header className="carry-header">
                <ChampionIcon id={unit.id} size="lg" />
                <h3>{nameOf(useStatic().champions[unit.id], unit.id)}</h3>
                <span className="role-tag role-tank">{t('role_tank')}</span>
            </header>
            <h4>{t('tankItems')}</h4>
            <span className="build-items">
                {unit.items.map((item, i) => <ItemIcon key={`${item}-${i}`} id={item} size="md" />)}
            </span>
        </article>
    )
}

/** Double Up only: comps this one pairs best with. */
export function Partners({ modeData, compId })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const pairs = modeData.pairs.filter((p) => p.comps.includes(compId))
    if(!pairs.length)
        return <p className="muted">{i18n.t('noPartners')}</p>

    const nameOf = (id) =>
    {
        const comp = modeData.comps.find((c) => c.id === id)
        return comp ? compName(comp, staticData, i18n) : id
    }
    return (
        <ul className="partner-list">
            {pairs.map((pair) =>
            {
                const other = pair.comps[0] === compId ? pair.comps[1] : pair.comps[0]
                return (
                    <li key={other}>
                        <a href={compHref('double_up', other)}>{other === compId ? i18n.t('sameComp') : nameOf(other)}</a>
                        <Sample games={pair.games} avgPlace={pair.avgPlace} mode="double_up" />
                        <span className="muted">{i18n.topLabel('double_up')} {percent(pair.topRate)}</span>
                    </li>
                )
            })}
        </ul>
    )
}

/**
 * Everything about one comp below its title: stats, board, guide, positions, augments,
 * carries, emblems and Double Up partners. Used by the comp page and inline in the tier list
 * (where the row already shows the main stats, so `showStats` is off).
 */
export default function CompBody({ comp, modeData, showStats = true })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const mode = modeData.mode

    const unitOf = (id) => comp.units.find((u) => u.id === id) ?? { id, items: [] }
    // Show a tank too when no carry card is one
    const tankCandidates = comp.units.filter((u) => u.items.length && roleOf(u, modeData) === 'tank')
    const tank = comp.carries.some((c) => roleOf(unitOf(c.id), modeData) === 'tank')
        ? null
        : [...tankCandidates].sort((a, b) => b.items.length - a.items.length || b.freq - a.freq)[0]
    const units = [...comp.units].sort((a, b) => (staticData.champions[a.id]?.cost ?? 0) - (staticData.champions[b.id]?.cost ?? 0))

    return (
        <>
            {showStats &&
                <>
                <section className="stat-grid">
                    <Stat label={i18n.placeLabel(mode)} value={decimal(comp.avgPlace, locale)} className={placeClass(comp.avgPlace, mode)} />
                    <Stat label={i18n.topLabel(mode)} value={percent(comp.topRate, 1)} />
                    <Stat label={t('winRate')} value={percent(comp.winRate, 1)} />
                    <Stat label={t('games')} value={comp.games} />
                    <Stat label={t('playRate')} value={percent(comp.playRate, 1)} />
                    <Stat label={t('avgLevel')} value={decimal(comp.avgLevel, locale, 1)} />
                </section>
                {comp.trend &&
                    <p className="trend-line">
                        <strong>{t('trendStat')}:</strong>{' '}
                        {comp.trend.direction || comp.trend.popularity ? <TrendBadge trend={comp.trend} /> : <span className="muted">{t('trendStable')}</span>}
                        {' '}<span className="muted">{trendText(comp.trend, i18n)}</span>
                    </p>
                }
                </>
            }

            <section className="card">
                <h2>{t('finalBoard')}</h2>
                <p className="muted">{t('finalBoardHint')}</p>
                <div className="board">
                    {units.map((u) =>
                        <a key={u.id} className="board-unit" href={championHref(mode, u.id)}>
                            <ChampionIcon id={u.id} items={u.items} stars={Math.round(u.avgStar)} size="lg" showName />
                            <span className="muted">{percent(u.freq)}</span>
                        </a>
                    )}
                </div>
            </section>

            <GuideCards comp={comp} mode={mode} />
            <HexBoard comp={comp} modeData={modeData} />

            <section className="card">
                <h2>{t('relatedAugments')}</h2>
                <p className="muted">{t('augmentsHint')}</p>
                <AugmentList augments={comp.augments} />
            </section>

            <h2 className="section-title">{t('carriesAndTanks')}</h2>
            <div className="carry-grid">
                {comp.carries.map((carry) =>
                    <CarryCard key={carry.id} carry={carry} role={roleOf(unitOf(carry.id), modeData)} mode={mode} />
                )}
                {tank && <TankCard unit={tank} />}
            </div>

            <div className="two-columns">
                <section className="card">
                    <h2>{t('emblems')}</h2>
                    {comp.emblems.length === 0 && <p className="muted">{t('noEmblems')}</p>}
                    <ul className="item-list">
                        {comp.emblems.map((emblem) =>
                            <li key={emblem.id}>
                                <ItemIcon id={emblem.id} size="sm" />
                                <span>{i18n.nameOf(staticData.items[emblem.id], emblem.id)}</span>
                                <Sample games={emblem.games} avgPlace={emblem.avgPlace} mode={mode} />
                            </li>
                        )}
                    </ul>
                </section>

                {mode === 'double_up' &&
                    <section className="card">
                        <h2>{t('bestPartners')}</h2>
                        <Partners modeData={modeData} compId={comp.id} />
                    </section>
                }
            </div>
        </>
    )
}
