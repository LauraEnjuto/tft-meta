import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { ItemIcon, LockIcon } from './Icons.jsx'
import ChampionStats, { AbilityIcon, ManaPill } from './ChampionStats.jsx'
import AbilityText from './AbilityText.jsx'

const SHOW_DELAY_MS = 180
const MARGIN = 10

/** Lines of a description; Riot texts come with \n between paragraphs. */
function Paragraphs({ text })
{
    return text.split('\n').filter(Boolean).map((line, i) => <p key={i}>{line}</p>)
}

function ChampionCard({ id, modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, nameOf, lang, locale } = i18n
    const champion = staticData.champions[id]
    if(!champion)
        return null
    const stats = modeData.champions.find((c) => c.id === id)
    const ability = champion.ability

    const unlock = champion.unlock && (lang === 'en' ? champion.unlock.en : champion.unlock.es)

    return (
        <>
            <div className="hover-splash" style={{ '--splash': `url("${champion.splash || champion.icon}")` }}>
                <div className="hover-splash-title">
                    <strong>{nameOf(champion, id)}</strong>
                    <span className={`hover-cost cost-text-${Math.min(champion.cost, 6)}`}>{t('cost', { cost: champion.cost })}</span>
                    {champion.role && <span className="hover-role">{lang === 'en' ? champion.role.en : champion.role.es}</span>}
                </div>
                {champion.traits.length > 0 &&
                    <div className="hover-splash-traits">
                        {champion.traits.map((traitId) =>
                            <span key={traitId} className="hover-trait">
                                {staticData.traits[traitId]?.icon && <img src={staticData.traits[traitId].icon} alt="" />}
                                {nameOf(staticData.traits[traitId], traitId)}
                            </span>
                        )}
                    </div>
                }
            </div>
            {unlock &&
                <div className="hover-unlock">
                    <LockIcon />
                    <span>{unlock}</span>
                </div>
            }
            <div className="hover-section">
                {ability
                    ? <>
                        <strong className="ability-heading"><AbilityIcon ability={ability} size="sm" /><span>{lang === 'en' ? ability.nameEn : ability.name} <ManaPill mana={ability.mana} /></span></strong>
                        <AbilityText text={lang === 'en' ? ability.descEn : ability.desc} scales={ability.scales} />
                    </>
                    : <p className="muted">{t('hoverNoAbility')}</p>
                }
                <ChampionStats stats={champion.stats} compact />
            </div>
            {stats &&
                <div className="hover-stats">
                    <span>{t('placeSolo')}: <strong className={placeClass(stats.avgPlace, modeData.mode)}>{decimal(stats.avgPlace, locale)}</strong></span>
                    <span>{t('playRate')}: <strong>{percent(stats.playRate)}</strong></span>
                    <span className="hover-items">{stats.items.slice(0, 3).map((x) => <ItemIcon key={x.id} id={x.id} size="sm" />)}</span>
                </div>
            }
        </>
    )
}

function TraitCard({ id, units })
{
    const staticData = useStatic()
    const { t, nameOf, lang } = useI18n()
    const trait = staticData.traits[id]
    if(!trait)
        return null
    const desc = lang === 'en' ? trait.descEn : trait.desc
    const rows = (lang === 'en' ? trait.rowsEn : trait.rows) ?? []
    const champions = Object.values(staticData.champions)
        .filter((c) => c.traits.includes(id))
        .sort((a, b) => a.cost - b.cost || nameOf(a).localeCompare(nameOf(b)))
    // Highest breakpoint reached with the units on this board
    const active = units ? trait.breakpoints.filter((b) => b.units <= units).length - 1 : -1
    const rowUnits = (row) => Number(/^\((\d+)\)/.exec(row)?.[1] ?? Infinity)
    const activeRow = units ? rows.filter((row) => rowUnits(row) <= units).length - 1 : -1

    return (
        <>
            <div className="hover-head">
                <img className="hover-trait-icon" src={trait.icon} alt="" />
                <strong>{nameOf(trait, id)}</strong>
            </div>
            <div className="hover-section">
                {desc ? <Paragraphs text={desc} /> : <p className="muted">{t('hoverNoTrait')}</p>}
            </div>
            {rows.length > 0
                ? <ul className="hover-rows">
                    {rows.map((row, i) => <li key={i} className={i === activeRow ? 'active' : ''}>{row}</li>)}
                </ul>
                : trait.breakpoints.length > 0 &&
                    <div className="hover-breakpoints">
                        {trait.breakpoints.map((b, i) =>
                            <span key={b.units} className={`trait-style-${b.style} ${i === active ? 'active' : ''}`}>{b.units}</span>
                        )}
                    </div>
            }
            {champions.length > 0 &&
                <div className="hover-champions">
                    {champions.map((c) =>
                        <span key={c.id} className="hover-champion">
                            <img className={`cost-${Math.min(c.cost, 7)}`} src={c.icon} alt={nameOf(c)} />
                            {c.unlock && <LockIcon />}
                        </span>
                    )}
                </div>
            }
        </>
    )
}

/**
 * One floating card for the whole site. Any element with data-tip="champion:<id>" or
 * data-tip="trait:<id>:<units>" shows it on hover or keyboard focus.
 */
export default function HoverCard({ modeData })
{
    const [tip, setTip] = useState(null)
    const cardRef = useRef(null)
    const timer = useRef(0)

    useEffect(() =>
    {
        const target = (event) => event.target.closest?.('[data-tip]')
        const show = (event) =>
        {
            const el = target(event)
            if(!el || el === tip?.el)
                return
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setTip({ el, value: el.dataset.tip }), SHOW_DELAY_MS)
        }
        const hide = (event) =>
        {
            const el = target(event)
            if(el && el.contains(event.relatedTarget))
                return
            clearTimeout(timer.current)
            setTip(null)
        }
        const close = () => setTip(null)
        document.addEventListener('mouseover', show)
        document.addEventListener('mouseout', hide)
        document.addEventListener('focusin', show)
        document.addEventListener('focusout', hide)
        window.addEventListener('scroll', close, true)
        window.addEventListener('hashchange', close)
        return () =>
        {
            clearTimeout(timer.current)
            document.removeEventListener('mouseover', show)
            document.removeEventListener('mouseout', hide)
            document.removeEventListener('focusin', show)
            document.removeEventListener('focusout', hide)
            window.removeEventListener('scroll', close, true)
            window.removeEventListener('hashchange', close)
        }
    }, [tip])

    // Below the element, or above when there is no room; always inside the window
    useLayoutEffect(() =>
    {
        const card = cardRef.current
        if(!tip || !card)
            return
        const anchor = tip.el.getBoundingClientRect()
        const box = card.getBoundingClientRect()
        let top = anchor.bottom + MARGIN
        if(top + box.height > window.innerHeight - MARGIN)
            top = Math.max(MARGIN, anchor.top - box.height - MARGIN)
        const left = Math.min(Math.max(MARGIN, anchor.left + anchor.width / 2 - box.width / 2), window.innerWidth - box.width - MARGIN)
        card.style.top = `${top}px`
        card.style.left = `${left}px`
        card.style.visibility = 'visible'
    }, [tip])

    if(!tip)
        return null
    const [kind, id, units] = tip.value.split(':')

    return (
        <div ref={cardRef} className="hover-card" role="tooltip" style={{ visibility: 'hidden' }}>
            {kind === 'champion' && <ChampionCard id={id} modeData={modeData} />}
            {kind === 'trait' && <TraitCard id={id} units={Number(units) || 0} />}
        </div>
    )
}
