import { useEffect, useMemo, useState } from 'react'
import useGameData from './data/useGameData.js'
import useHashRoute from './data/useHashRoute.js'
import { StaticContext } from './data/StaticContext.js'
import { BoardsContext, useBoardsState } from './data/boards.js'
import { I18nContext, createI18n, initialLanguage } from './data/i18n.js'
import Header from './components/Header.jsx'
import DataWarning from './components/DataWarning.jsx'
import HoverCard from './components/HoverCard.jsx'
import TierList from './pages/TierList.jsx'
import CompDetail from './pages/CompDetail.jsx'
import Champions from './pages/Champions.jsx'
import ChampionDetail from './pages/ChampionDetail.jsx'
import Items from './pages/Items.jsx'
import Augments from './pages/Augments.jsx'
import Traits from './pages/Traits.jsx'
import TeamBuilder from './pages/TeamBuilder.jsx'
import Player from './pages/Player.jsx'
import Opener from './pages/Opener.jsx'
import Learn from './pages/Learn.jsx'

/** Page component for each route page. All of them get the current mode's data and the route id. */
const PAGES = {
    tierlist: TierList,
    comp: CompDetail,
    champions: Champions,
    champion: ChampionDetail,
    items: Items,
    augments: Augments,
    traits: Traits,
    builder: TeamBuilder,
    player: Player,
    opener: Opener,
    learn: Learn
}

export default function App()
{
    const { data, error } = useGameData()
    const route = useHashRoute()
    const boards = useBoardsState()
    const [lang, setLang] = useState(initialLanguage)

    const i18n = useMemo(() => createI18n(lang, (next) =>
    {
        localStorage.setItem('lang', next)
        setLang(next)
    }), [lang])

    // Browser tab title and page language follow the chosen language
    useEffect(() =>
    {
        document.title = i18n.t('siteTitle')
        document.documentElement.lang = lang
    }, [i18n, lang])

    let content
    if(error)
        content = <div className="message message-error">{i18n.t('missingFile', { file: error })}</div>
    else if(!data)
        content = <div className="message">{i18n.t('loading')}</div>
    else
    {
        const modeData = data.modes[route.mode]
        const Page = PAGES[route.page]
        content = (
            <StaticContext.Provider value={data.static}>
                <Header meta={data.meta} route={route} />
                <DataWarning meta={data.meta} status={data.status} />
                <main className="page">
                    <Page key={`${route.page}/${route.id ?? ''}`} modeData={modeData} modes={data.modes} id={route.id} />
                </main>
                <footer className="footer">
                    <p>{i18n.t('footer')}</p>
                    {/* Notice required by Riot's policy for fan projects (Legal Jibber Jabber) */}
                    <p className="legal">{i18n.t('legal')}</p>
                </footer>
                <HoverCard modeData={modeData} />
            </StaticContext.Provider>
        )
    }

    return (
        <I18nContext.Provider value={i18n}>
            <BoardsContext.Provider value={boards}>{content}</BoardsContext.Provider>
        </I18nContext.Provider>
    )
}
