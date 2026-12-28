import { useEffect, useState } from 'react'
import { useI18n } from '../data/i18n.js'

/** Clipboard API first, then the old textarea trick. Returns false when both are blocked. */
async function copyText(text)
{
    try
    {
        await navigator.clipboard.writeText(text)
        return true
    }
    catch
    {
        const textarea = document.createElement('textarea')
        textarea.value = text
        document.body.appendChild(textarea)
        textarea.select()
        const ok = document.execCommand('copy')
        textarea.remove()
        return ok
    }
}

/** Copies an in-game team planner code. Hidden when there is no code (unknown champion codes). */
export default function CopyTeamCode({ code, withLabel = false })
{
    const { t } = useI18n()
    const [copied, setCopied] = useState(false)

    useEffect(() =>
    {
        if(!copied)
            return
        const timeout = setTimeout(() => setCopied(false), 1800)
        return () => clearTimeout(timeout)
    }, [copied])

    if(!code)
        return null

    const copy = async () =>
    {
        if(await copyText(code))
            setCopied(true)
        else
            window.prompt(t('copyManually'), code)
    }

    return (
        <button
            type="button"
            className={`copy-code ${copied ? 'copied' : ''} ${withLabel ? 'copy-code-label' : ''}`}
            onClick={copy}
            title={`${t('copyTeamCodeHint')}\n${code}`}
        >
            <span aria-hidden="true">{copied ? '✓' : '⧉'}</span>
            {(withLabel || copied) && <span>{copied ? t('copied') : t('copyTeamCode')}</span>}
        </button>
    )
}
