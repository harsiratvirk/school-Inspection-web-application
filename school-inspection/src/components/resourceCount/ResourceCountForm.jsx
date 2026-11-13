import i18n from '@dhis2/d2-i18n'
import { Button, InputField } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import classes from './ResourceCount.module.css'
import { getResourceGroups } from '@/utils/resourceCountConfig'

const isValidCount = (value) =>
    value === '' || (/^\d+$/.test(value) && Number(value) >= 0)

// Scenario A: editable form for this year's resource count (static, nothing is saved).
const ResourceCountForm = ({ year }) => {
    const [values, setValues] = useState({})
    const groups = getResourceGroups()

    return (
        <form
            className={classes.content}
            onSubmit={(event) => event.preventDefault()}
            aria-label={i18n.t('Resource count for {{year}}', { year })}
        >
            {groups.map((group) => (
                <section key={group.id} className={classes.groupCard}>
                    <h2 className={classes.groupTitle}>{group.label}</h2>
                    <div className={classes.fields}>
                        {group.resources.map((resource) => {
                            const value = values[resource.id] ?? ''
                            const invalid = !isValidCount(value)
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
                {/* Saving is added in the next phase */}
                <Button primary disabled>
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
    year: PropTypes.number.isRequired,
}

export default ResourceCountForm
