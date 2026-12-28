import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { ChampionIcon, ItemIcon } from './Icons.jsx'

/** Small icon for what links an augment to the comp (trait, champion or item). */
function Reason({ type, id })
{
    const staticData = useStatic()
    const { nameOf } = useI18n()

    if(type === 'champion')
        return <ChampionIcon id={id} size="xs" />
    if(type === 'item')
        return <ItemIcon id={id} size="xs" />

    const trait = staticData.traits[id]
    const name = nameOf(trait, id)
    return (
        <span className="trait trait-style-2" title={name}>
            <span className="trait-hex trait-hex-sm">{trait?.icon && <img src={trait.icon} alt={name} />}</span>
        </span>
    )
}

/** Augments related to a comp by affinity, with what they have in common. */
export default function AugmentList({ augments })
{
    const staticData = useStatic()
    const { t, nameOf, lang } = useI18n()

    if(!augments?.length)
        return <p className="muted">{t('noAugments')}</p>

    return (
        <ul className="augment-list">
            {augments.map(({ id, reasons }) =>
            {
                const augment = staticData.augments[id]
                const description = lang === 'en' ? augment?.descriptionEn : augment?.description
                return (
                    <li key={id} className="augment">
                        {augment?.icon && <img className="augment-icon" src={augment.icon} alt="" loading="lazy" />}
                        <div className="augment-text">
                            <span className="augment-name">{nameOf(augment, id)}</span>
                            <span className="augment-description">{description}</span>
                        </div>
                        <div className="augment-reasons" title={t('augmentReasons')}>
                            {reasons.map((reason) => <Reason key={`${reason.type}-${reason.id}`} {...reason} />)}
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}
