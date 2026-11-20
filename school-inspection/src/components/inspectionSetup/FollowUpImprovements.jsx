import i18n from '@dhis2/d2-i18n'
import { Checkbox, Tag } from '@dhis2/ui'
import React from 'react'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './FollowUpImprovements.module.css'

// The same snapshot is editable in setup and read-only in saved reports.
const FollowUpImprovements = ({
    review,
    onChange,
    compact = false,
    className = '',
    renderAction,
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
                    <p>
                        {i18n.t('From the inspection on {{date}}.', {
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
                                onChange={({ checked }) =>
                                    onChange(item.id, checked)
                                }
                            />
                        ) : (
                            <>
                                <span>{item.description}</span>
                                <Tag positive={item.confirmedDone}>
                                    {item.confirmedDone
                                        ? i18n.t('Confirmed done')
                                        : i18n.t('Not confirmed')}
                                </Tag>
                                {renderAction?.(item)}
                            </>
                        )}
                    </li>
                ))}
            </ul>
            {onChange && (
                <p className={classes.help}>
                    {i18n.t(
                        'Tick only improvements you have confirmed are done.'
                    )}
                </p>
            )}
        </section>
    )
}
export default FollowUpImprovements
