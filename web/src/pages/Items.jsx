import { useMemo, useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { championHref } from '../data/useHashRoute.js'
import { decimal, percent, placeClass } from '../data/format.js'
import { ChampionIcon, ItemIcon } from '../components/Icons.jsx'

const KINDS = ['completed', 'radiant', 'artifact', 'emblem', 'component', 'other']
const MIN_HOLDER_GAMES = 10

/** Components used in recipes (most used first), and a lookup "a|b" -> completed item (order doesn't matter). */
function recipeTable(items)
{
    const byPair = new Map()
    const uses = new Map()
    for(const item of Object.values(items))
    {
        if(item.kind !== 'completed' || item.recipe?.length !== 2)
            continue
        const [a, b] = item.recipe
        byPair.set(`${a}|${b}`, item.id)
        byPair.set(`${b}|${a}`, item.id)
        uses.set(a, (uses.get(a) ?? 0) + 1)
        uses.set(b, (uses.get(b) ?? 0) + 1)
    }
    // Most used components first: spatula and frying pan (emblem recipes are unknown) go last
    const components = [...uses.keys()].filter((id) => items[id]).sort((a, b) => uses.get(b) - uses.get(a) || a.localeCompare(b))
    return { components, byPair }
}

/** Component x component grid: the cell is the item both make. */
function RecipeGrid()
{
    const staticData = useStatic()
    const { components, byPair } = useMemo(() => recipeTable(staticData.items), [staticData])

    return (
        <div className="recipe-grid-wrap">
            <table className="recipe-grid">
                <thead>
                    <tr>
                        <th />
                        {components.map((id) => <th key={id}><ItemIcon id={id} size="sm" /></th>)}
                    </tr>
                </thead>
                <tbody>
                    {components.map((row) =>
                        <tr key={row}>
                            <th><ItemIcon id={row} size="sm" /></th>
                            {components.map((col) =>
                            {
                                const item = byPair.get(`${row}|${col}`)
                                return <td key={col}>{item && <ItemIcon id={item} size="md" />}</td>
                            })}
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    )
}

/** Recipes plus a table of item stats by type. */
export default function Items({ modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t, locale } = i18n
    const mode = modeData.mode
    const [kind, setKind] = useState('completed')
    const [search, setSearch] = useState('')
    const text = search.trim().toLowerCase()

    const kinds = KINDS.filter((k) => modeData.items.some((item) => item.kind === k))
    const rows = useMemo(() =>
        modeData.items
            .filter((item) => item.kind === kind && staticData.items[item.id])
            .filter((item) => !text || [staticData.items[item.id].name, staticData.items[item.id].nameEn].some((n) => n.toLowerCase().includes(text)))
            .sort((a, b) => a.avgPlace - b.avgPlace),
        [modeData, staticData, kind, text]
    )

    return (
        <>
            <section className="page-intro">
                <div>
                    <h1>{t('itemsTitle', { mode: i18n.modeLabel(mode) })}</h1>
                    <p>{t('itemsIntro')}</p>
                </div>
            </section>

            <section className="card">
                <h2>{t('recipesTitle')}</h2>
                <p className="muted">{t('recipesHint')}</p>
                <RecipeGrid />
            </section>

            <div className="toolbar">
                <div className="switch tabs">
                    {kinds.map((k) =>
                        <button key={k} type="button" className={k === kind ? 'active' : ''} onClick={() => setKind(k)}>
                            {t(`kind_${k}`)}
                        </button>
                    )}
                </div>
                <input className="search" type="search" placeholder={t('searchItem')} value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>

            {rows.length === 0 && <p className="message">{t('noResults')}</p>}
            {rows.length > 0 &&
                <div className="table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>{t('navItems')}</th>
                                <th>{t('recipe')}</th>
                                <th>{i18n.placeLabel(mode)}</th>
                                <th>{i18n.topLabel(mode)}</th>
                                <th>{t('games')}</th>
                                <th>{t('bestHolders')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) =>
                            {
                                const item = staticData.items[row.id]
                                const holders = row.holders
                                    .filter((h) => h.games >= MIN_HOLDER_GAMES)
                                    .sort((a, b) => a.avgPlace - b.avgPlace)
                                    .slice(0, 4)
                                return (
                                    <tr key={row.id}>
                                        <td><span className="item-cell"><ItemIcon id={row.id} size="md" />{i18n.nameOf(item)}</span></td>
                                        <td><span className="build-items">{(item.recipe ?? []).map((c, i) => <ItemIcon key={`${c}-${i}`} id={c} size="sm" />)}</span></td>
                                        <td className={placeClass(row.avgPlace, mode)}>{decimal(row.avgPlace, locale)}</td>
                                        <td>{percent(row.topRate)}</td>
                                        <td>{row.games}</td>
                                        <td>
                                            <span className="holders">
                                                {holders.map((h) =>
                                                    <a key={h.id} href={championHref(mode, h.id)} title={`${h.games} · ${decimal(h.avgPlace, locale)}`}>
                                                        <ChampionIcon id={h.id} size="xs" />
                                                    </a>
                                                )}
                                            </span>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            }
        </>
    )
}
