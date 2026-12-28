import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { builderHref, compHref } from '../data/useHashRoute.js'
import { builderTokens, useBoards } from '../data/boards.js'
import { compTeamCode } from '../data/teamCode.js'
import { ItemIcon } from './Icons.jsx'
import QuickTab from './CompQuick.jsx'
import AugmentList from './AugmentList.jsx'
import CopyTeamCode from './CopyTeamCode.jsx'
import { Sample } from './Stats.jsx'
import { Partners } from './CompBody.jsx'
import { ChampionsTab, ItemsTab } from './CompStatsTabs.jsx'

const TABS = ['quick', 'items', 'champions', 'augments']

/** Augments, emblems and (Double Up) best partners. */
function AugmentsTab({ comp, modeData })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const mode = modeData.mode
    return (
        <div className="augments-tab">
            <section>
                <h4>{t('relatedAugments')}</h4>
                <AugmentList augments={comp.augments} />
            </section>
            <section>
                <h4>{t('emblems')}</h4>
                {comp.emblems.length === 0 && <p className="muted">{t('noEmblems')}</p>}
                <ul className="item-list">
                    {comp.emblems.map((emblem) =>
                        <li key={emblem.id}>
                            <ItemIcon id={emblem.id} size="sm" />
                            <span>{i18n.nameOf(staticData.items[emblem.id], emblem.id)}</span>
                            <Sample games={emblem.games} avgPlace={emblem.avgPlace} mode={mode} />
                        </li>
                    )}
                </ul>
                {mode === 'double_up' &&
                    <>
                        <h4>{t('bestPartners')}</h4>
                        <Partners modeData={modeData} compId={comp.id} />
                    </>
                }
            </section>
        </div>
    )
}

/**
 * Compact comp guide with tabs, opened under its row in the tier list (like a drawer).
 * The comp's own page keeps the long version.
 */
export default function CompPanel({ comp, modeData })
{
    const staticData = useStatic()
    const { t } = useI18n()
    const { boards } = useBoards()
    const [tab, setTab] = useState('quick')
    const mode = modeData.mode

    return (
        <div className="comp-panel">
            <nav className="comp-tabs">
                {TABS.map((id) =>
                    <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                        {t(`compTab_${id}`)}
                    </button>
                )}
                <span className="comp-tabs-actions">
                    <CopyTeamCode code={compTeamCode(comp, staticData)} />
                    <a className="button-link small" href={builderHref(mode, builderTokens(comp, modeData, staticData, boards))}>{t('openInBuilder')}</a>
                    <a className="button-link small" href={compHref(mode, comp.id)}>{t('fullPage')}</a>
                </span>
            </nav>
            <div className="comp-tab-body">
                {tab === 'quick' && <QuickTab comp={comp} modeData={modeData} />}
                {tab === 'items' && <ItemsTab comp={comp} mode={mode} />}
                {tab === 'champions' && <ChampionsTab comp={comp} mode={mode} />}
                {tab === 'augments' && <AugmentsTab comp={comp} modeData={modeData} />}
            </div>
        </div>
    )
}
