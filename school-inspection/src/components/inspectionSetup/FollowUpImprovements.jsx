import i18n from '@dhis2/d2-i18n'
import { Checkbox, Tag } from '@dhis2/ui'
import React from 'react'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './FollowUpImprovements.module.css'

// Confirm improvements during Review; saved reports keep the same snapshot read-only.
const FollowUpImprovements = ({
    review,
    onChange,
    compact = false,
    className = '',
    renderAction,
    completedLabel = i18n.t('Confirmed done'),
    getUnconfirmedLabel,
    disabled = false,
}) => {
    if (!review?.items?.length) {
        return null
    }
    return (
        <section
            className={`${classes.section} ${className}`}
            aria-label={i18n.t('Follow-up of previous improvements')}
        >
            {!compact && (
                <>
                    <h3>{i18n.t('Follow-up of previous improvements')}</h3>
                    <p className={classes.previousVisit}>
                        {i18n.t('From the inspection on {{date}}', {
                            nsSeparator: false,
                            date: formatVisitDate(review.sourceVisitDate),
                        })}
                    </p>
                </>
            )}
            <ul className={classes.list}>
                {review.items.map((item) => (
                    <li key={item.id} className={classes.item}>
                        {onChange ? (
                            <Checkbox
                                name={`improvement-${item.id}`}
                                label={item.description}
                                checked={item.confirmedDone}
                                disabled={disabled}
                                onChange={({ checked }) =>
                                    onChange(item.id, checked)
                                }
                            />
                        ) : (
                            <div className={classes.summary}>
                                <span>{item.description}</span>
                                <Tag positive={item.confirmedDone}>
                                    {item.confirmedDone
                                        ? completedLabel
                                        : (getUnconfirmedLabel?.(item) ??
                                          i18n.t('Not confirmed'))}
                                </Tag>
                            </div>
                        )}
                        {renderAction?.(item)}
                    </li>
                ))}
            </ul>
            {onChange && (
                <p className={classes.help}>
                    {i18n.t(
                        'Tick the improvements you have checked and confirmed are complete.'
                    )}
                </p>
            )}
        </section>
    )
}
export default FollowUpImprovements
