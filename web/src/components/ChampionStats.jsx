import { useI18n } from '../data/i18n.js'
import { decimal } from '../data/format.js'
import AbilityText, { ICONS } from './AbilityText.jsx'

const STATS = ['hp', 'armor', 'mr', 'ad', 'as', 'range']
/** Icon shown next to each base stat (range has none). */
const STAT_ICON = { hp: ICONS.hp, armor: ICONS.armor, mr: ICONS.mr, ad: ICONS.ad, as: ICONS.as }

/** Base stats written by hand in data/texts.json (health, armor, magic resist, AD, attack speed, range). */
export default function ChampionStats({ stats, compact = false })
{
    const { t, locale } = useI18n()
    if(!stats)
        return null
    const shown = STATS.filter((key) => stats[key] !== undefined)
    if(!shown.length)
        return null

    return (
        <dl className={`base-stats ${compact ? 'compact' : ''}`}>
            {shown.map((key) =>
            {
                const Icon = STAT_ICON[key]
                return <div key={key}>
                    <dt>{Icon && <Icon />}{t(`stat_${key}`)}</dt>
                    <dd>{key === 'as' ? decimal(stats[key], locale, 2) : stats[key]}</dd>
                </div>
            })}
        </dl>
    )
}

/** Small pill with the ability's mana, like "30/90". */
export function ManaPill({ mana })
{
    const { t } = useI18n()
    return mana ? <span className="mana-pill" title={t('manaHint')}>{t('mana')} {mana.replace(/\s/g, '')}</span> : null
}

/** The unit the champion turns into with its hero augment: role, ability and stats. */
export function HeroForm({ hero })
{
    const { t, lang } = useI18n()
    if(!hero.ability && !hero.stats && !hero.role)
        return null
    const ability = hero.ability
    return (
        <div className="hero-form">
            {hero.role && <span className="role-pill">{lang === 'en' ? hero.role.en : hero.role.es}</span>}
            {ability &&
                <>
                    <h3 className="ability-heading"><AbilityIcon ability={ability} /><span>{t('abilityTitle')}: {lang === 'en' ? ability.nameEn : ability.name} <ManaPill mana={ability.mana} /></span></h3>
                    <AbilityText text={lang === 'en' ? ability.descEn : ability.desc} scales={ability.scales} />
                </>
            }
            <ChampionStats stats={hero.stats} />
        </div>
    )
}

/** Ability icon saved by hand in public/icons/abilities, when there is one. */
export function AbilityIcon({ ability, size = 'md' })
{
    return ability?.icon ? <img src={ability.icon} alt="" className={`ability-icon ability-icon-${size}`} /> : null
}
