import { useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { compName } from '../data/format.js'
import { ChampionIcon, TierBadge } from '../components/Icons.jsx'

/** augment id -> comps that list it, best comp first. */
function compsByAugment(comps)
{
    const out = new Map()
    for(const comp of [...comps].sort((a, b) => a.score - b.score))
        for(const augment of comp.augments ?? [])
        {
            if(!out.has(augment.id))
                out.set(augment.id, [])
            out.get(augment.id).push(comp)
        }
    return out
}

/** Every augment of the set with the comps it fits (by affinity, not stats). */
export default function Augments({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const mode = modeData.mode
    const [search, setSearch] = useState('')
    const [onlyWithComps, setOnlyWithComps] = useState(true)
    const text = search.trim().toLowerCase()

    const fits = useMemo(() => compsByAugment(modeData.comps), [modeData])
    const augments = useMemo(() =>
        Object.values(staticData.augments)
            .filter((a) => !onlyWithComps || fits.has(a.id))
            .filter((a) => !text || [a.name, a.nameEn, a.description, a.descriptionEn].some((s) => s?.toLowerCase().includes(text)))
            .sort((a, b) => (fits.get(b.id)?.length ?? 0) - (fits.get(a.id)?.length ?? 0) || i18n.nameOf(a).localeCompare(i18n.nameOf(b), i18n.locale)),
        [staticData, fits, onlyWithComps, text, i18n]
    )

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('augmentsTitle')}</h1>
                    <p>{t('augmentsIntro', { mode: i18n.modeLabel(mode) })}</p>
                </div>
            </section>

            <div className="toolbar">
                <input className="search" type="search" placeholder={t('searchAugment')} value={search} onChange={(event) => setSearch(event.target.value)} />
                <label className="checkbox">
                    <input type="checkbox" checked={onlyWithComps} onChange={(event) => setOnlyWithComps(event.target.checked)} />
                    {t('onlyWithComps')}
                </label>
                <span className="muted">{t('augmentCount', { count: augments.length })}</span>
            </div>

            {augments.length === 0 && <p className="message">{t('noResults')}</p>}

            <ul className="augment-list augment-catalog">
                {augments.map((augment) =>
                    <li key={augment.id} className="augment">
                        {augment.icon && <img className="augment-icon" src={augment.icon} alt="" loading="lazy" />}
                        <div className="augment-text">
                            <span className="augment-name">{i18n.nameOf(augment)}</span>
                            <span className="augment-description">{i18n.lang === 'en' ? augment.descriptionEn : augment.description}</span>
                            {fits.has(augment.id) &&
                                <div className="augment-comps">
                                    <span className="muted">{t('fitsWith')}</span>
                                    {fits.get(augment.id).slice(0, 4).map((comp) =>
                                        <a key={comp.id} className="comp-chip" href={compHref(mode, comp.id)}>
                                            <TierBadge tier={comp.tier} size="sm" />
                                            <ChampionIcon id={comp.mainCarry} size="xs" />
                                            {compName(comp, staticData, i18n)}
                                        </a>
                                    )}
                                </div>
                            }
                        </div>
                    </li>
                )}
            </ul>
        </>
    )
}
