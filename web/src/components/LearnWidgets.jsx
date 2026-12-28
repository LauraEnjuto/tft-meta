import { useState } from 'react'
import { useStatic } from '../data/StaticContext.js'
import { useI18n } from '../data/i18n.js'
import { compHref } from '../data/useHashRoute.js'
import { ChampionIcon, ItemIcon, TraitBadge } from './Icons.jsx'
import { FirstGame, Positioning } from './LearnGameWidgets.jsx'

/** Shop odds per level for Set 19 (cost 1..5, in %). */
const SHOP_ODDS = {
    3: [75, 25, 0, 0, 0], 4: [55, 30, 15, 0, 0], 5: [45, 33, 20, 2, 0], 6: [30, 40, 25, 5, 0],
    7: [16, 30, 43, 10, 1], 8: [15, 20, 32, 30, 3], 9: [10, 17, 25, 33, 15], 10: [5, 10, 20, 40, 25]
}

/** Stage 2 as a row of rounds, with what each one is. */
function Stages()
{
    const { t } = useI18n()
    const rounds = [
        ['2-1', 'augment'], ['2-2', 'pvp'], ['2-3', 'pvp'], ['2-4', 'carousel'],
        ['2-5', 'pvp'], ['2-6', 'pvp'], ['2-7', 'monsters']
    ]
    return (
        <div className="learn-widget">
            <div className="stage-strip">
                {rounds.map(([round, kind]) =>
                    <div key={round} className={`stage-round round-${kind}`}>
                        <strong>{round}</strong>
                        <span>{t(`learn_round_${kind}`)}</span>
                    </div>
                )}
            </div>
            <p className="learn-caption">{t('learn_stagesCaption')}</p>
        </div>
    )
}

/** Buy copies of a 1-cost and watch them merge into 2 and 3 stars. */
function StarUp()
{
    const { t } = useI18n()
    const staticData = useStatic()
    const [copies, setCopies] = useState(0)
    const champion = Object.values(staticData.champions).find((c) => c.cost === 1 && !c.unlock)
    const stars = copies >= 9 ? 3 : copies >= 3 ? 2 : 1
    const loose = copies >= 9 ? 0 : copies % 3
    const twoStars = copies >= 9 ? 0 : Math.floor(copies / 3)

    return (
        <div className="learn-widget starup">
            <div className="starup-row">
                {copies >= 9 && <StarUnit id={champion.id} stars={3} />}
                {Array.from({ length: twoStars }, (_, i) => <StarUnit key={`2-${i}`} id={champion.id} stars={2} />)}
                {Array.from({ length: loose }, (_, i) => <StarUnit key={`1-${i}`} id={champion.id} stars={1} />)}
                {copies === 0 && <span className="learn-caption">{t('learn_starEmpty')}</span>}
            </div>
            <p className="learn-caption">{t('learn_starStatus', { copies, stars: copies ? stars : 0 })}</p>
            <div className="learn-buttons">
                <button type="button" className="learn-btn active" disabled={copies >= 9} onClick={() => setCopies(copies + 1)}>
                    {t('learn_buyCopy')}
                </button>
                <button type="button" className="learn-btn" onClick={() => setCopies(0)}>{t('learn_reset')}</button>
            </div>
        </div>
    )
}

function StarUnit({ id, stars })
{
    return (
        <div className={`star-unit star-unit-${stars}`}>
            <span className="star-mark">{'★'.repeat(stars)}</span>
            <ChampionIcon id={id} size={stars === 3 ? 'lg' : 'md'} />
        </div>
    )
}

/** Slider for saved gold showing the interest and the total income next round. */
function Interest()
{
    const { t } = useI18n()
    const [gold, setGold] = useState(30)
    const interest = Math.min(5, Math.floor(gold / 10))
    return (
        <div className="learn-widget">
            <label className="interest-label">
                {t('learn_goldSaved')}: <strong className="gold">{gold}</strong>
                <input type="range" min="0" max="70" value={gold} onChange={(e) => setGold(Number(e.target.value))} />
            </label>
            <div className="interest-coins" aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < interest ? 'coin on' : 'coin'}>+1</span>)}
            </div>
            <p className="learn-caption">
                {t('learn_interestResult', { interest, total: 5 + interest })}
                {gold > 50 && ` ${t('learn_interestCap')}`}
                {gold < 50 && gold % 10 === 9 && ` ${t('learn_interestAlmost')}`}
            </p>
        </div>
    )
}

