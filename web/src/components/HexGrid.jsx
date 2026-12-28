import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { BOARD_SIZE } from '../data/compGuide.js'
import { ItemIcon } from './Icons.jsx'

/** Champion inside a hex: stars on top (2★ and 3★), name and items under. */
export function HexChampion({ id, stars = 0, items = [] })
{
    const champion = useStatic().champions[id]
    const name = useI18n().nameOf(champion, id)
    return (
        <>
            {stars >= 2 && <span className={`hex-stars stars-${stars}`}>{'★'.repeat(stars)}</span>}
            <div className={`hex hex-filled cost-bg-${Math.min(champion?.cost ?? 1, 6)}`}>
                <div className="hex-inner">{champion?.icon && <img src={champion.icon} alt={name} loading="lazy" draggable={false} />}</div>
            </div>
            <span className="hex-name">{name}</span>
            {items.length > 0 &&
                <span className="hex-items">{items.map((item, i) => <ItemIcon key={`${item}-${i}`} id={item} size="xs" />)}</span>
            }
        </>
    )
}

/** Empty hex, for cells without a champion. */
export function EmptyHex()
{
    return <div className="hex" />
}

/** The 4x7 board: odd rows shifted half a hex. renderCell(row, col) returns each cell. */
export default function HexGrid({ renderCell })
{
    return (
        <div className="hex-board">
            {Array.from({ length: BOARD_SIZE.rows }, (_, row) =>
                <div key={row} className={`hex-row ${row % 2 ? 'hex-row-offset' : ''}`}>
                    {Array.from({ length: BOARD_SIZE.columns }, (_, col) => renderCell(row, col))}
                </div>
            )}
        </div>
    )
}
