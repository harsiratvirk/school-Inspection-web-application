import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, InputField } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import classes from './ResourceCount.module.css'
import { getResourceGroups } from '@/utils/resourceCountConfig'

const isValidCount = (value) =>
    value === '' || (/^\d+$/.test(value) && Number(value) >= 0)

// Scenario A: editable form for this year's resource count (static, nothing is saved yet).
// lastInspection: { date, counts: { [resourceId]: number | null } }, shown under each field.
const ResourceCountForm = ({ year, lastInspection, onBack, onSubmit }) => {
    const [values, setValues] = useState({})
    const hasInvalid = Object.values(values).some(
        (value) => !isValidCount(value)
    )
    const groups = getResourceGroups()
    const lastDate = new Date(
        `${lastInspection.date}T00:00:00`
    ).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })

    return (
        <form
            className={classes.content}
            onSubmit={(event) => {
                event.preventDefault()
                if (!hasInvalid) {
                    onSubmit()
                }
            }}
            aria-label={i18n.t('Resource count for {{year}}', { year })}
        >
            <p className={classes.formHint}>
                {i18n.t(
                    'The number from the last inspection ({{date}}) is shown under each field, so you can compare it with what you count today.',
                    { date: lastDate }
                )}
            </p>

            {groups.map((group) => (
                <section key={group.id} className={classes.groupCard}>
                    <h2 className={classes.groupTitle}>{group.label}</h2>
                    <div className={classes.fields}>
                        {group.resources.map((resource) => {
                            const value = values[resource.id] ?? ''
                            const invalid = !isValidCount(value)
                            const last =
                                lastInspection.counts[resource.id] ?? null
                            const helpText =
                                last === null
                                    ? i18n.t(
                                          'Last inspection: no number recorded'
                                      )
                                    : i18n.t('Last inspection: {{count}}', {
                                          count: last,
                                      })
                            return (
                                <InputField
                                    key={resource.id}
                                    name={resource.id}
                                    label={resource.label}
                                    type="number"
                                    min="0"
                                    step="1"
                                    placeholder="0"
                                    value={value}
                                    error={invalid}
                                    validationText={
                                        invalid
                                            ? i18n.t(
                                                  'Enter a whole number, 0 or more'
                                              )
                                            : undefined
                                    }
                                    helpText={helpText}
                                    onChange={({ value: next }) =>
                                        setValues((prev) => ({
                                            ...prev,
                                            [resource.id]: next,
                                        }))
                                    }
                                />
                            )
                        })}
                    </div>
                </section>
            ))}

            <div className={classes.actions}>
                <Button large icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to inspection form')}
                </Button>
                {/* Invalid numbers cannot be sent */}
                <Button primary large type="submit" disabled={hasInvalid}>
                    {i18n.t('Save resource count')}
                </Button>
                <span className={classes.year}>
                    {i18n.t('Saving is not connected yet (preview only).')}
                </span>
            </div>
        </form>
    )
}

ResourceCountForm.propTypes = {
    lastInspection: PropTypes.shape({
        date: PropTypes.string.isRequired,
        counts: PropTypes.objectOf(PropTypes.number).isRequired,
    }).isRequired,
    onBack: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired,
    year: PropTypes.number.isRequired,
}

export default ResourceCountForm
