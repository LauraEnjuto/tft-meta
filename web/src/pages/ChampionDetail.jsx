import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { builderHref, routeHref } from '../data/useHashRoute.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, ItemIcon, TraitBadge, LockIcon } from '../components/Icons.jsx'
import { Sample, Stat } from '../components/Stats.jsx'
import CompRow from '../components/CompRow.jsx'
import ChampionStats, { AbilityIcon, HeroForm, ManaPill } from '../components/ChampionStats.jsx'
import AbilityText from '../components/AbilityText.jsx'

/** Items worth showing: enough games on this champion, best placement first. */
function bestItems(stats, staticData)
{
    const min = Math.max(5, Math.round(stats.games * 0.01))
    const items = stats.items
        .filter((item) => item.games >= min && staticData.items[item.id]?.kind !== 'component')
        .sort((a, b) => a.avgPlace - b.avgPlace)
        .slice(0, 10)
    return { min, items }
}

/** One champion: stats, traits, best items and the comps it plays in. */
export default function ChampionDetail({ modeData, id })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const mode = modeData.mode
    const champion = staticData.champions[id]
    const back = <a className="back-link" href={routeHref(mode, 'champions')}>{t('backToChampions')}</a>

    if(!champion)
        return <>{back}<p className="message">{t('championNotFound')}</p></>

    const name = i18n.nameOf(champion)
    const ability = champion.ability
    // Hero augments are in the augment list as <champion>_HeroAugment
    const heroIcon = staticData.augments[`${id}_HeroAugment`]?.icon
    const stats = modeData.champions.find((c) => c.id === id)
    const items = stats ? bestItems(stats, staticData) : { min: 0, items: [] }
    const comps = modeData.comps
        .filter((comp) => comp.units.some((u) => u.id === id && u.freq >= 0.3))
        .sort((a, b) => a.score - b.score)

    return (
        <>
            {back}

            <section className="comp-hero champion-hero" style={champion.splash ? { '--splash': `url("${champion.splash}")` } : undefined}>
                <ChampionIcon id={id} size="xl" />
                <div>
                    <div className="comp-hero-title">
                        <h1>{name}</h1>
                        <span className={`cost-pill cost-text-${Math.min(champion.cost, 6)}`}>{t('cost', { cost: champion.cost })}</span>
                        {champion.role && <span className="role-pill">{i18n.lang === 'en' ? champion.role.en : champion.role.es}</span>}
                        <a className="button-link" href={builderHref(mode, [id])}>{t('openInBuilder')}</a>
                    </div>
                    {champion.unlock &&
                        <p className="champion-unlock"><LockIcon /> {i18n.lang === 'en' ? champion.unlock.en : champion.unlock.es}</p>
                    }
                    <div className="comp-traits">
                        {champion.traits.map((trait) => <TraitBadge key={trait} id={trait} style={0} units="" showName />)}
                    </div>
                </div>
            </section>

            <section className="card ability-card">
                <h2 className="ability-heading"><AbilityIcon ability={ability} size="lg" /><span>{t('abilityTitle')}{ability && `: ${i18n.lang === 'en' ? ability.nameEn : ability.name}`} <ManaPill mana={ability?.mana} /></span></h2>
                {ability
                    ? <>
                        <AbilityText text={i18n.lang === 'en' ? ability.descEn : ability.desc} scales={ability.scales} />
                        {ability.desc.includes('?') && <p className="muted">{t('abilityUnknownNumbers')}</p>}
                    </>
                    : <p className="muted">{t('hoverNoAbility')}</p>
                }
                <ChampionStats stats={champion.stats} />
            </section>

            {champion.heroAugment &&
                <section className="card hero-augment">
                    <header className="hero-augment-head">
                        {heroIcon && <img src={heroIcon} alt="" className="hero-augment-icon" />}
                        <div>
                            <span className="muted">{t('heroAugment')}</span>
                            <h2>{i18n.lang === 'en' ? champion.heroAugment.nameEn : champion.heroAugment.name}</h2>
                        </div>
                    </header>
                    <p>{i18n.lang === 'en' ? champion.heroAugment.descEn : champion.heroAugment.desc}</p>
                    <HeroForm hero={champion.heroAugment} />
                </section>
            }

            {stats
                ? <section className="stat-grid">
                    <Stat label={i18n.placeLabel(mode)} value={decimal(stats.avgPlace, locale)} className={placeClass(stats.avgPlace, mode)} />
                    <Stat label={i18n.topLabel(mode)} value={percent(stats.topRate, 1)} />
                    <Stat label={t('winRate')} value={percent(stats.winRate, 1)} />
                    <Stat label={t('games')} value={stats.games} />
                    <Stat label={t('playRate')} value={percent(stats.playRate, 1)} />
                    <Stat label={t('avgStars')} value={decimal(stats.avgStar, locale, 1)} />
                </section>
                : <p className="message">{t('noStats')}</p>
            }

            <section className="card">
                <h2>{t('bestItems')}</h2>
                {items.items.length
                    ? <>
                        <p className="muted">{t('bestItemsHint', { min: items.min })}</p>
                        <ul className="item-list item-rows">
                            {items.items.map((item) =>
                                <li key={item.id}>
                                    <ItemIcon id={item.id} size="md" />
                                    <span>{i18n.nameOf(staticData.items[item.id], item.id)}</span>
                                    <Sample games={item.games} avgPlace={item.avgPlace} mode={mode} />
                                </li>
                            )}
                        </ul>
                    </>
                    : <p className="muted">{t('noItemData')}</p>
                }
            </section>

            <h2 className="section-title">{t('compsWithChampion', { name })}</h2>
            {comps.length === 0 && <p className="muted">{t('noCompsWithChampion')}</p>}
            <div className="tier-comps">
                {comps.map((comp) => <CompRow key={comp.id} comp={comp} modeData={modeData} />)}
            </div>
        </>
    )
}
