import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'

export const EMPTY_FILTERS = { text: '', cost: 0, trait: '' }

/** Champions of the set that pass the filters, cheapest first then by name. */
export function filterChampions(staticData, filters, lang)
{
    const text = filters.text.trim().toLowerCase()
    const traitNames = (champion) => champion.traits.flatMap((id) => [staticData.traits[id]?.name ?? '', staticData.traits[id]?.nameEn ?? ''])

    return Object.values(staticData.champions)
        .filter((c) => !filters.cost || Math.min(c.cost, 6) === filters.cost)
        .filter((c) => !filters.trait || c.traits.includes(filters.trait))
        .filter((c) => !text || [c.name, c.nameEn, ...traitNames(c)].some((name) => name.toLowerCase().includes(text)))
        .sort((a, b) => a.cost - b.cost || (lang === 'en' ? a.nameEn : a.name).localeCompare(lang === 'en' ? b.nameEn : b.name))
}

/** Search box, cost buttons (1-5 and 6+) and trait dropdown. */
export default function ChampionFilters({ filters, onChange })
{
    const staticData = useStatic()
    const { t, nameOf, locale } = useI18n()
    const costs = [...new Set(Object.values(staticData.champions).map((c) => Math.min(c.cost, 6)))].sort((a, b) => a - b)
    const traits = Object.values(staticData.traits)
        .filter((trait) => !trait.unique)
        .sort((a, b) => nameOf(a).localeCompare(nameOf(b), locale))
    const set = (key, value) => onChange({ ...filters, [key]: value })

    return (
        <div className="filters">
            <input
                className="search"
                type="search"
                placeholder={t('searchChampion')}
                value={filters.text}
                onChange={(event) => set('text', event.target.value)}
            />
            <div className="switch cost-filter">
                <button type="button" className={filters.cost === 0 ? 'active' : ''} onClick={() => set('cost', 0)}>{t('all')}</button>
                {costs.map((cost) =>
                    <button key={cost} type="button" className={`cost-button cost-text-${cost} ${filters.cost === cost ? 'active' : ''}`} onClick={() => set('cost', cost)}>
                        {cost === 6 ? '6+' : cost}
                    </button>
                )}
            </div>
            <select className="select" value={filters.trait} onChange={(event) => set('trait', event.target.value)}>
                <option value="">{t('allTraits')}</option>
                {traits.map((trait) => <option key={trait.id} value={trait.id}>{nameOf(trait)}</option>)}
            </select>
        </div>
    )
}
