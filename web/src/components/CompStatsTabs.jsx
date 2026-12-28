import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, ItemIcon } from './Icons.jsx'

/** Items worn by the comp's carries, most used first: [{ id, games, avgPlace, by: [{ unit, games, avgPlace }] }]. */
export function compItems(comp)
{
    const byItem = new Map()
    for(const carry of comp.carries ?? [])
        for(const x of carry.items)
        {
            if(!byItem.has(x.id))
                byItem.set(x.id, { id: x.id, games: 0, placeSum: 0, by: [] })
            const entry = byItem.get(x.id)
            entry.games += x.games
            entry.placeSum += x.avgPlace * x.games
            entry.by.push({ unit: carry.id, games: x.games, avgPlace: x.avgPlace })
        }
    return [...byItem.values()]
        .map((e) => ({ id: e.id, games: e.games, avgPlace: e.placeSum / Math.max(1, e.games), by: e.by.sort((a, b) => b.games - a.games) }))
        .sort((a, b) => b.games - a.games)
}

/** Clickable row of the left list. */
function PickRow({ active, onClick, icon, name, rate, avgPlace, mode })
{
    const { t, locale } = useI18n()
    return (
        <button type="button" className={`pick-row ${active ? 'active' : ''}`} onClick={onClick}>
            {icon}
            <span className="pick-row-text">
                <strong>{name}</strong>
                <span>
                    <span className="pick-rate">{percent(Math.min(1, rate), 1)} PR</span>
                    {avgPlace !== null && <> · {t('placeShort')} <span className={placeClass(avgPlace, mode)}>{decimal(avgPlace, locale)}</span></>}
                </span>
            </span>
            <span className="pick-bar" style={{ width: `${Math.min(100, rate * 100)}%` }} />
        </button>
    )
}

/** Items tab: every item of the comp, and which champions use it. */
export function ItemsTab({ comp, mode })
{
    const staticData = useStatic()
    const { t, nameOf, locale } = useI18n()
    const items = compItems(comp)
    const [selected, setSelected] = useState(items[0]?.id)
    const item = items.find((x) => x.id === selected)

    if(!items.length)
        return <p className="muted">{t('noCompItemData')}</p>

    return (
        <div className="split-tab">
            <div className="pick-list">
                {items.map((x) =>
                    <PickRow key={x.id} active={x.id === selected} onClick={() => setSelected(x.id)} mode={mode}
                        icon={<ItemIcon id={x.id} size="md" />} name={nameOf(staticData.items[x.id], x.id)}
                        rate={x.games / comp.games} avgPlace={x.avgPlace} />
                )}
            </div>
            {item &&
                <div className="split-detail">
                    <header className="split-head">
                        <ItemIcon id={item.id} size="lg" />
                        <div>
                            <strong>{nameOf(staticData.items[item.id], item.id)}</strong>
                            <span className="muted">{t('itemUsedIn', { rate: percent(Math.min(1, item.games / comp.games), 1), games: item.games })}</span>
                        </div>
                    </header>
                    <table className="stat-table">
                        <thead><tr><th>{t('champion')}</th><th>PR</th><th>{t('placeShort')}</th><th>{t('games')}</th></tr></thead>
                        <tbody>
                            {item.by.map((row) =>
                            {
                                const unit = comp.units.find((u) => u.id === row.unit)
                                return (
                                    <tr key={row.unit}>
                                        <td><span className="table-name"><ChampionIcon id={row.unit} size="xs" /> {nameOf(staticData.champions[row.unit], row.unit)}</span></td>
                                        <td className="pick-rate">{percent(Math.min(1, row.games / (comp.games * (unit?.freq ?? 1))), 1)}</td>
                                        <td className={placeClass(row.avgPlace, mode)}>{decimal(row.avgPlace, locale)}</td>
                                        <td>{row.games}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            }
        </div>
    )
}

/** Champions tab: every unit, its best items with their impact on placement and its full builds. */
export function ChampionsTab({ comp, mode })
{
    const staticData = useStatic()
    const { t, nameOf, locale } = useI18n()
    const units = [...comp.units].sort((a, b) => b.freq - a.freq)
    const [selected, setSelected] = useState(units[0]?.id)
    const unit = units.find((u) => u.id === selected)
    const carry = comp.carries.find((c) => c.id === selected)
    const unitGames = unit ? comp.games * unit.freq : 0

    return (
        <div className="split-tab">
            <div className="pick-list">
                {units.map((u) =>
                    <PickRow key={u.id} active={u.id === selected} onClick={() => setSelected(u.id)} mode={mode}
                        icon={<ChampionIcon id={u.id} size="sm" />} name={nameOf(staticData.champions[u.id], u.id)}
                        rate={u.freq} avgPlace={null} />
                )}
            </div>
            {unit &&
                <div className="split-detail">
                    <header className="split-head">
                        <ChampionIcon id={unit.id} size="md" stars={Math.round(unit.avgStar)} />
                        <div>
                            <strong>{nameOf(staticData.champions[unit.id], unit.id)}</strong>
                            <span className="muted">
                                {t('unitInComp', { rate: percent(unit.freq, 1), stars: decimal(unit.avgStar, locale, 1) })}
                            </span>
                        </div>
                    </header>
                    {carry
                        ? <>
                            <h4>{t('bestItems')}</h4>
                            <table className="stat-table">
                                <thead><tr><th>{t('item')}</th><th>PR</th><th>{t('placeShort')}</th><th title={t('impactHint')}>{t('impact')}</th></tr></thead>
                                <tbody>
                                    {carry.items.map((x) =>
                                    {
                                        const impact = x.avgPlace - comp.avgPlace
                                        return (
                                            <tr key={x.id}>
                                                <td><span className="table-name"><ItemIcon id={x.id} size="sm" /> {nameOf(staticData.items[x.id], x.id)}</span></td>
                                                <td className="pick-rate">{percent(Math.min(1, x.games / Math.max(1, unitGames)), 1)}</td>
                                                <td className={placeClass(x.avgPlace, mode)}>{decimal(x.avgPlace, locale)}</td>
                                                <td className={impact < 0 ? 'place-great' : 'place-bad'}>{impact < 0 ? '' : '+'}{decimal(impact, locale)}</td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                            {carry.builds.length > 0 &&
                                <>
                                    <h4>{t('fullBuilds')}</h4>
                                    <ul className="build-list compact">
                                        {carry.builds.map((b) =>
                                            <li key={b.items.join()}>
                                                <span className="build-items">{b.items.map((id, i) => <ItemIcon key={`${id}-${i}`} id={id} size="sm" />)}</span>
                                                <span className="muted">{t('sample', { games: b.games })} · <span className={placeClass(b.avgPlace, mode)}>{decimal(b.avgPlace, locale)}</span></span>
                                            </li>
                                        )}
                                    </ul>
                                </>
                            }
                        </>
                        : <>
                            <h4>{t('tankItems')}</h4>
                            {unit.items.length
                                ? <span className="build-items">{unit.items.map((id, i) => <ItemIcon key={`${id}-${i}`} id={id} size="md" />)}</span>
                                : <p className="muted">{t('noUnitItems')}</p>
                            }
                        </>
                    }
                </div>
            }
        </div>
    )
}
