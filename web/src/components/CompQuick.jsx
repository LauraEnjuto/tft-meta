import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { compBoardUnits } from '../data/teamCode.js'
import { ChampionIcon, ItemIcon } from './Icons.jsx'
import { CompSummary } from './CompGuide.jsx'
import HexBoard from './HexBoard.jsx'
import { StagePlan, lateSwaps } from './CompPlan.jsx'
import { compItems } from './CompStatsTabs.jsx'

/** How many copies of each item the final board carries, most first: [{ id, count }]. */
function itemCopies(comp, staticData)
{
    const counts = new Map()
    for(const unit of compBoardUnits(comp, staticData))
        for(const id of unit.items ?? [])
            if(staticData.items[id]?.kind === 'completed')
                counts.set(id, (counts.get(id) ?? 0) + 1)
    const fromBoard = [...counts.entries()].map(([id, count]) => ({ id, count }))
    // Fall back to the carries' most used items when the board has none
    const list = fromBoard.length ? fromBoard : compItems(comp).slice(0, 6).map((x) => ({ id: x.id, count: 1 }))
    return list.sort((a, b) => b.count - a.count).slice(0, 8)
}

/** Units added at level 9 and 10, with how those boards placed. */
function LevelsView({ comp, mode })
{
    const { t, locale } = useI18n()
    const levels = comp.levels ?? []
    if(!levels.length)
        return <p className="muted">{t('levelsNone')}</p>

    return (
        <>
            <p className="muted levels-hint">{t('levelsHint')}</p>
            <ul className="level-list">
                {levels.map((option) =>
                    <li key={option.level}>
                        <span className="level-badge">{t('levelShort', { level: option.level })}</span>
                        <span className="level-adds">
                            <span className="level-plus">+</span>
                            {option.adds.map((a) =>
                                <span key={a.id} className="level-add" title={percent(a.freq)}>
                                    <ChampionIcon id={a.id} size="sm" />
                                    <span>{percent(a.freq)}</span>
                                </span>
                            )}
                        </span>
                        <span className="level-stats">
                            <span className={placeClass(option.avgPlace, mode)}>{decimal(option.avgPlace, locale)}</span>
                            <span className="muted">{t('sample', { games: option.games })}</span>
                        </span>
                    </li>
                )}
            </ul>
        </>
    )
}

/** Quick start: what to play at each stage on the left; board, plan, items and carries on the right. */
export default function QuickTab({ comp, modeData })
{
    const staticData = useStatic()
    const { t } = useI18n()
    const [stage, setStage] = useState('final')
    // Our own numbers only when no plan says what to add at level 9
    const showLevels = !lateSwaps(comp, staticData).length && (comp.levels?.length > 0 || !comp.plan)

    return (
        <div className="quick-tab">
            <div className="quick-left">
                {comp.plan &&
                    <>
                        <h4>{t('planTitle')}</h4>
                        <StagePlan comp={comp} stage={stage} onStage={setStage} />
                    </>
                }
                {showLevels &&
                    <>
                        <h4>{t('viewLevels')}</h4>
                        <LevelsView comp={comp} mode={modeData.mode} />
                    </>
                }
            </div>
            <div className="quick-right">
                <HexBoard comp={comp} modeData={modeData} compact stage={stage} onStage={setStage} />
                <div className="quick-plan"><CompSummary comp={comp} /></div>
                <div className="mini-columns">
                    <section className="mini-card">
                        <h4>{t('guidePriority')}</h4>
                        <div className="mini-row">
                            {itemCopies(comp, staticData).map((x) =>
                                <span key={x.id} className="item-copies">
                                    {x.count > 1 && <span>×{x.count}</span>}
                                    <ItemIcon id={x.id} size="sm" />
                                </span>
                            )}
                        </div>
                    </section>
                    <section className="mini-card">
                        <h4>{t('carryChampions')}</h4>
                        <div className="mini-row">
                            {comp.carries.map((c) =>
                                <ChampionIcon key={c.id} id={c.id} size="sm" items={c.builds[0]?.items ?? c.items.slice(0, 3).map((x) => x.id)} />
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
