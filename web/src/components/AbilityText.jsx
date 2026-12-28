import { useI18n } from '../data/i18n.js'

/**
 * Number groups that scale: "120/180/270", "80%/90%/100%", or a single number written in braces ("{50%}").
 * Captures: 1 = braced number, 2 = slash group.
 */
const NUMBER = /\{([^}]+)\}|(\d+(?:[.,]\d+)?%?(?:\/\d+(?:[.,]\d+)?%?)+)/g

/** Stat icons drawn for this project, in public/icons. */
const imageIcon = (file, kind) => function StatImage()
{
    return <img src={`icons/${file}`} alt="" className={`scale-icon scale-${kind}`} />
}

export const ICONS = {
    ap: imageIcon('icon-ap.svg', 'ap'),
    ad: imageIcon('icon-ad.svg', 'ad'),
    hp: imageIcon('icon-hp.svg', 'hp'),
    amp: imageIcon('icon-amp.svg', 'amp'),
    as: imageIcon('icon-as.svg', 'as'),
    armor: imageIcon('icon-ar.svg', 'armor'),
    mr: imageIcon('icon-mr.svg', 'mr'),
    omnivamp: imageIcon('icon-sv.svg', 'omnivamp'),
    crit: imageIcon('icon-crit.svg', 'crit')
}

/** Every scale with a name to show on hover. */
export const SCALE_KINDS = Object.keys(ICONS)

/** One line with its scaling numbers highlighted; `scales` are the scales of this line's numbers, in order. */
function Line({ line, scales, titles })
{
    const parts = []
    let last = 0
    let n = 0
    for(const match of line.matchAll(NUMBER))
    {
        if(match.index > last)
            parts.push(line.slice(last, match.index))
        const scale = scales[n++] ?? ''
        const kinds = scale ? scale.split('+') : []
        parts.push(
            <span key={match.index} className="scale-value" title={kinds.map((k) => titles[k]).join(' + ') || undefined}>
                {kinds.map((k) => { const Icon = ICONS[k]; return Icon ? <Icon key={k} /> : null })}
                {match[1] ?? match[2]}
            </span>
        )
        last = match.index + match[0].length
    }
    parts.push(line.slice(last))
    return <p>{parts}</p>
}

/**
 * Ability text, one paragraph per line, with its numbers in orange and icons for what they scale with
 * (ability power, attack damage, health, damage amp...). `scales` lists them in order of appearance, like ["ap", "ad+ap"].
 */
export default function AbilityText({ text, scales = [] })
{
    const { t } = useI18n()
    const titles = Object.fromEntries(SCALE_KINDS.map((k) => [k, t(`scale_${k}`)]))
    // Hand each line the scales of its own numbers (rendering must stay pure: React may render twice)
    let offset = 0
    return text.split('\n').filter(Boolean).map((line, i) =>
    {
        const count = [...line.matchAll(NUMBER)].length
        const own = scales.slice(offset, offset + count)
        offset += count
        return <Line key={i} line={line} scales={own} titles={titles} />
    })
}
