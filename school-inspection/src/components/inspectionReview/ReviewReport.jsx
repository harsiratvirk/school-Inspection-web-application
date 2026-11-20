import i18n from '@dhis2/d2-i18n'
import {
    AlertBar,
    AlertStack,
    Button,
    Checkbox,
    InputField,
    IconEdit24,
    IconCheckmarkCircle24,
    IconClock24,
} from '@dhis2/ui'
import React, { useState } from 'react'
import {
    carryForwardImprovement,
    findCarriedImprovement,
} from '../../utils/inspectionReview/carryForwardImprovement.js'
import FollowUpImprovements from '../inspectionSetup/FollowUpImprovements.jsx'
import AgreedImprovements from './AgreedImprovements.jsx'
import classes from './ReviewReport.module.css'

// Report details stay in the review draft; saving happens in the final submission button.
const ReviewReport = ({
    notes = [],
    plan,
    onChange,
    children,
    disabled = false,
    followUpReview,
}) => {
    const [notification, setNotification] = useState(0)
    const comments = notes.filter((note) => note.value?.trim())
    const hasName = Boolean(plan.headTeacherName.trim())
    return (
        <section
            className={classes.report}
            aria-labelledby="inspection-report-heading"
        >
            <div className={classes.heading}>
                <h2 id="inspection-report-heading">
                    {i18n.t('Inspection report')}
                </h2>
                <p>
                    {i18n.t(
                        'Review the findings and agree on school improvements with the head teacher.'
                    )}
                </p>
            </div>
            <section
                className={classes.section}
                aria-labelledby="inspector-comments-heading"
            >
                <h3
                    id="inspector-comments-heading"
                    className={classes.sectionTitle}
                >
                    <span className={classes.titleIcon} aria-hidden="true">
                        <IconEdit24 />
                    </span>
                    {i18n.t('Inspector’s comments')}
                </h3>
                {comments.length > 0 ? (
                    <div className={classes.comments}>
                        {comments.map((note, index) => (
                            <p key={index}>{note.value}</p>
                        ))}
                    </div>
                ) : (
                    <p>
                        {i18n.t(
                            'No comments were entered in the inspection form.'
                        )}
                    </p>
                )}
            </section>
            {followUpReview?.items?.length > 0 && (
                <section
                    className={classes.section}
                    aria-labelledby="previous-improvements-heading"
                >
                    <h3
                        id="previous-improvements-heading"
                        className={classes.sectionTitle}
                    >
                        <span className={classes.titleIcon} aria-hidden="true">
                            <IconClock24 />
                        </span>
                        {i18n.t('Progress since last visit')}
                    </h3>
                    <p>
                        {i18n.t('From the inspection on {{date}}.', {
                            date: followUpReview.sourceVisitDate,
                        })}
                    </p>
                    <FollowUpImprovements
                        compact
                        className={classes.progressList}
                        review={followUpReview}
                        renderAction={(item) => {
                            if (item.confirmedDone) {
                                return null
                            }
                            const added = Boolean(
                                findCarriedImprovement(
                                    plan.improvements,
                                    followUpReview,
                                    item
                                )
                            )
                            if (added) {
                                return null
                            }
                            return (
                                <Button
                                    small
                                    secondary
                                    disabled={disabled}
                                    aria-label={i18n.t(
                                        'Keep for next visit: {{description}}',
                                        {
                                            nsSeparator: false,
                                            description: item.description,
                                        }
                                    )}
                                    onClick={() => {
                                        onChange(
                                            carryForwardImprovement(
                                                plan,
                                                followUpReview,
                                                item.id
                                            )
                                        )
                                        setNotification((value) => value + 1)
                                    }}
                                >
                                    {i18n.t('Keep for next visit')}
                                </Button>
                            )
                        }}
                    />
                    {followUpReview.items.some(
                        (item) => !item.confirmedDone
                    ) && (
                        <p>
                            {i18n.t(
                                'Keep an unfinished improvement in the agreed improvements below to follow it up next time.'
                            )}
                        </p>
                    )}
                </section>
            )}
            <AgreedImprovements
                improvements={plan.improvements}
                disabled={disabled}
                onChange={(improvements) => {
                    setNotification(0)
                    onChange({
                        ...plan,
                        improvements,
                        approved: false,
                        approvedAt: null,
                    })
                }}
            />
            <section
                className={`${classes.section} ${classes.approval}`}
                aria-labelledby="head-teacher-approval-heading"
            >
                <h3
                    id="head-teacher-approval-heading"
                    className={classes.sectionTitle}
                >
                    <span className={classes.approvalIcon} aria-hidden="true">
                        <IconCheckmarkCircle24 />
                    </span>
                    {i18n.t('Head teacher approval')}
                </h3>
                <p>
                    {i18n.t(
                        'Review the report and agreed improvements before confirming.'
                    )}
                </p>
                <InputField
                    className={classes.approvalName}
                    name="headTeacherName"
                    disabled={disabled}
                    label={i18n.t('Head teacher’s full name')}
                    value={plan.headTeacherName}
                    onChange={({ value }) =>
                        onChange({
                            ...plan,
                            headTeacherName: value,
                            approved: false,
                            approvedAt: null,
                        })
                    }
                />
                <Checkbox
                    name="headTeacherApproved"
                    checked={plan.approved && hasName}
                    disabled={disabled || !hasName}
                    label={i18n.t(
                        'I have reviewed and approve this report and the agreed improvements.'
                    )}
                    onChange={({ checked }) =>
                        onChange({
                            ...plan,
                            approved: checked && hasName,
                            approvedAt:
                                checked && hasName
                                    ? new Date().toISOString()
                                    : null,
                        })
                    }
                />
            </section>
            {notification > 0 && (
                <AlertStack>
                    <div role="status" aria-live="polite">
                        <AlertBar
                            key={notification}
                            success
                            duration={4000}
                            onHidden={() => setNotification(0)}
                        >
                            {i18n.t('Added to agreed improvements')}
                        </AlertBar>
                    </div>
                </AlertStack>
            )}
            {children}
        </section>
    )
}
export default ReviewReport
