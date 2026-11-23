import i18n from '@dhis2/d2-i18n'
import {
    AlertBar,
    AlertStack,
    Button,
    Checkbox,
    InputField,
    IconCheckmarkCircle24,
    IconClock24,
    IconFileDocument16,
} from '@dhis2/ui'
import React, { useState } from 'react'
import {
    carryForwardImprovement,
    findCarriedImprovement,
} from '../../utils/inspectionReview/carryForwardImprovement.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import FollowUpImprovements from '../inspectionSetup/FollowUpImprovements.jsx'
import AgreedImprovements from './AgreedImprovements.jsx'
import classes from './ReviewReport.module.css'

// Report details stay in the review draft; saving happens in the final submission button.
const ReviewReport = ({
    plan,
    onChange,
    children,
    disabled = false,
    followUpReview,
    followUpState,
    onFollowUpChange,
    onViewPrevious,
    inspectionType = 'follow-up',
}) => {
    const [notification, setNotification] = useState(0)
    const hasName = Boolean(plan.headTeacherName.trim())
    const onCarryForward = (source, itemId) => {
        if (disabled) {
            return
        }
        const nextPlan = carryForwardImprovement(plan, source, itemId)
        if (nextPlan !== plan) {
            onChange(nextPlan)
            setNotification((value) => value + 1)
        }
    }
    return (
        <div className={classes.report}>
            {/* Only Follow-up assesses and carries forward earlier improvements. */}
            {inspectionType === 'follow-up' &&
                (followUpState || followUpReview?.items?.length > 0) && (
                    <section
                        className={classes.section}
                        aria-labelledby="previous-improvements-heading"
                    >
                        <h3
                            id="previous-improvements-heading"
                            className={classes.sectionTitle}
                        >
                            <span
                                className={classes.titleIcon}
                                aria-hidden="true"
                            >
                                <IconClock24 />
                            </span>
                            {i18n.t('Progress since last visit')}
                        </h3>
                        {followUpReview && (
                            <p>
                                {i18n.t('From the inspection on {{date}}.', {
                                    date: formatVisitDate(
                                        followUpReview.sourceVisitDate
                                    ),
                                })}
                            </p>
                        )}
                        {followUpState === 'loading' && (
                            <p role="status">{i18n.t('Loading report...')}</p>
                        )}
                        {followUpState === 'error' && (
                            <p role="status">
                                {i18n.t(
                                    'Previous recommendations could not be loaded. You can still continue.'
                                )}
                            </p>
                        )}
                        {(followUpState === 'missing' ||
                            (followUpState === 'ready' && !followUpReview)) && (
                            <p>
                                {i18n.t(
                                    'No saved recommendations are available for this visit.'
                                )}
                            </p>
                        )}
                        <FollowUpImprovements
                            compact
                            className={classes.progressList}
                            review={followUpReview}
                            onChange={onFollowUpChange}
                            disabled={disabled}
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
                                        onClick={() =>
                                            onCarryForward(
                                                followUpReview,
                                                item.id
                                            )
                                        }
                                    >
                                        {i18n.t('Keep for next visit')}
                                    </Button>
                                )
                            }}
                        />
                        {/* Hide the hint once every unfinished improvement is in the agreed list. */}
                        {followUpReview?.items?.some(
                            (item) =>
                                !item.confirmedDone &&
                                !findCarriedImprovement(
                                    plan.improvements,
                                    followUpReview,
                                    item
                                )
                        ) && (
                            <p>
                                {i18n.t(
                                    'Keep an unfinished improvement in the agreed improvements below to follow it up next time.'
                                )}
                            </p>
                        )}
                        {onViewPrevious && (
                            <Button
                                small
                                icon={<IconFileDocument16 />}
                                onClick={onViewPrevious}
                                disabled={disabled}
                            >
                                {i18n.t('View previous inspection')}
                            </Button>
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
                <InputField
                    className={classes.approvalName}
                    name="headTeacherName"
                    disabled={disabled}
                    label={i18n.t('Head teacher’s full name')}
                    placeholder={i18n.t('Head teacher’s full name')}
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
        </div>
    )
}
export default ReviewReport
