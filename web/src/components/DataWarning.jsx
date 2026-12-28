import { useI18n } from '../data/i18n.js'
import { timeAgo } from '../data/format.js'
import { DEMO } from '../data/demo.js'

/** Hours without new games before the data counts as old. */
const STALE_HOURS = 12

/** Banner in the demo, or when the data is old, the last update failed or a new patch has no name yet. */
export default function DataWarning({ meta, status })
{
    const i18n = useI18n()
    const { t } = i18n

    let message = null
    let level = 'warning'
    if(DEMO)
        message = t('demoNotice')
    else if(status?.error === 'key_expired')
    {
        message = t('warnKeyExpired')
        level = 'error'
    }
    else if(status && !status.ok)
        message = t('warnUpdateFailed', { error: status.error })
    else if(meta.lastGameAt && Date.now() - Date.parse(meta.lastGameAt) > STALE_HOURS * 3600_000)
        message = t('warnStale', { when: timeAgo(meta.lastGameAt, i18n) })
    else if(!meta.patch && meta.patchStart)
    {
        message = t('warnNewPatch')
        level = 'info'
    }

    if(!message)
        return null
    return <div className={`data-warning data-warning-${level}`} role="status">{message}</div>
}
