import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { stageUnits } from '../data/boards.js'
import { ChampionIcon } from './Icons.jsx'
import { compStages } from './HexBoard.jsx'

/** Level 9 changes that make sense on our final board: known units out, new units in. */
export function lateSwaps(comp, staticData)
{
    const team = stageUnits(comp, 'final', staticData).map((u) => u.id)
    return (comp.plan?.swaps ?? [])
        .map((s) => ({ out: s.out, in: s.in.filter((id) => !team.includes(id)) }))
        .filter((s) => s.in.length && s.out.every((id) => team.includes(id)))
}

function Units({ ids })
{
    return <span className="plan-units">{ids.map((id) => <ChampionIcon key={id} id={id} size="sm" showName />)}</span>
}

/** Units of each stage (click to see its board) and what to change at level 9. */
export function StagePlan({ comp, stage, onStage })
{
    const staticData = useStatic()
    const { t } = useI18n()
    const swaps = lateSwaps(comp, staticData)

    return (
        <ul className="plan-list">
            {compStages(comp).map((s) =>
                <li key={s}>
                    <button type="button" aria-pressed={s === stage} className={`plan-stage ${s === stage ? 'active' : ''}`} onClick={() => onStage(s)}>
                        <span className="level-badge">{t(`stage_${s}`)}</span>
                        <Units ids={stageUnits(comp, s, staticData).map((u) => u.id)} />
                    </button>
                </li>
            )}
            {swaps.length > 0 &&
                <li className="plan-late">
                    <span className="level-badge">{t('stage_late')}</span>
                    {swaps.map((swap) =>
                        <span key={`${swap.out}-${swap.in}`} className="plan-swap">
                            {swap.out.length ? <><Units ids={swap.out} /><span className="level-plus">→</span></> : <span className="level-plus">+</span>}
                            <Units ids={swap.in} />
                        </span>
                    )}
                    {swaps.some((s) => s.in.length > Math.max(1, s.out.length)) && <span className="muted plan-note">{t('planPickOne')}</span>}
                </li>
            }
        </ul>
    )
}
