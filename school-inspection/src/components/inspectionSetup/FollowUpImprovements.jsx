import i18n from '@dhis2/d2-i18n'
import { Button, Tag } from '@dhis2/ui'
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
    canConfirmItem = () => true,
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
                            <>
                                <span className={classes.description}>
                                    {item.description}
                                </span>
                                <div className={classes.actions}>
                                    {item.confirmedDone && (
                                        <span role="status">
                                            <Tag positive>{completedLabel}</Tag>
                                        </span>
                                    )}
                                    {(item.confirmedDone ||
                                        canConfirmItem(item)) && (
                                        <Button
                                            className={
                                                !item.confirmedDone
                                                    ? classes.confirmButton
                                                    : undefined
                                            }
                                            small
                                            secondary
                                            disabled={disabled}
                                            aria-label={
                                                item.confirmedDone
                                                    ? i18n.t(
                                                          'Undo completion of {{description}}',
                                                          {
                                                              description:
                                                                  item.description,
                                                          }
                                                      )
                                                    : i18n.t(
                                                          'Confirm as done: {{description}}',
                                                          {
                                                              nsSeparator: false,
                                                              description:
                                                                  item.description,
                                                          }
                                                      )
                                            }
                                            onClick={() =>
                                                onChange(
                                                    item.id,
                                                    !item.confirmedDone
                                                )
                                            }
                                        >
                                            {item.confirmedDone
                                                ? i18n.t('Undo')
                                                : i18n.t('Confirm as done')}
                                        </Button>
                                    )}
                                    {renderAction?.(item)}
                                </div>
                            </>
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
                        {!onChange && renderAction?.(item)}
                    </li>
                ))}
            </ul>
            {onChange && (
                <p className={classes.help}>
                    {i18n.t(
                        'Confirm completed improvements or keep unfinished ones for the next visit.'
                    )}
                </p>
            )}
        </section>
    )
}
export default FollowUpImprovements
