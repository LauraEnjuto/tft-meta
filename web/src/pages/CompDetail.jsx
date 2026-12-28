import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { builderHref, tierListHref } from '../data/useHashRoute.js'
import { builderTokens, useBoards } from '../data/boards.js'
import { compTeamCode } from '../data/teamCode.js'
import { compName } from '../data/format.js'
import { TierBadge, TraitBadge } from '../components/Icons.jsx'
import CopyTeamCode from '../components/CopyTeamCode.jsx'
import { CompSummary } from '../components/CompGuide.jsx'
import CompBody from '../components/CompBody.jsx'

export default function CompDetail({ modeData, id: compId })
{
    const staticData = useStatic()
    const i18n = useI18n()
    const { t } = i18n
    const mode = modeData.mode
    const { boards } = useBoards()
    const modeLabel = i18n.modeLabel(mode)
    const comp = modeData.comps.find((c) => c.id === compId)

    if(!comp)
        return (
            <p className="message">
                {t('compNotFound', { mode: modeLabel })} <a href={tierListHref(mode)}>{t('backLink')}</a>
            </p>
        )

    return (
        <>
            <a className="back-link" href={tierListHref(mode)}>{t('backToTierList', { mode: modeLabel })}</a>

            <section className="comp-hero">
                <TierBadge tier={comp.tier} size="xl" />
                <div>
                    <div className="comp-hero-title">
                        <h1>{compName(comp, staticData, i18n)}</h1>
                        <CopyTeamCode code={compTeamCode(comp, staticData)} withLabel />
                        <a className="button-link" href={builderHref(mode, builderTokens(comp, modeData, staticData, boards))}>
                            {t('openInBuilder')}
                        </a>
                    </div>
                    <CompSummary comp={comp} />
                    <div className="comp-traits">
                        {comp.traits.map((t) => <TraitBadge key={t.id} {...t} showName />)}
                    </div>
                </div>
            </section>

            <CompBody comp={comp} modeData={modeData} />
        </>
    )
}
