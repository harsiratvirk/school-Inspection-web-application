import i18n from '@dhis2/d2-i18n'
import { IconArrowDown16, IconArrowUp16, Tag } from '@dhis2/ui'
import React from 'react'
import { getAnswerChange } from '../../utils/inspectionReview/getAnswerChange.js'

// Show a small change label. An arrow shows a number change, not improvement.
const ReviewChangeIndicator = ({ current, previous }) => {
    const change = getAnswerChange(current, previous)
    if (!change) {
        return null
    }
    if (change.changed) {
        return <Tag>{i18n.t('Changed')}</Tag>
    }

    const increased = change.difference > 0
    return (
        <span
            aria-label={
                increased
                    ? i18n.t('Increased by {{amount}}', {
                          amount: Math.abs(change.difference),
                      })
                    : i18n.t('Decreased by {{amount}}', {
                          amount: Math.abs(change.difference),
                      })
            }
        >
            <Tag
                icon={
                    <span aria-hidden="true">
                        {increased ? <IconArrowUp16 /> : <IconArrowDown16 />}
                    </span>
                }
            >
                {increased ? '+' : '−'}
                {Math.abs(change.difference)}
            </Tag>
        </span>
    )
}

export default ReviewChangeIndicator
