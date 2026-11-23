import i18n from '@dhis2/d2-i18n'
import {
    Button,
    AlertBar,
    AlertStack,
    IconAdd16,
    IconList24,
    IconDelete16,
    TextAreaField,
    Tooltip,
} from '@dhis2/ui'
import React, { useState } from 'react'
import classes from './ReviewReport.module.css'

// Edit the improvements agreed for this visit. The parent keeps them in the draft.
const AgreedImprovements = ({ improvements, onChange, disabled = false }) => {
    const [removed, setRemoved] = useState(null)
    const remove = (item, index) => {
        setRemoved({ item, index })
        onChange(improvements.filter(({ id }) => id !== item.id))
    }
    // Restore the removed row without replacing edits made to the other rows.
    const undoRemove = () => {
        if (disabled || !removed) {
            return
        }
        const restored = { ...removed.item }
        // The user may already have kept the same earlier action again.
        if (
            restored.carriedFrom &&
            improvements.some(
                ({ carriedFrom }) =>
                    carriedFrom?.eventId === restored.carriedFrom.eventId &&
                    carriedFrom?.improvementId ===
                        restored.carriedFrom.improvementId
            )
        ) {
            setRemoved(null)
            return
        }
        if (improvements.some(({ id }) => id === restored.id)) {
            restored.id = Math.max(0, ...improvements.map(({ id }) => id)) + 1
        }
        const next = [...improvements]
        next.splice(removed.index, 0, restored)
        onChange(next)
        setRemoved(null)
    }
    const update = (id, field, value) =>
        onChange(
            improvements.map((item) =>
                item.id === id ? { ...item, [field]: value } : item
            )
        )
    const add = () => {
        const id = Math.max(0, ...improvements.map((item) => item.id)) + 1
        onChange([...improvements, { id, description: '', dueDate: '' }])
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
            <div className={classes.improvements}>
                {improvements.map((item, index) => (
                    <div key={item.id} className={classes.improvement}>
                        <TextAreaField
                            disabled={disabled}
                            name={`improvement-${item.id}`}
                            label={i18n.t(
                                'What should be improved? ({{number}})',
                                {
                                    number: index + 1,
                                }
                            )}
                            placeholder={i18n.t(
                                'For example: Fix the leaking roof in Classroom 3',
                                { nsSeparator: false }
                            )}
                            rows={2}
                            inputWidth="100%"
                            resize="none"
                            value={item.description}
                            onChange={({ value }) =>
                                update(item.id, 'description', value)
                            }
                        />
                        <Tooltip content={i18n.t('Remove')}>
                            <Button
                                small
                                disabled={disabled}
                                icon={<IconDelete16 />}
                                aria-label={i18n.t(
                                    'Remove improvement {{number}}',
                                    { number: index + 1 }
                                )}
                                onClick={() => remove(item, index)}
                            />
                        </Tooltip>
                    </div>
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
            {removed && !disabled && (
                <AlertStack>
                    <div role="status" aria-live="polite">
                        <AlertBar
                            key={removed.item.id}
                            duration={8000}
                            actions={[
                                { label: i18n.t('Undo'), onClick: undoRemove },
                            ]}
                            onHidden={() => setRemoved(null)}
                        >
                            {i18n.t('Improvement removed.')}
                        </AlertBar>
                    </div>
                </AlertStack>
            )}
        </section>
    )
}

export default AgreedImprovements
