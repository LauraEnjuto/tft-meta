import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { suggestedPositions } from './compGuide.js'
import { compBoardUnits } from './teamCode.js'
import { DEMO } from './demo.js'

/** Share of units a comp must keep to reuse the board saved under another id. */
const SAME_COMP_OVERLAP = 0.8

export const BoardsContext = createContext(null)
export const useBoards = () => useContext(BoardsContext)

/**
 * Hand-made board positions (data/board-positions.json, through /api/boards).
 * canEdit is only true on the computer that runs the web; the server checks it again when saving.
 */
export function useBoardsState()
{
    const [state, setState] = useState({ canEdit: false, boards: {} })
    const [editing, setEditing] = useState(false)
    const [failed, setFailed] = useState(false)

    const load = useCallback(() =>
        fetch('/api/boards')
            .then((r) => r.json())
            .then(({ canEdit, boards }) => setState({ canEdit, boards }))
            .catch(() => {}),  // Static build: no server, so nothing to edit
        [])
    useEffect(() =>
    {
        if(!DEMO)
            load()
    }, [load])

    /** Saves one stage of one comp; null positions go back to the suggested ones. */
    const save = useCallback(async (edit) =>
    {
        // Show the move at once, then keep what the server answers
        setState((s) =>
        {
            const stages = { ...s.boards[edit.key]?.stages, [edit.stage]: edit.positions ?? undefined }
            return { ...s, boards: { ...s.boards, [edit.key]: { units: edit.units, stages } } }
        })
        try
        {
            const response = await fetch('/api/boards', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(edit)
            })
            if(!response.ok)
                throw new Error(String(response.status))
            setFailed(false)
        }
        catch
        {
            setFailed(true)
            load()
        }
    }, [load])

    return useMemo(() => ({ ...state, editing: editing && state.canEdit, setEditing, failed, save }), [state, editing, failed, save])
}

function overlap(a, b)
{
    const shared = a.filter((id) => b.includes(id)).length
    return shared / Math.max(1, a.length + b.length - shared)
}

export const boardKey = (mode, comp) => `${mode}/${comp.id}`

/**
 * Key of the saved board for a comp: its own, else the most similar one. Comp ids change with the
 * carry, and the same comp has another id in the other mode.
 */
export function savedKey(boards, mode, comp, unitIds)
{
    const own = boardKey(mode, comp)
    if(boards[own])
        return own
    return Object.entries(boards)
        .map(([key, board]) => ({ key, score: overlap(board.units, unitIds) }))
        .filter((x) => x.score >= SAME_COMP_OVERLAP)
        .sort((a, b) => b.score - a.score)[0]?.key ?? null
}

/** Units of one stage: the final board from our games, the earlier ones from its written plan. */
export function stageUnits(comp, stage, staticData)
{
    if(stage === 'final')
        return compBoardUnits(comp, staticData)
    return (comp.plan?.[stage] ?? []).map((id) => ({ id, avgStar: 0, items: [] }))
}

/** Champions of one stage on their hexes: saved by hand first, then by role. */
export function placedBoard({ comp, stage, units, modeData, staticData, boards })
{
    const unitIds = compBoardUnits(comp, staticData).map((u) => u.id)
    const saved = boards[savedKey(boards, modeData.mode, comp, unitIds)]?.stages[stage]
    return { placed: suggestedPositions(units, comp, modeData, saved), custom: Boolean(saved) }
}

/** Final board as "id@row.col" tokens, to open it in the team builder exactly as shown. */
export function builderTokens(comp, modeData, staticData, boards)
{
    const units = compBoardUnits(comp, staticData)
    const { placed } = placedBoard({ comp, stage: 'final', units, modeData, staticData, boards })
    return placed.map((p) => `${p.unit.id}@${p.row}.${p.col}`)
}
