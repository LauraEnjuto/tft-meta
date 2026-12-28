import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref } from '../data/useHashRoute.js'
import { boardKey, placedBoard, savedKey, stageUnits, useBoards } from '../data/boards.js'
import usePointerDrag from '../data/usePointerDrag.js'
import { compBoardUnits } from '../data/teamCode.js'
import { TraitBadge } from './Icons.jsx'
import HexGrid, { EmptyHex, HexChampion } from './HexGrid.jsx'

const STAGES = ['early', 'mid', 'final']

/** Stages the comp has a board for. */
export const compStages = (comp) => STAGES.filter((s) => s === 'final' || comp.plan?.[s]?.length)

/**
 * Board of a comp with a tab per stage (early, mid, final). In editor mode champions are moved by
 * dragging, or by clicking one and then its new hex; every move is saved.
 * Pass `stage` and `onStage` to control the stage from outside.
 */
export default function HexBoard({ comp, modeData, compact = false, stage: stageProp, onStage })
{
    const staticData = useStatic()
    const { t, nameOf } = useI18n()
    const { boards, editing, failed, save } = useBoards()
    const [stageSelf, setStageSelf] = useState('final')
    const [selected, setSelected] = useState(null)
    const stage = stageProp ?? stageSelf
    const units = stageUnits(comp, stage, staticData)
    const { placed, custom } = placedBoard({ comp, stage, units, modeData, staticData, boards })

    const pickStage = (next) =>
    {
        setSelected(null)
        setStageSelf(next)
        onStage?.(next)
    }

    const unitIds = compBoardUnits(comp, staticData).map((u) => u.id)
    const saveStage = (positions) =>
        save({ key: savedKey(boards, modeData.mode, comp, unitIds) ?? boardKey(modeData.mode, comp), units: unitIds, stage, positions })

    // Moving onto another champion swaps them
    const move = (id, row, col) =>
    {
        setSelected(null)
        const from = placed.find((p) => p.unit.id === id)
        if(!from || (from.row === row && from.col === col))
            return
        saveStage(Object.fromEntries(placed.map((p) =>
        {
            if(p === from) return [id, [row, col]]
            if(p.row === row && p.col === col) return [p.unit.id, [from.row, from.col]]
            return [p.unit.id, [p.row, p.col]]
        })))
    }

    const { drag, begin, wasDrag } = usePointerDrag(move)

    const renderEditCell = (row, col, p) =>
    {
        const id = p?.unit.id
        const dragged = Boolean(id) && drag?.id === id
        return (
            <button
                key={col}
                type="button"
                data-hex={`${row}.${col}`}
                className={`hex-cell hex-button hex-drop ${id && id === selected ? 'hex-selected' : ''} ${dragged ? 'hex-dragged' : ''}`}
                style={dragged ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined}
                aria-label={t('editorCell', { row: row + 1, col: col + 1, name: id ? nameOf(staticData.champions[id], id) : t('editorEmpty') })}
                aria-pressed={Boolean(id) && id === selected}
                onPointerDown={id ? (event) => begin(event, id) : undefined}
                onClick={() =>
                {
                    if(wasDrag())
                        return
                    if(selected)
                        move(selected, row, col)
                    else
                        setSelected(id ?? null)
                }}
            >
                {p ? <HexChampion id={id} stars={Math.round(p.unit.avgStar)} items={p.unit.items} /> : <EmptyHex />}
            </button>
        )
    }

    const renderCell = (row, col) =>
    {
        const p = placed.find((x) => x.row === row && x.col === col)
        if(editing)
            return renderEditCell(row, col, p)
        if(!p)
            return <div key={col} className="hex-cell"><EmptyHex /></div>
        const name = nameOf(staticData.champions[p.unit.id], p.unit.id)
        return (
            <a key={col} className="hex-cell" href={championHref(modeData.mode, p.unit.id)} title={`${name} · ${t(`role_${p.role}`)}`}>
                <HexChampion id={p.unit.id} stars={Math.round(p.unit.avgStar)} items={p.unit.items} />
            </a>
        )
    }

    const stages = compStages(comp)
    const board = (
        <>
            {stages.length > 1 &&
                <div className="stage-tabs" role="group" aria-label={t('stageTabs')}>
                    {stages.map((s) =>
                        <button key={s} type="button" aria-pressed={s === stage} className={s === stage ? 'active' : ''} onClick={() => pickStage(s)}>
                            {t(`stage_${s}`)}
                        </button>
                    )}
                </div>
            }
            {editing &&
                <div className="editor-bar">
                    <span className={failed ? 'editor-error' : ''} role="status">
                        {t(failed ? 'editorFailed' : custom ? 'editorSaved' : 'editorHint')}
                    </span>
                    {custom && <button type="button" className="button-link small" onClick={() => saveStage(null)}>{t('editorReset')}</button>}
                </div>
            }
            <HexGrid renderCell={renderCell} />
        </>
    )

    if(compact)
        return <div className={`hex-compact ${editing ? 'hex-editing' : ''}`}>{board}</div>

    return (
        <section className={`card ${editing ? 'hex-editing' : ''}`}>
            <h2>{t('positioning')}</h2>
            <p className="muted">{t(custom ? 'positioningCustom' : 'positioningHint')}</p>
            {stage === 'final' &&
                <div className="comp-traits board-traits">
                    {comp.traits.filter((trait) => trait.style > 0).map((trait) => <TraitBadge key={trait.id} {...trait} />)}
                </div>
            }
            {board}
        </section>
    )
}
