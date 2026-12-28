/** Display helpers shared by every page. */

/** Average placement per mode: solo is 1..8, Double Up teams are 1..4. */
export const MODE_MEAN = { solo: 4.5, double_up: 2.5 }

export const TIERS = ['S', 'A', 'B', 'C', 'D']

export function percent(value, digits = 0)
{
    return `${(value * 100).toFixed(digits)}%`
}

export function decimal(value, locale, digits = 2)
{
    return value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function number(value, locale)
{
    return value.toLocaleString(locale)
}

/** CSS class for an average placement: better or worse than the mode average. */
export function placeClass(value, mode)
{
    const delta = (value - MODE_MEAN[mode]) / (mode === 'solo' ? 1 : 0.5)
    if(delta <= -0.4) return 'place-great'
    if(delta <= -0.1) return 'place-good'
    if(delta < 0.15) return 'place-even'
    return 'place-bad'
}

/** "14 dic" / "14 Dec" */
export function shortDate(isoDate, locale)
{
    return new Date(isoDate).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** "3 hours ago" / "hace 3 horas" in the current language. */
export function timeAgo(isoDate, i18n)
{
    if(!isoDate)
        return i18n.t('never')
    const relativeTime = new Intl.RelativeTimeFormat(i18n.lang, { numeric: 'auto' })
    const minutes = Math.round((Date.parse(isoDate) - Date.now()) / 60000)
    if(Math.abs(minutes) < 60) return relativeTime.format(minutes, 'minute')
    const hours = Math.round(minutes / 60)
    if(Math.abs(hours) < 48) return relativeTime.format(hours, 'hour')
    return relativeTime.format(Math.round(hours / 24), 'day')
}

/** Comp title "Trait · Carry" built in the current language. */
export function compName(comp, staticData, i18n)
{
    const trait = comp.primaryTrait ? i18n.nameOf(staticData.traits[comp.primaryTrait], comp.primaryTrait) : 'Flex'
    const carry = i18n.nameOf(staticData.champions[comp.mainCarry], comp.mainCarry)
    return `${trait} · ${carry}`
}
