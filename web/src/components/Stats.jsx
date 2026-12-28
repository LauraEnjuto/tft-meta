import { useI18n } from '../data/i18n.js'
import { decimal, placeClass } from '../data/format.js'

/** Big number with a label, for the stat grids. */
export function Stat({ label, value, className = '' })
{
    return (
        <div className="stat">
            <span className="stat-label">{label}</span>
            <span className={`stat-value ${className}`}>{value}</span>
        </div>
    )
}

/** "12 games · 3.45" with the placement coloured. */
export function Sample({ games, avgPlace, mode })
{
    const { t, locale } = useI18n()
    return (
        <span className="sample">
            {t('sample', { games })} · <span className={placeClass(avgPlace, mode)}>{decimal(avgPlace, locale)}</span>
        </span>
    )
}
