import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { compName, decimal, percent, placeClass } from '../data/format.js'
import { compBoardUnits, compTeamCode } from '../data/teamCode.js'
import { ChampionIcon, TraitBadge } from './Icons.jsx'
import CopyTeamCode from './CopyTeamCode.jsx'
import { TrendBadge } from './Trend.jsx'
import CompPanel from './CompPanel.jsx'

/** Items shown under a unit: the carry's most played build, else nothing. */
function carryItems(comp, unitId)
{
    const carry = comp.carries.find((c) => c.id === unitId)
    if(!carry)
        return []
    return carry.builds[0]?.items ?? carry.items.slice(0, 3).map((i) => i.id)
}

/**
 * One comp inside a tier row: traits, champions (cheapest first) and key stats.
 * Clicking it opens the whole guide right below, without leaving the tier list;
 * double-clicking goes to the comp's own page.
 * Pass `open` and `onToggle` to control it from outside (one open at a time); otherwise it keeps its own state.
 */
export default function CompRow({ comp, modeData, open: openProp, onToggle: onToggleProp })
{
    const [openSelf, setOpenSelf] = useState(false)
    const open = openProp ?? openSelf
    const onToggle = onToggleProp ?? (() => setOpenSelf((v) => !v))
    const mode = modeData.mode
    const staticData = useStatic()
    const i18n = useI18n()
    const { traits: traitInfo } = staticData
    const units = compBoardUnits(comp, staticData)
    const traits = comp.traits.filter((t) => !traitInfo[t.id]?.unique).slice(0, 5)

    const toggleOnKey = (event) =>
    {
        if(event.key === 'Enter' || event.key === ' ')
        {
            event.preventDefault()
            onToggle()
        }
    }

    return (
        <div className={`comp-item ${open ? 'open' : ''}`} id={`comp-${comp.id}`}>
        <div className="comp-row">
            <div className="comp-row-link" role="button" tabIndex={0} aria-expanded={open} onClick={onToggle} onKeyDown={toggleOnKey}
                onDoubleClick={() => { window.location.hash = compHref(mode, comp.id) }} title={i18n.t('compRowHint')}>
                <div className="comp-title">
                    <span className="comp-name">{compName(comp, staticData, i18n)} <TrendBadge trend={comp.trend} /></span>
                    <div className="comp-traits">
                        {traits.map((t) => <TraitBadge key={t.id} {...t} />)}
                    </div>
                </div>
                <div className="comp-units">
                    {units.map((u) =>
                        <ChampionIcon
                            key={u.id}
                            id={u.id}
                            stars={Math.round(u.avgStar)}
                            items={carryItems(comp, u.id)}
                            showName
                        />
                    )}
                </div>
                <dl className="comp-stats">
                    <div>
                        <dt>{i18n.placeLabel(mode)}</dt>
                        <dd className={placeClass(comp.avgPlace, mode)}>{decimal(comp.avgPlace, i18n.locale)}</dd>
                    </div>
                    <div>
                        <dt>{i18n.topLabel(mode)}</dt>
                        <dd>{percent(comp.topRate)}</dd>
                    </div>
                    <div>
                        <dt>{i18n.t('winRate')}</dt>
                        <dd>{percent(comp.winRate)}</dd>
                    </div>
                    <div>
                        <dt>{i18n.t('games')}</dt>
                        <dd>{comp.games}</dd>
                    </div>
                </dl>
                <span className="comp-toggle" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
            </div>
            <CopyTeamCode code={compTeamCode(comp, staticData)} />
        </div>
        {open && <CompPanel comp={comp} modeData={modeData} />}
        </div>
    )
}
