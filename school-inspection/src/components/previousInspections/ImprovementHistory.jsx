// Show how often an improvement was kept for another visit, using saved links only.
import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import React, { useEffect, useState } from 'react'
import { loadImprovementHistory } from '../../api/improvementHistory.js'
import classes from './InspectionDetails.module.css'

const ImprovementHistory = ({ report, item, reviewed = false }) => {
    const engine = useDataEngine()
    const [result, setResult] = useState({ state: 'loading' })
    const sourceEventId = reviewed
        ? report.followUpReview?.sourceEventId
        : item.carriedFrom?.eventId
    const linked = Boolean(sourceEventId && sourceEventId !== report.eventId)

    // Read existing links to count actual carry-forward steps for this action.
    useEffect(() => {
        if (!linked) {
            return undefined
        }
        const controller = new AbortController()
        setResult({ state: 'loading' })
        loadImprovementHistory(
            engine,
            { report, item, reviewed },
            controller.signal
        )
            .then((history) => {
                if (!controller.signal.aborted) {
                    setResult({ state: 'ready', ...history })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, report, item, reviewed, linked])

    if (!linked) {
        return null
    }
    if (result.state !== 'ready') {
        return (
            <p className={classes.trackingMessage} role="status">
                {result.state === 'loading'
                    ? i18n.t('Loading progress...')
                    : i18n.t('Progress could not be loaded.')}
            </p>
        )
    }
    // Do not guess the total when an older source is missing.
    if (result.incomplete) {
        return (
            <p className={classes.trackingMessage}>
                {i18n.t('Earlier follow-up information could not be found.')}
            </p>
        )
    }
    if (result.carriedCount === 0) {
        return null
    }
    return (
        <p className={classes.trackingMessage}>
            {result.carriedCount === 1
                ? i18n.t('Kept for another visit once')
                : i18n.t('Kept for another visit {{count}} times', {
                      count: result.carriedCount,
                  })}
        </p>
    )
}

export default ImprovementHistory
