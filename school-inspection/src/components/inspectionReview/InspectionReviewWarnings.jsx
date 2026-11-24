import i18n from '@dhis2/d2-i18n'
import { NoticeBox, Tag } from '@dhis2/ui'
import React from 'react'
import { formatInspectionAnswer } from '../../utils/inspectionReview/formatInspectionAnswer.js'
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

// Keep the whole sentence translatable and render values safely as React text.
const getWarningText = (row) => {
    const values = {
        '{previous}': formatInspectionAnswer(row.previous, row.type),
        '{current}': formatInspectionAnswer(row.current, row.type),
    }
    const message = i18n.t(
        '{{question}} changed from {{previous}} to {{current}} since the previous inspection.',
        {
            question: i18n.t(row.label),
            previous: '{previous}',
            current: '{current}',
        }
    )
    return message
        .split(/(\{previous\}|\{current\})/)
        .map((part, index) =>
            Object.hasOwn(values, part) ? (
                <strong key={index}>{values[part]}</strong>
            ) : (
                part
            )
        )
}

// Show the large changes. They are confirmed together with the whole review.
const InspectionReviewWarnings = ({ rows, confirmed }) => {
    if (rows.length === 0) {
        return null
    }
    return (
        <NoticeBox warning={!confirmed} valid={confirmed}>
            <details className={classes.warningDetails} open>
                <summary className={classes.warningSummary}>
                    <strong>
                        {confirmed
                            ? i18n.t('Answers checked')
                            : i18n.t('Answers to double-check')}
                    </strong>
                    <Tag>{getCountLabel(rows.length, confirmed)}</Tag>
                </summary>
                <p>
                    {i18n.t(
                        'Please check that the following answers are correct:'
                    )}
                </p>
                <ul>
                    {rows.map((row) => (
                        <li key={row.id}>{getWarningText(row)}</li>
                    ))}
                </ul>
            </details>
        </NoticeBox>
    )
}

export default InspectionReviewWarnings
