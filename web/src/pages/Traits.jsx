import { useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref, compHref } from '../data/useHashRoute.js'
import { compName, decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, ItemIcon } from '../components/Icons.jsx'
import { Sample } from '../components/Stats.jsx'

/** Champions of a trait, cheapest first. */
function championsOf(traitId, staticData)
{
    return Object.values(staticData.champions)
        .filter((c) => c.traits.includes(traitId))
        .sort((a, b) => a.cost - b.cost)
}

/** Text of a breakpoint row without its "(units)" prefix. */
function rowFor(rows, units, index, count)
{
    const row = rows.find((r) => r.startsWith(`(${units})`)) ?? (rows.length === count ? rows[index] : null)
    return row ? row.replace(/^\(\d+\)\s*/, '') : null
}

/** One trait: big icon, what it does, each level with its text and stats, champions and emblem. */
function TraitCard({ trait, stats, modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const mode = modeData.mode
    const levels = new Map((stats?.levels ?? []).map((l) => [l.units, l]))
    const emblem = Object.values(staticData.items).find((item) => item.emblemTrait === trait.id)
    const emblemComps = emblem
        ? modeData.comps
            .map((comp) => ({ comp, use: comp.emblems.find((e) => e.id === emblem.id) }))
            .filter((x) => x.use)
            .sort((a, b) => a.use.avgPlace - b.use.avgPlace)
            .slice(0, 3)
        : []

    const desc = i18n.lang === 'en' ? trait.descEn : trait.desc
    const rows = (i18n.lang === 'en' ? trait.rowsEn : trait.rows) ?? []

    return (
        <article className="card trait-card" style={trait.icon ? { '--trait-icon': `url("${trait.icon}")` } : undefined}>
            <header className="trait-card-header">
                <span className="trait-big-hex">{trait.icon && <img src={trait.icon} alt="" />}</span>
                <h3>{i18n.nameOf(trait)}</h3>
            </header>

            <div className="trait-desc">
                {desc
                    ? desc.split('\n').filter(Boolean).map((line, i) => <p key={i}>{line}</p>)
                    : <p className="muted">{t('hoverNoTrait')}</p>
                }
            </div>

            {trait.breakpoints.length > 0 &&
                <ul className="trait-levels">
                    {trait.breakpoints.map((b, index) =>
                    {
                        const level = levels.get(b.units)
                        const row = rowFor(rows, b.units, index, trait.breakpoints.length)
                        return (
                            <li key={index}>
                                <span className={`trait-pill trait-pill-${b.style}`}>{b.units}</span>
                                <div>
                                    {row && <span className="trait-row-text">{row}</span>}
                                    {level
                                        ? <span className="sample">
                                            <span className={placeClass(level.avgPlace, mode)}>{decimal(level.avgPlace, locale)}</span>
                                            {' · '}{percent(level.playRate, 1)} · {t('sample', { games: level.games })}
                                        </span>
                                        : <span className="sample muted">{t('noStats')}</span>
                                    }
                                </div>
                            </li>
                        )
                    })}
                </ul>
            }

            <div className="trait-champions">
                {championsOf(trait.id, staticData).map((c) =>
                    <a key={c.id} href={championHref(mode, c.id)}><ChampionIcon id={c.id} size="md" /></a>
                )}
            </div>

            {emblem &&
                <div className="trait-emblem">
                    <ItemIcon id={emblem.id} size="sm" />
                    {emblemComps.length > 0
                        ? <span className="muted">
                            {t('emblemBestIn')}{' '}
                            {emblemComps.map(({ comp, use }, i) =>
                                <span key={comp.id}>
                                    {i > 0 && ', '}
                                    <a href={compHref(mode, comp.id)}>{compName(comp, staticData, i18n)}</a>{' '}
                                    <Sample games={use.games} avgPlace={use.avgPlace} mode={mode} />
                                </span>
                            )}
                        </span>
                        : <span className="muted">{i18n.nameOf(emblem)}</span>
                    }
                </div>
            }
        </article>
    )
}

/** All traits with level stats, plus unique traits in a compact list. */
export default function Traits({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const [search, setSearch] = useState('')
    const text = search.trim().toLowerCase()

    const stats = useMemo(() => new Map(modeData.traits.map((s) => [s.id, s])), [modeData])
    const traits = Object.values(staticData.traits)
        .filter((trait) => !text || [trait.name, trait.nameEn].some((n) => n.toLowerCase().includes(text)))
        .sort((a, b) => i18n.nameOf(a).localeCompare(i18n.nameOf(b), i18n.locale))
    const regular = traits.filter((trait) => !trait.unique)
    const unique = traits.filter((trait) => trait.unique)

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('traitsTitle', { mode: i18n.modeLabel(modeData.mode) })}</h1>
                    <p>{t('traitsIntro')}</p>
                </div>
                <input className="search" type="search" placeholder={t('searchTrait')} value={search} onChange={(event) => setSearch(event.target.value)} />
            </section>

            {traits.length === 0 && <p className="message">{t('noResults')}</p>}

            <div className="trait-grid">
                {regular.map((trait) => <TraitCard key={trait.id} trait={trait} stats={stats.get(trait.id)} modeData={modeData} />)}
            </div>

            {unique.length > 0 &&
                <>
                    <h2 className="section-title">{t('uniqueTraits')}</h2>
                    <div className="trait-grid">
                        {unique.map((trait) => <TraitCard key={trait.id} trait={trait} stats={stats.get(trait.id)} modeData={modeData} />)}
                    </div>
                </>
            }
        </>
    )
}
