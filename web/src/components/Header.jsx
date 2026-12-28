import { MODES, routeHref, tierListHref } from '../data/useHashRoute.js'
import { LANGUAGES, useI18n } from '../data/i18n.js'
import { useBoards } from '../data/boards.js'
import { DEMO } from '../data/demo.js'
import { number, shortDate, timeAgo } from '../data/format.js'

/** Menu entries: [page, label key]. Detail pages highlight their list. */
const NAV = [
    ['tierlist', 'navComps'],
    ['champions', 'navChampions'],
    ['items', 'navItems'],
    ['opener', 'navOpener'],
    ['augments', 'navAugments'],
    ['traits', 'navTraits'],
    ['builder', 'navBuilder'],
    ['player', 'navPlayer'],
    ['learn', 'navLearn']
].filter(([page]) => !DEMO || page !== 'player')
const PARENT_PAGE = { comp: 'tierlist', champion: 'champions' }

/** Same page in the other mode. Comp ids differ per mode, so a comp goes back to the tier list. */
function modeHref(mode, route)
{
    if(route.page === 'comp')
        return tierListHref(mode)
    // The builder keeps its board in the URL and in localStorage, so the bare page is enough
    return routeHref(mode, route.page, route.page === 'builder' ? null : route.id)
}

/** Top bar: title, patch info, Solo Q / Double Up and language switches, and the page menu. */
export default function Header({ meta, route })
{
    const i18n = useI18n()
    const { t } = i18n
    const { mode } = route
    const { canEdit, editing, setEditing } = useBoards()
    const activePage = PARENT_PAGE[route.page] ?? route.page

    return (
        <header className="header">
            <div className="header-inner">
                <a className="logo" href={tierListHref(mode)}>
                    <span className="logo-mark">TFT</span> Meta
                </a>
                <div className="patch-info">
                    <span className="patch-pill" title={meta.patchMixed[mode] ? t('patchMixedHint') : undefined}>
                        {meta.patch
                            ? `${t('patch')} ${meta.patch}`
                            : meta.patchStart ? t('patchFrom', { date: shortDate(meta.patchStart, i18n.locale) }) : t('patch')}
                        {meta.patchMixed[mode] && ' *'}
                    </span>
                    <span>{t('set')} {meta.setNumber}</span>
                    <span>{t('matches', { count: number(meta.matches[mode] ?? 0, i18n.locale) })}</span>
                    <span title={meta.lastGameAt ?? undefined}>{t('lastGame', { when: timeAgo(meta.lastGameAt, i18n) })}</span>
                </div>
                <nav className="switch mode-switch">
                    {MODES.map((m) =>
                        <a key={m} href={modeHref(m, route)} className={m === mode ? 'active' : ''}>
                            {i18n.modeLabel(m)}
                        </a>
                    )}
                </nav>
                {canEdit &&
                    <button type="button" aria-pressed={editing} className={`editor-toggle ${editing ? 'active' : ''}`} title={t('editorToggleHint')} onClick={() => setEditing(!editing)}>
                        {t('editorToggle')}
                    </button>
                }
                <div className="switch lang-switch">
                    {LANGUAGES.map((l) =>
                        <button key={l} type="button" className={l === i18n.lang ? 'active' : ''} onClick={() => i18n.setLang(l)}>
                            {l.toUpperCase()}
                        </button>
                    )}
                </div>
            </div>
            <nav className="nav">
                <div className="nav-inner">
                    {NAV.map(([page, label]) =>
                        <a key={page} href={routeHref(mode, page)} className={page === activePage ? 'active' : ''}>
                            {t(label)}
                        </a>
                    )}
                </div>
            </nav>
        </header>
    )
}
