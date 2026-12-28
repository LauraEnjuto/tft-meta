import { useEffect, useState } from 'react'

/**
 * static.json stores icons as "/assets/...". They become full URLs, so they also load when the web
 * lives in a subfolder (GitHub Pages) and inside CSS url().
 */
const BASE_URL = new URL('.', document.baseURI).href
const withBaseUrl = (json) => json.replaceAll('"/assets/', `"${BASE_URL}assets/`)

const FILES = ['static', 'meta', 'solo', 'double_up']

/** status.json only exists after npm run update, so it is optional. */
function loadStatus()
{
    return fetch('data/status.json').then((r) => r.json()).catch(() => null)
}

/**
 * Loads every JSON the analysis wrote into public/data.
 * Returns { data, error }; data is null while loading and error is the missing file name.
 */
export default function useGameData()
{
    const [state, setState] = useState({ data: null, error: null })

    useEffect(() =>
    {
        let cancelled = false
        Promise.all([...FILES.map((name) =>
            fetch(`data/${name}.json`).then((response) =>
            {
                if(!response.ok)
                    throw new Error(name)
                // The dev server answers missing files with index.html, so a parse error also means "missing"
                return response.text().then((text) => JSON.parse(withBaseUrl(text))).catch(() => { throw new Error(name) })
            })
        ), loadStatus()])
            .then(([staticData, meta, solo, doubleUp, status]) =>
            {
                if(!cancelled)
                    setState({ data: { static: staticData, meta, status, modes: { solo, double_up: doubleUp } }, error: null })
            })
            .catch((error) =>
            {
                if(!cancelled)
                    setState({ data: null, error: error.message })
            })
        return () => { cancelled = true }
    }, [])

    return state
}
