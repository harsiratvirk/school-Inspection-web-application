import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import React from 'react'

// Explain why the follow-up form cannot continue yet.
const PreviousVisitNotice = ({
    previous,
    loading,
    error,
    followUpPossible,
}) => {
    if (loading) {
        return <CircularLoader small />
    }
    // A failed fetch is shown, not hidden; the form can still be used (Norman: feedback)
    if (error) {
        return (
            <NoticeBox warning title={i18n.t('Could not load the last visit')}>
                {i18n.t(
                    'You can enter answers. If the previous inspection still cannot be loaded, go back to Visit details before continuing.'
                )}
            </NoticeBox>
        )
    }
    if (!previous) {
        return (
            <NoticeBox title={i18n.t('No previous inspection found')}>
                {i18n.t('Go back to Visit details and choose Routine.')}
            </NoticeBox>
        )
    }
    if (followUpPossible === false) {
        return (
            <NoticeBox
                title={i18n.t('Follow-up is unavailable for this visit date')}
            >
                {i18n.t(
                    'Go back to visit details and choose Routine. Follow-up requires a completed inspection within six months of this visit.'
                )}
            </NoticeBox>
        )
    }
    return null
}

export default PreviousVisitNotice
