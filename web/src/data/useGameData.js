import { useEffect, useState } from 'react'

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
                return response.json().catch(() => { throw new Error(name) })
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
