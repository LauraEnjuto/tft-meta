import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'

/** Item icon with its name as tooltip. */
export function ItemIcon({ id, size = 'sm' })
{
    const item = useStatic().items[id]
    const name = useI18n().nameOf(item, id)
    return item?.icon
        ? <img className={`item-icon item-${size}`} src={item.icon} alt={name} title={name} loading="lazy" />
        : <span className={`item-icon item-${size} item-missing`} title={name}>?</span>
}

/**
 * Champion portrait framed with its cost colour.
 * Optional star level (shown when 3★ is the norm) and items underneath. Hovering shows its card.
 */
export function ChampionIcon({ id, items = [], stars = 0, size = 'md', showName = false })
{
    const { t, nameOf } = useI18n()
    const champion = useStatic().champions[id]
    const name = nameOf(champion, id)
    const cost = champion?.cost ?? 0

    return (
        <div className={`champion champion-${size}`}>
            {stars >= 3 && <span className="champion-stars" title={t('threeStars')}>★★★</span>}
            <div className={`champion-frame cost-${Math.min(cost, 7)}`} data-tip={`champion:${id}`} aria-label={`${name} · ${t('cost', { cost })}`}>
                {champion?.icon && <img src={champion.icon} alt={name} loading="lazy" />}
                {champion?.unlock && <LockIcon />}
            </div>
            {items.length > 0 &&
                <div className="champion-items">
                    {items.map((item, index) => <ItemIcon key={`${item}-${index}`} id={item} size="xs" />)}
                </div>
            }
            {showName && <span className="champion-name">{name}</span>}
        </div>
    )
}

/** Trait hexagon coloured by tier (bronze, silver, gold, prismatic). Hovering shows what it does. */
export function TraitBadge({ id, style, units, showName = false })
{
    const trait = useStatic().traits[id]
    const name = useI18n().nameOf(trait, id)
    return (
        <span className={`trait trait-style-${style}`} data-tip={`trait:${id}:${units}`} aria-label={`${name} (${units})`}>
            <span className="trait-hex">
                {trait?.icon && <img src={trait.icon} alt="" loading="lazy" />}
            </span>
            <span className="trait-count">{units}</span>
            {showName && <span className="trait-name">{name}</span>}
        </span>
    )
}

export function TierBadge({ tier, size = 'md' })
{
    return <span className={`tier-badge tier-${tier} tier-badge-${size}`}>{tier}</span>
}

/** Small padlock for champions that have to be unlocked during the game. */
export function LockIcon()
{
    return (
        <svg className="lock-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h.5Zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0v2Z" />
        </svg>
    )
}
