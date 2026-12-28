import { useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { TIERS, compName } from '../data/format.js'
import { TierBadge } from '../components/Icons.jsx'
import CompRow from '../components/CompRow.jsx'
import { TrendSummary } from '../components/Trend.jsx'
import { routeHref } from '../data/useHashRoute.js'

/** True when the search text matches the comp name, a champion or a trait (in either language). */
function matches(comp, text, staticData, i18n)
{
    if(!text)
        return true
    const entries = [
        ...comp.units.map((u) => staticData.champions[u.id]),
        ...comp.traits.map((t) => staticData.traits[t.id])
    ]
    const names = [compName(comp, staticData, i18n), ...entries.flatMap((e) => [e?.name ?? '', e?.nameEn ?? ''])]
    return names.some((name) => name.toLowerCase().includes(text))
}

/** Comps grouped in S..D rows, best score first inside each row. */
export default function TierList({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const [search, setSearch] = useState('')
    // One comp open at a time; it stays open when coming back from another page
    const [open, setOpen] = useState(() => sessionStorage.getItem(`open-${modeData.mode}`))
    const mode = modeData.mode

    const toggle = (compId) =>
    {
        const next = open === compId ? null : compId
        setOpen(next)
        if(next)
            sessionStorage.setItem(`open-${mode}`, next)
        else
            sessionStorage.removeItem(`open-${mode}`)
        // Keep the clicked row at the top once the previous one has closed
        requestAnimationFrame(() => document.getElementById(`comp-${compId}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    }
    const modeLabel = i18n.modeLabel(mode)
    const text = search.trim().toLowerCase()

    const rows = useMemo(() =>
        TIERS.map((tier) => ({
            tier,
            comps: modeData.comps.filter((c) => c.tier === tier && matches(c, text, staticData, i18n))
        })),
        [modeData, text, staticData, i18n]
    )

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('tierListTitle', { mode: modeLabel })}</h1>
                    <p>
                        {t('tierListIntro')}
                        {mode === 'double_up' && ` ${t('tierListIntroDoubleUp')}`}
                    </p>
                    <a className="learn-hint" href={routeHref(mode, 'learn')}>{t('learn_hint')}</a>
                </div>
                <input
                    className="search"
                    type="search"
                    placeholder={t('search')}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
            </section>

            <TrendSummary modeData={modeData} />

            {modeData.comps.length === 0 &&
                <p className="message">{t('notEnoughData', { mode: modeLabel })}</p>
            }

            {rows.filter((row) => row.comps.length).map((row) =>
                <section key={row.tier} className={`tier-row tier-row-${row.tier}`}>
                    <TierBadge tier={row.tier} size="lg" />
                    <div className="tier-comps">
                        {row.comps.map((comp) =>
                            <CompRow key={comp.id} comp={comp} modeData={modeData} open={open === comp.id} onToggle={() => toggle(comp.id)} />
                        )}
                    </div>
                </section>
            )}

            <p className="footnote">{t('tierListFootnote', { min: modeData.minGames, boards: modeData.boards })}</p>
        </>
    )
}
