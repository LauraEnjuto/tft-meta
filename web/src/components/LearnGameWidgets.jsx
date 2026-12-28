import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { compName, percent } from '../data/format.js'
import { beginnerComps, carryItems, earlyUnits, playstyle, rerollLevel } from '../data/compGuide.js'
import { compBoardUnits } from '../data/teamCode.js'
import { ChampionIcon, ItemIcon, TierBadge } from './Icons.jsx'
import HexBoard from './HexBoard.jsx'
import HexGrid, { EmptyHex } from './HexGrid.jsx'

/** Example boards as "row.column": role. Row 0 is the front line. */
const SETUPS = {
    basic: { '0.2': 'tank', '0.3': 'tank', '0.4': 'tank', '1.1': 'fighter', '1.5': 'fighter', '3.4': 'flex', '3.5': 'flex', '3.6': 'carry' },
    assassins: { '0.3': 'tank', '0.4': 'tank', '1.4': 'fighter', '2.5': 'tank', '2.6': 'fighter', '3.4': 'flex', '3.5': 'flex', '3.6': 'carry' },
    spread: { '0.0': 'tank', '0.3': 'tank', '0.6': 'tank', '1.1': 'fighter', '1.5': 'fighter', '3.0': 'carry', '3.3': 'flex', '3.6': 'carry' }
}

/** Board with roles instead of champions, switching between typical setups. */
export function Positioning()
{
    const { t } = useI18n()
    const [setup, setSetup] = useState('basic')
    const cells = SETUPS[setup]
    return (
        <div className="learn-widget">
            <div className="learn-buttons" role="group">
                {Object.keys(SETUPS).map((key) =>
                    <button key={key} type="button" aria-pressed={key === setup} className={key === setup ? 'learn-btn active' : 'learn-btn'} onClick={() => setSetup(key)}>
                        {t(`learn_setup_${key}`)}
                    </button>
                )}
            </div>
            <p className="board-side">{t('learn_boardEnemy')}</p>
            <div className="hex-compact">
                <HexGrid renderCell={(row, col) =>
                {
                    const role = cells[`${row}.${col}`]
                    return (
                        <div key={col} className="hex-cell">
                            {role ? <div className={`hex hex-role hex-role-${role}`}>{t(`role_${role}`)}</div> : <EmptyHex />}
                        </div>
                    )
                }} />
            </div>
            <ul className="board-legend" aria-hidden="true">
                {['tank', 'fighter', 'flex', 'carry'].map((role) =>
                    <li key={role}><span className={`odds-dot hex-role-${role}`} />{t(`role_${role}`)}</li>
                )}
            </ul>
            <p className="learn-caption">{t(`learn_setupText_${setup}`)}</p>
        </div>
    )
}

/** Item with its name and the two components that make it. */
function ItemRecipe({ id })
{
    const items = useStatic().items
    const { nameOf } = useI18n()
    return (
        <span className="first-item">
            <ItemIcon id={id} size="md" />
            <span>
                <strong>{nameOf(items[id], id)}</strong>
                {items[id]?.recipe && <span className="first-recipe">= {items[id].recipe.map((c, i) => <ItemIcon key={i} id={c} size="xs" />)}</span>}
            </span>
        </span>
    )
}

/**
 * A whole first game written from the data: picks the easiest comps at the top of the current
 * tier list, so it changes by itself with every update.
 */
export function FirstGame({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, nameOf, lang } = i18n
    const options = beginnerComps(modeData, staticData)
    const [picked, setPicked] = useState(null)
    const comp = options.find((c) => c.id === picked) ?? options[0]
    if(!comp)
        return <p className="learn-caption">{t('learn_firstNone')}</p>

    const champions = staticData.champions
    const name = (id) => nameOf(champions[id], id)
    const list = (ids) => new Intl.ListFormat(lang, { type: 'conjunction' }).format(ids.map(name))
    const units = compBoardUnits(comp, staticData)
    const style = playstyle(comp, staticData)
    const locked = units.filter((u) => champions[u.id]?.unlock)
    const ofCost = (min) => units.filter((u) => champions[u.id]?.cost >= min).map((u) => u.id)
    // The most expensive units that the comp really has
    const expensive = (style.reroll ? [4, 3, 1] : [5, 4, 1]).map(ofCost).find((ids) => ids.length) ?? []
    const kind = style.reroll ? 'reroll' : 'level'
    const vars = {
        carry: name(comp.mainCarry),
        low: style.reroll ? rerollLevel(style, staticData) : 6,
        level: style.level,
        stars: list(style.threeStars),
        expensive: list(expensive)
    }

    return (
        <div className="learn-widget first-game">
            <p className="learn-caption">{t('learn_firstPick', { mode: i18n.modeLabel(modeData.mode) })}</p>
            <div className="learn-buttons" role="group">
                {options.map((c) =>
                    <button key={c.id} type="button" aria-pressed={c === comp} className={c === comp ? 'learn-btn active' : 'learn-btn'} onClick={() => setPicked(c.id)}>
                        {compName(c, staticData, i18n)}
                    </button>
                )}
            </div>

            <h3 className="first-title"><TierBadge tier={comp.tier} /> {compName(comp, staticData, i18n)}</h3>
            <p className="learn-caption">{t('learn_firstStats', { top: percent(comp.topRate), topLabel: i18n.topLabel(modeData.mode), games: comp.games })}</p>
            <HexBoard comp={comp} modeData={modeData} compact />

            <ol className="first-steps">
                <li>
                    <h4>{t('learn_first1')}</h4>
                    <p>{t('learn_first1Text')}</p>
                    <div className="first-row">{earlyUnits(comp, units, staticData).map((id) => <ChampionIcon key={id} id={id} showName />)}</div>
                </li>
                <li>
                    <h4>{t('learn_first2', vars)}</h4>
                    <p>{t('learn_first2Text', vars)}</p>
                    <div className="first-row">{carryItems(comp, staticData).map((id) => <ItemRecipe key={id} id={id} />)}</div>
                </li>
                <li>
                    <h4>{t('learn_first3')}</h4>
                    <p>{t(`learn_first3_${kind}`, vars)}</p>
                </li>
                <li>
                    <h4>{t('learn_first4')}</h4>
                    <p>{t(`learn_first4_${kind}`, vars)}</p>
                </li>
                <li>
                    <h4>{t('learn_first5')}</h4>
                    <p>{t('learn_first5Text', vars)}</p>
                </li>
            </ol>

            {locked.length > 0 &&
                <>
                    <p><strong>{t('learn_firstLocked')}</strong></p>
                    <ul className="learn-list">
                        {locked.map((u) => <li key={u.id}><strong>{name(u.id)}</strong>: {champions[u.id].unlock[lang] ?? champions[u.id].unlock.es}</li>)}
                    </ul>
                </>
            }
            <p><a href={compHref(modeData.mode, comp.id)}>{t('learn_exampleOpen')}</a></p>
        </div>
    )
}
