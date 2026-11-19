import i18n from '@dhis2/d2-i18n'
import { Checkbox, Tag } from '@dhis2/ui'
import React from 'react'
import classes from './FollowUpImprovements.module.css'

// The same snapshot is editable in setup and read-only in saved reports.
const FollowUpImprovements = ({ review, onChange, compact = false }) => {
    if (!review?.items?.length) {
        return null
    }
    return (
        <section
            className={classes.section}
            aria-label={i18n.t('Follow-up of previous improvements')}
        >
            {!compact && (
                <>
                    <h3>{i18n.t('Follow-up of previous improvements')}</h3>
                    <p>
                        {i18n.t('From the inspection on {{date}}.', {
                            date: review.sourceVisitDate,
                        })}
                    </p>
                </>
            )}
            {onChange && (
                <p>
                    {i18n.t(
                        'Tick the improvements you have checked and confirmed are done. Your choices are saved when you send this inspection.'
                    )}
                </p>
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
                            </>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}
export default FollowUpImprovements
