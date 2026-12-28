import { useEffect, useState } from 'react'
import { useI18n } from '../data/i18n.js'
import { routeHref } from '../data/useHashRoute.js'
import { useStatic } from '../data/StaticContext.js'
import lessonsEs from '../data/learn/es.js'
import lessonsEn from '../data/learn/en.js'
import { DEMO } from '../data/demo.js'
import LearnWidget from '../components/LearnWidgets.jsx'

const LESSONS = { es: lessonsEs, en: lessonsEn }
const GROUPS = ['start', 'basics', 'double']
const DONE_KEY = 'learnDone'

/** Turns **bold** marks into <strong>. */
function rich(text)
{
    return text.split(/\*\*(.+?)\*\*/g).map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)
}

/** In-game augment artwork used as the lesson icon. */
function LessonIcon({ id, size = 'sm' })
{
    const augment = useStatic().augments[id]
    return augment?.icon ? <img className={`lesson-icon lesson-icon-${size}`} src={augment.icon} alt="" /> : null
}

/** Augments with their artwork, name and why they matter here. */
function AugmentNotes({ augments })
{
    const { nameOf } = useI18n()
    const all = useStatic().augments
    return (
        <ul className="learn-augments">
            {augments.filter(({ id }) => all[id]).map(({ id, note }) =>
                <li key={id}>
                    <LessonIcon id={id} size="md" />
                    <span><strong>{nameOf(all[id], id)}</strong>{rich(note)}</span>
                </li>
            )}
        </ul>
    )
}

function readDone()
{
    try
    {
        return JSON.parse(localStorage.getItem(DONE_KEY)) ?? []
    }
    catch
    {
        return []
    }
}

/** Lessons quote results of real games as `stat`: a whole block (true) or an extra sentence. The demo hides them. */
const visibleBlocks = (lesson) => lesson.blocks.filter((block) => !DEMO || block.stat !== true)
const withStat = (text, block) => !DEMO && typeof block.stat === 'string' ? `${text} ${block.stat}` : text

/** One content block of a lesson. */
function Block({ block, modeData })
{
    const { t } = useI18n()
    if(block.p)
        return <p>{rich(withStat(block.p, block))}</p>
    if(block.list)
        return <ul className="learn-list">{block.list.map((item, i) => <li key={i}>{rich(item)}</li>)}</ul>
    if(block.steps)
        return <ol className="learn-steps">{block.steps.map((item, i) => <li key={i}>{rich(item)}</li>)}</ol>
    if(block.tip)
        return <aside className="learn-note learn-tip"><strong>{t('learn_tip')}</strong> {rich(withStat(block.tip, block))}</aside>
    if(block.warn)
        return <aside className="learn-note learn-warn"><strong>{t('learn_warn')}</strong> {rich(block.warn)}</aside>
    if(block.glossary)
        return (
            <dl className="learn-glossary">
                {block.glossary.map(([term, meaning]) => <div key={term}><dt>{term}</dt><dd>{rich(meaning)}</dd></div>)}
            </dl>
        )
    if(block.augments)
        return <AugmentNotes augments={block.augments} />
    if(block.table)
        return (
            <div className="learn-table-wrap">
                <table className="learn-table">
                    <thead><tr>{block.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                    <tbody>
                        {block.table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}
                    </tbody>
                </table>
            </div>
        )
    if(block.widget)
        return <LearnWidget name={block.widget} modeData={modeData} />
    return null
}

/**
 * "Learn to play": a beginner course split into short lessons, with interactive examples.
 * The open lesson lives in the URL (#/solo/learn/<lesson>) and finished lessons in localStorage.
 */
export default function Learn({ modeData, id })
{
    const i18n = useI18n()
    const { t, lang } = i18n
    const mode = modeData.mode
    const lessons = LESSONS[lang] ?? LESSONS.es
    const fallback = mode === 'double_up' ? 'du-basics' : lessons[0].id
    const index = Math.max(0, lessons.findIndex((l) => l.id === (id ?? fallback)))
    const lesson = lessons[index]
    const [done, setDone] = useState(readDone)

    useEffect(() =>
    {
        window.scrollTo({ top: 0 })
    }, [lesson.id])

    const toggleDone = () =>
    {
        const next = done.includes(lesson.id) ? done.filter((d) => d !== lesson.id) : [...done, lesson.id]
        localStorage.setItem(DONE_KEY, JSON.stringify(next))
        setDone(next)
    }
    const href = (l) => routeHref(mode, 'learn', l.id)
    const prev = lessons[index - 1]
    const next = lessons[index + 1]
    const doneCount = lessons.filter((l) => done.includes(l.id)).length

    return (
        <div className="learn">
            <header className="learn-head">
                <h1>{t('learn_title')}</h1>
                <p className="muted">{t('learn_subtitle')}</p>
                <div className="learn-progress" aria-label={t('learn_progress', { done: doneCount, total: lessons.length })}>
                    <span style={{ width: `${(doneCount / lessons.length) * 100}%` }} />
                </div>
                <p className="learn-progress-text">{t('learn_progress', { done: doneCount, total: lessons.length })}</p>
            </header>

            <div className="learn-layout">
                <nav className="learn-menu" aria-label={t('learn_title')}>
                    {GROUPS.map((group) =>
                        <div key={group} className="learn-menu-group">
                            <h4>{t(`learn_group_${group}`)}</h4>
                            {lessons.filter((l) => l.group === group).map((l) =>
                                <a key={l.id} href={href(l)} className={l.id === lesson.id ? 'active' : ''}>
                                    <LessonIcon id={l.icon} />
                                    <span className="learn-menu-title">{l.title}</span>
                                    {done.includes(l.id) && <span className="learn-check" title={t('learn_done')}>✓</span>}
                                </a>
                            )}
                        </div>
                    )}
                </nav>

                <article className="learn-lesson card">
                    <p className="learn-kicker">{t(`learn_group_${lesson.group}`)} · {index + 1}/{lessons.length}</p>
                    <h2 className="learn-lesson-title"><LessonIcon id={lesson.icon} size="lg" /> {lesson.title}</h2>
                    <p className="learn-intro">{lesson.intro}</p>
                    {visibleBlocks(lesson).map((block, i) => <Block key={`${lesson.id}-${i}`} block={block} modeData={modeData} />)}

                    <button type="button" className={done.includes(lesson.id) ? 'learn-btn learn-done active' : 'learn-btn learn-done'} onClick={toggleDone}>
                        {done.includes(lesson.id) ? `✓ ${t('learn_done')}` : t('learn_markDone')}
                    </button>

                    <footer className="learn-pager">
                        {prev ? <a href={href(prev)} className="learn-pager-link">← {prev.title}</a> : <span />}
                        {next && <a href={href(next)} className="learn-pager-link learn-pager-next">{next.title} →</a>}
                    </footer>
                </article>
            </div>
        </div>
    )
}
