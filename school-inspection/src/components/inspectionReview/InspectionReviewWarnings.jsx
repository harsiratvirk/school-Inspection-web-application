import i18n from '@dhis2/d2-i18n'
import { Checkbox, NoticeBox, Tag } from '@dhis2/ui'
import React from 'react'
import classes from './ReviewAnswers.module.css'

// Use the correct text for one or several answers.
const getCountLabel = (count, confirmed) => {
    if (count === 1) {
        return confirmed
            ? i18n.t('1 answer checked')
            : i18n.t('1 answer to check')
    }
    return confirmed
        ? i18n.t('{{count}} answers checked', { count })
        : i18n.t('{{count}} answers to check', { count })
}

// Ask the user to check large changes. The page keeps the checkbox value.
const InspectionReviewWarnings = ({ rows, confirmed, onConfirmChange }) => {
    if (rows.length === 0) {
        return null
    }
    return (
        <NoticeBox
            warning={!confirmed}
            valid={confirmed}
            title={
                confirmed
                    ? i18n.t('Highlighted changes confirmed')
                    : i18n.t('Double-check highlighted changes')
            }
        >
            <div className={classes.warningCount}>
                <Tag>{getCountLabel(rows.length, confirmed)}</Tag>
            </div>
            <ul>
                {rows.map((row) => (
                    <li key={row.id}>
                        {i18n.t(
                            '{{question}} changed from {{previous}} to {{current}} since the previous inspection. Please check that the number is correct.',
                            {
                                question: i18n.t(row.label),
                                previous: row.previous,
                                current: row.current,
                            }
                        )}
                    </li>
                ))}
            </ul>
            <Checkbox
                name="reviewQualityConfirmed"
                checked={confirmed}
                onChange={({ checked }) => onConfirmChange(checked)}
                label={
                    <strong>
                        {i18n.t(
                            'I have checked the highlighted changes and confirm they are correct.'
                        )}
                    </strong>
                }
            />
        </NoticeBox>
    )
}

export default InspectionReviewWarnings
