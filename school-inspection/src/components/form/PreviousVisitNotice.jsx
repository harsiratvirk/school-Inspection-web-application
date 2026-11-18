import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import React from 'react'

const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    })

// Box at the top of a follow-up: which visit the "Last visit" answers come from (Norman: visibility)
const PreviousVisitNotice = ({ previous, loading, error }) => {
    if (loading) {
        return <CircularLoader small />
    }
    // A failed fetch is shown, not hidden; the form can still be used (Norman: feedback)
    if (error) {
        return (
            <NoticeBox warning title={i18n.t('Could not load the last visit')}>
                {i18n.t(
                    'You can fill in the answers, but go back to inspection type before continuing if the last visit cannot be loaded.'
                )}
            </NoticeBox>
        )
    }
    if (!previous) {
        return (
            <NoticeBox title={i18n.t('No previous inspection found')}>
                {i18n.t(
                    'Go back to inspection type and choose routine inspection.'
                )}
            </NoticeBox>
        )
    }
    return (
        <NoticeBox
            title={i18n.t('Last visit: {{date}}', {
                date: formatDate(previous.date),
            })}
        >
            {i18n.t(
                'The answers from that visit are shown under each question.'
            )}
            {/* Follow-up builds on what was recommended last time (task requirement) */}
            {previous.recommendations && (
                <p>
                    <strong>
                        {i18n.t('Recommendations from last visit')}:
                    </strong>{' '}
                    {previous.recommendations}
                </p>
            )}
        </NoticeBox>
    )
}

export default PreviousVisitNotice