/** Level picker with a stacked bar of shop odds by cost. */
function Odds()
{
    const { t } = useI18n()
    const [level, setLevel] = useState(8)
    const odds = SHOP_ODDS[level]
    return (
        <div className="learn-widget">
            <div className="learn-buttons level-picker" role="group" aria-label={t('learn_level')}>
                {Object.keys(SHOP_ODDS).map((l) =>
                    <button key={l} type="button" className={Number(l) === level ? 'learn-btn active' : 'learn-btn'} onClick={() => setLevel(Number(l))}>
                        {t('learn_level')} {l}
                    </button>
                )}
            </div>
            <div className="odds-bar">
                {odds.map((pct, i) => pct > 0 &&
                    <span key={i} className={`odds-part cost-bg-${i + 1}`} style={{ flexGrow: pct }} title={`${t('cost', { cost: i + 1 })}: ${pct}%`}>
                        {pct >= 6 && `${pct}%`}
                    </span>
                )}
            </div>
            <ul className="odds-legend">
                {odds.map((pct, i) =>
                    <li key={i}><span className={`odds-dot cost-bg-${i + 1}`} />{t('cost', { cost: i + 1 })}: <strong>{pct}%</strong></li>
                )}
            </ul>
        </div>
    )
}

/** Best comp of the current mode, showing its champions and the traits they turn on. */
function TraitExample({ modeData })
{
    const { t, nameOf } = useI18n()
    const staticData = useStatic()
    const comp = modeData?.comps?.[0]
    if(!comp)
        return null
    const carry = staticData.champions[comp.mainCarry]
    return (
        <div className="learn-widget">
            <div className="learn-example-units">
                {comp.units.filter((u) => u.freq >= 0.5).slice(0, 9).map((u) =>
                    <ChampionIcon key={u.id} id={u.id} items={u.id === comp.mainCarry ? u.items : []} showName />
                )}
            </div>
            <div className="learn-example-traits">
                {comp.traits.filter((tr) => tr.freq >= 0.5).map((tr) =>
                    <TraitBadge key={tr.id} id={tr.id} style={tr.style} units={tr.units} showName />
                )}
            </div>
            <p className="learn-caption">
                {t('learn_exampleCarry', { carry: nameOf(carry, comp.mainCarry) })}{' '}
                <a href={compHref(modeData.mode, comp.id)}>{t('learn_exampleOpen')}</a>
            </p>
        </div>
    )
}

/** Diagram of what the Teamwork Cannon sends and how it reloads. */
function Cannon()
{
    const { t } = useI18n()
    const champion = Object.values(useStatic().champions).find((c) => c.cost === 2 && !c.unlock)
    return (
        <div className="learn-widget cannon">
            <div className="cannon-card">
                <span className="cannon-visual" aria-hidden="true"><ChampionIcon id={champion.id} size="sm" /><span className="cannon-arrow">→</span><img className="cannon-partner" src="/assets/tft-augment/DA_DuoQueue.png" alt="" /></span>
                <strong>{t('learn_cannonUnits')}</strong>
                <span>{t('learn_cannonUnitsRule')}</span>
                <span className="cannon-cd">{t('learn_cannonCooldown')}</span>
            </div>
            <div className="cannon-card">
                <span className="cannon-visual" aria-hidden="true"><ItemIcon id="DA_Component_BFSword" size="md" /><span className="cannon-arrow">⇄</span><ItemIcon id="DA_Component_RecurveBow" size="md" /></span>
                <strong>{t('learn_cannonItems')}</strong>
                <span>{t('learn_cannonItemsRule')}</span>
                <span className="cannon-cd">{t('learn_cannonNoCooldown')}</span>
            </div>
        </div>
    )
}

const WIDGETS = {
    stages: Stages, starup: StarUp, interest: Interest, odds: Odds, traitExample: TraitExample, cannon: Cannon,
    positioning: Positioning, firstGame: FirstGame
}

/** Renders an interactive example by name. */
export default function LearnWidget({ name, modeData })
{
    const Widget = WIDGETS[name]
    return Widget ? <Widget modeData={modeData} /> : null
}
