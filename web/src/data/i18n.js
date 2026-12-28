import { createContext, useContext } from 'react'
import es from './strings/es.js'
import en from './strings/en.js'
import demo from './strings/demo.js'
import { DEMO } from './demo.js'

export const LANGUAGES = ['es', 'en']

const STRINGS = DEMO ? { es: { ...es, ...demo.es }, en: { ...en, ...demo.en } } : { es, en }

/** Builds the helpers a component needs for one language. */
export function createI18n(lang, setLang)
{
    const locale = lang === 'en' ? 'en-GB' : 'es-ES'
    const t = (key, vars = {}) =>
        (STRINGS[lang][key] ?? key).replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '')

    return {
        lang,
        setLang,
        t,
        locale,
        /** Name of a champion / trait / item entry in the current language. */
        nameOf: (entry, fallback = '') => (lang === 'en' ? entry?.nameEn : entry?.name) ?? fallback,
        modeLabel: (mode) => t(mode === 'solo' ? 'modeSolo' : 'modeDoubleUp'),
        placeLabel: (mode) => t(mode === 'solo' ? 'placeSolo' : 'placeDoubleUp'),
        topLabel: (mode) => t(mode === 'solo' ? 'top4' : 'top2')
    }
}

export const I18nContext = createContext(createI18n('es', () => {}))

export function useI18n()
{
    return useContext(I18nContext)
}

export function initialLanguage()
{
    const saved = localStorage.getItem('lang')
    if(LANGUAGES.includes(saved))
        return saved
    return navigator.language?.startsWith('es') ? 'es' : 'en'
}
