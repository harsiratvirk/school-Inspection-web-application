import i18n from '@dhis2/d2-i18n'
import {
    Button,
    IconAdd16,
    IconList24,
    IconDelete16,
    InputField,
    TextAreaField,
} from '@dhis2/ui'
import React from 'react'
import classes from './ReviewReport.module.css'

// Keep each improvement and its responsible person together.
const AgreedImprovements = ({ improvements, onChange, disabled = false }) => {
    const update = (id, field, value) =>
        onChange(
            improvements.map((item) =>
                item.id === id ? { ...item, [field]: value } : item
            )
        )
    const add = () => {
        const id = Math.max(0, ...improvements.map((item) => item.id)) + 1
        onChange([
            ...improvements,
            { id, description: '', responsible: '', dueDate: '' },
        ])
    }
    return (
        <section
            className={classes.section}
            aria-labelledby="agreed-improvements-heading"
        >
            <h3
                id="agreed-improvements-heading"
                className={classes.sectionTitle}
            >
                <span className={classes.titleIcon} aria-hidden="true">
                    <IconList24 />
                </span>
                {i18n.t('Agreed improvements')}
            </h3>
            <p>
                {i18n.t(
                    'Add the improvements you agree on with the head teacher.'
                )}
            </p>
            <div className={classes.improvements}>
                {improvements.map((item, index) => (
                    <fieldset key={item.id} className={classes.improvement}>
                        <legend className={classes.visuallyHidden}>
                            {i18n.t('Improvement {{number}}', {
                                number: index + 1,
                            })}
                        </legend>
                        <TextAreaField
                            disabled={disabled}
                            name={`improvement-${item.id}`}
                            label={i18n.t('What will be done?')}
                            rows={2}
                            value={item.description}
                            onChange={({ value }) =>
                                update(item.id, 'description', value)
                            }
                        />
                        <InputField
                            disabled={disabled}
                            name={`responsible-${item.id}`}
                            label={i18n.t('Responsible person')}
                            value={item.responsible}
                            onChange={({ value }) =>
                                update(item.id, 'responsible', value)
                            }
                        />
                        <Button
                            small
                            secondary
                            disabled={disabled}
                            icon={<IconDelete16 />}
                            aria-label={i18n.t(
                                'Remove improvement {{number}}',
                                { number: index + 1 }
                            )}
                            onClick={() =>
                                onChange(
                                    improvements.filter(
                                        ({ id }) => id !== item.id
                                    )
                                )
                            }
                        />
                    </fieldset>
                ))}
            </div>
            <Button
                small
                secondary
                disabled={disabled}
                icon={<IconAdd16 />}
                onClick={add}
            >
                {i18n.t('Add improvement')}
            </Button>
        </section>
    )
}

export default AgreedImprovements
