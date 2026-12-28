import { useEffect, useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { builderHref } from '../data/useHashRoute.js'
import { MAX_TEAM_SIZE, compBoardUnits, teamCodeFor } from '../data/teamCode.js'
import { activeTraits, overlap } from '../data/traits.js'
import { freeSpot, roleOf, suggestedPositions } from '../data/compGuide.js'
import { ChampionIcon, TraitBadge } from '../components/Icons.jsx'
import ChampionFilters, { EMPTY_FILTERS, filterChampions } from '../components/ChampionFilters.jsx'
import CopyTeamCode from '../components/CopyTeamCode.jsx'
import CompRow from '../components/CompRow.jsx'
import HexGrid, { EmptyHex, HexChampion } from '../components/HexGrid.jsx'

const STORAGE_KEY = 'builder'
const SIMILAR_MIN_OVERLAP = 0.5
const NO_COMP = { mainCarry: null }

/** "DA_Galio19@0.3" <-> { id, row, col }. Ids without a position are placed automatically. */
const toToken = (p) => `${p.id}@${p.row}.${p.col}`

function parseBoard(text, staticData, modeData)
{
    const board = []
    const pending = []
    for(const token of text.split(',').filter(Boolean))
    {
        const [id, pos] = token.split('@')
        if(!staticData.champions[id] || board.some((p) => p.id === id) || pending.includes(id))
            continue
        const [row, col] = (pos ?? '').split('.').map(Number)
        const free = Number.isInteger(row) && Number.isInteger(col) && !board.some((p) => p.row === row && p.col === col)
        if(free)
            board.push({ id, row, col })
        else
            pending.push(id)
    }
    // Ids alone (e.g. "open in builder" from a comp): use the suggested positioning
    const placed = suggestedPositions(pending.map((id) => ({ id, items: [] })), NO_COMP, modeData)
    const taken = new Set(board.map((p) => `${p.row}.${p.col}`))
    for(const p of placed)
    {
        const spot = taken.has(`${p.row}.${p.col}`) ? freeSpot(taken, p.role) : p
        if(!spot)
            continue
        taken.add(`${spot.row}.${spot.col}`)
        board.push({ id: p.unit.id, row: spot.row, col: spot.col })
    }
    return board.slice(0, MAX_TEAM_SIZE)
}

/** Build a board on the hex grid: click or drag champions in, drag to move, click to remove. */
export default function TeamBuilder({ modeData, id })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const mode = modeData.mode
    const [board, setBoard] = useState(() => parseBoard(id ?? localStorage.getItem(STORAGE_KEY) ?? '', staticData, modeData))
    const [filters, setFilters] = useState(EMPTY_FILTERS)
    const ids = board.map((p) => p.id)

    // Keep the board in the URL (shareable) and in localStorage, without a page jump
    useEffect(() =>
    {
        const tokens = board.map(toToken)
        localStorage.setItem(STORAGE_KEY, tokens.join(','))
        window.history.replaceState(null, '', builderHref(mode, tokens))
    }, [board, mode])

    const add = (championId, spot = null) => setBoard((b) =>
    {
        if(b.some((p) => p.id === championId) || b.length >= MAX_TEAM_SIZE)
            return b
        const taken = new Set(b.map((p) => `${p.row}.${p.col}`))
        const target = spot && !taken.has(`${spot.row}.${spot.col}`)
            ? spot
            : freeSpot(taken, roleOf({ id: championId, items: [] }, modeData))
        return target ? [...b, { id: championId, ...target }] : b
    })
    const remove = (championId) => setBoard((b) => b.filter((p) => p.id !== championId))
    // Moving onto another champion swaps them
    const move = (championId, row, col) => setBoard((b) =>
    {
        const from = b.find((p) => p.id === championId)
        return b.map((p) =>
        {
            if(p.id === championId) return { ...p, row, col }
            if(p.row === row && p.col === col) return { ...p, row: from.row, col: from.col }
            return p
        })
    })
    const arrange = () => setBoard((b) => parseBoard(b.map((p) => p.id).join(','), staticData, modeData))

    const onDrop = (event, row, col) =>
    {
        event.preventDefault()
        const championId = event.dataTransfer.getData('text/plain')
        if(ids.includes(championId))
            move(championId, row, col)
        else if(staticData.champions[championId])
            add(championId, { row, col })
    }
    const dragProps = (championId) => ({
        draggable: true,
        onDragStart: (event) => event.dataTransfer.setData('text/plain', championId)
    })

    const renderCell = (row, col) =>
    {
        const p = board.find((x) => x.row === row && x.col === col)
        const dropProps = { onDragOver: (event) => event.preventDefault(), onDrop: (event) => onDrop(event, row, col) }
        if(!p)
            return <div key={col} className="hex-cell hex-drop" {...dropProps}><EmptyHex /></div>
        return (
            <button
                key={col}
                type="button"
                className="hex-cell hex-button"
                title={t('removeFromBoard', { name: i18n.nameOf(staticData.champions[p.id]) })}
                onClick={() => remove(p.id)}
                {...dropProps}
                {...dragProps(p.id)}
            >
                <HexChampion id={p.id} />
            </button>
        )
    }

    const pool = filterChampions(staticData, filters, i18n.lang)
    const traits = activeTraits(ids, staticData)
    const similar = useMemo(() =>
        ids.length < 3 ? [] : modeData.comps
            .map((comp) => ({ comp, score: overlap(ids, compBoardUnits(comp, staticData).map((u) => u.id)) }))
            .filter((x) => x.score >= SIMILAR_MIN_OVERLAP)
            .sort((a, b) => b.score - a.score || a.comp.score - b.comp.score)
            .slice(0, 4),
        [ids.join(), modeData, staticData]
    )

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('builderTitle')}</h1>
                    <p>{t('builderIntro')}</p>
                </div>
            </section>

            <div className="builder">
                <section className="card builder-board">
                    <div className="builder-board-header">
                        <h2>{t('boardCount', { count: board.length })}</h2>
                        <CopyTeamCode code={teamCodeFor(ids, staticData)} withLabel />
                        {board.length > 1 && <button type="button" className="button-link" onClick={arrange}>{t('autoArrange')}</button>}
                        {board.length > 0 && <button type="button" className="button-link" onClick={() => setBoard([])}>{t('clearBoard')}</button>}
                    </div>
                    <HexGrid renderCell={renderCell} />
                </section>

                <section className="card builder-traits">
                    <h2>{t('activeTraits')}</h2>
                    {traits.length === 0 && <p className="muted">{t('noTraits')}</p>}
                    <ul>
                        {traits.map((trait) =>
                            <li key={trait.id} className={trait.style ? '' : 'inactive'}>
                                <TraitBadge id={trait.id} style={trait.style} units={trait.units} showName />
                                {trait.next && <span className="muted">→ {trait.next}</span>}
                            </li>
                        )}
                    </ul>
                </section>
            </div>

            <div className="toolbar">
                <ChampionFilters filters={filters} onChange={setFilters} />
            </div>
            <div className="builder-pool">
                {pool.map((champion) =>
                    <button
                        key={champion.id}
                        type="button"
                        className={`pool-champion ${ids.includes(champion.id) ? 'picked' : ''}`}
                        onClick={() => ids.includes(champion.id) ? remove(champion.id) : add(champion.id)}
                        {...dragProps(champion.id)}
                    >
                        <ChampionIcon id={champion.id} size="md" showName />
                    </button>
                )}
            </div>

            <h2 className="section-title">{t('similarComps')}</h2>
            {ids.length >= 3 && similar.length === 0 && <p className="muted">{t('noSimilarComps')}</p>}
            <div className="tier-comps">
                {similar.map(({ comp }) => <CompRow key={comp.id} comp={comp} modeData={modeData} />)}
            </div>
        </>
    )
}
