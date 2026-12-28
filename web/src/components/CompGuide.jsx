import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref } from '../data/useHashRoute.js'
import { itemPriority, playstyle, starterUnits } from '../data/compGuide.js'
import { ChampionIcon, ItemIcon } from './Icons.jsx'

/** Natural list in the current language: "a, b y c" / "a, b and c". */
function listOf(names, i18n)
{
    return new Intl.ListFormat(i18n.lang, { type: 'conjunction' }).format(names)
}

/** Play style tags (reroll or level) plus a short description written from the data. */
export function CompSummary({ comp })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const style = playstyle(comp, staticData)
    const name = (id) => i18n.nameOf(staticData.champions[id], id)
    const items = itemPriority(comp, 3).map((id) => i18n.nameOf(staticData.items[id], id))

    const description = [
        style.reroll
            ? t('guideReroll', { units: listOf(style.threeStars.map(name), i18n) })
            : t('guideLevel', { trait: i18n.nameOf(staticData.traits[comp.primaryTrait], ''), level: style.level }),
        t('guideCarry', { carry: name(comp.mainCarry) }),
        items.length ? t('guideItems', { items: listOf(items, i18n) }) : '',
        style.reroll ? t('guideRerollLevel', { level: style.level }) : ''
    ].filter(Boolean).join(' ')

    return (
        <>
            <div className="guide-tags">
                {style.reroll && <span className="guide-tag tag-reroll">{t('tagReroll')}</span>}
                {style.reroll && <span className="guide-tag tag-stars">{t('tagThreeStars')}</span>}
                <span className="guide-tag tag-level">{t('tagLevel', { level: style.level })}</span>
            </div>
            <p className="guide-description">{description}</p>
        </>
    )
}

/** Three small cards: cheap units to start with, item priority and top augments. */
export function GuideCards({ comp, mode })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const priority = itemPriority(comp)
    const augments = (comp.augments ?? []).slice(0, 3)

    return (
        <div className="guide-cards">
            <section className="card guide-card">
                <h2>{t('guideStart')}</h2>
                <div className="guide-row">
                    {starterUnits(comp, staticData).map((u) =>
                        <a key={u.id} href={championHref(mode, u.id)}><ChampionIcon id={u.id} size="md" showName /></a>
                    )}
                </div>
                <p className="muted">{t('guideStartHint')}</p>
            </section>

            <section className="card guide-card">
                <h2>{t('guidePriority')}</h2>
                <div className="guide-row priority">
                    {priority.map((id, i) =>
                        <span key={id} className="priority-step">
                            {i > 0 && <span className="priority-arrow">›</span>}
                            <ItemIcon id={id} size="lg" />
                        </span>
                    )}
                </div>
                <p className="muted">{t('guidePriorityHint')}</p>
            </section>

            <section className="card guide-card">
                <h2>{t('guideAugments')}</h2>
                <div className="guide-row">
                    {augments.map((a) =>
                    {
                        const augment = staticData.augments[a.id]
                        const name = i18n.nameOf(augment, a.id)
                        const text = i18n.lang === 'en' ? augment?.descriptionEn : augment?.description
                        return augment?.icon && <img key={a.id} className="guide-augment" src={augment.icon} alt={name} title={`${name}\n${text ?? ''}`} />
                    })}
                </div>
                <p className="muted">{t('guideAugmentsHint')}</p>
            </section>
        </div>
    )
}
