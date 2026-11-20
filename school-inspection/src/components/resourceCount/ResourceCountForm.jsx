import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, InputField, Tab, TabBar } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import classes from './ResourceCount.module.css'
import { getResourceGroups } from '@/utils/resourceCountConfig'

// Check if value is empty or a number that is 0 or larger.
const isValidCount = (value) =>
    value === '' || (/^\d+$/.test(value) && Number(value) >= 0)

// Added: text for the last counted number of one field (issue #35)
const lastCountText = (value) =>
    value === null || value === undefined
        ? i18n.t('Last count: none', { nsSeparator: false })
        : i18n.t('Last count: {{count}}', { nsSeparator: false, count: value })

// Added: combos named like "Sciences, Level 2" are split into subjects (rows)
// and levels (columns), so they can be shown with one tab per subject.
// Returns null for other combos (issue #35)
const toGrid = (combos) => {
    if (combos.length === 0 || !combos.every((c) => c.name.includes(', '))) {
        return null
    }
    const parts = combos.map((combo) => {
        const [row, column] = combo.name.split(', ')
        return { ...combo, row, column }
    })
    const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true })
    return {
        rows: [...new Set(parts.map((p) => p.row))].sort(byName),
        columns: [...new Set(parts.map((p) => p.column))].sort(byName),
        cells: Object.fromEntries(
            parts.map((p) => [`${p.row}|${p.column}`, p])
        ),
    }
}

// Added: the combos of one subject, in level order (issue #35)
const combosForSubject = (grid, subject) =>
    grid.columns
        .map((column) => grid.cells[`${subject}|${column}`])
        .filter(Boolean)

// Scenario A: editable form for this year's resource count.
// Changed: one input per category option combo, because the census data
// elements are disaggregated. Values are saved by the parent page (issue #35)
// combosByResource: { [resourceId]: [{ id, name }] }
// previous: { year, totals: { [resourceId]: number | null }, combos: { [resourceId]: { [comboId]: number } } }
const ResourceCountForm = ({
    year,
    combosByResource,
    previous,
    initialValues,
    saving,
    onBack,
    onSubmit,
}) => {
    // Changed: values are stored per resource and combo:
    // { [resourceId]: { [comboId]: string } } (issue #35)
    const [values, setValues] = useState(initialValues ?? {})
    // Added: selected subject tab per resource: { [resourceId]: subject } (issue #35)
    const [selectedSubjects, setSelectedSubjects] = useState({})
    const hasInvalid = Object.values(values)
        .flatMap((byCombo) => Object.values(byCombo))
        .some((value) => !isValidCount(value))
    const groups = getResourceGroups()

    // Added: update one combo value for one resource (issue #35)
    const setValue = (resourceId, comboId, next) =>
        setValues((prev) => ({
            ...prev,
            [resourceId]: { ...prev[resourceId], [comboId]: next },
        }))

    // Added: switch subject tab for one resource. Values in other tabs are kept (issue #35)
    const selectSubject = (resourceId, subject) =>
        setSelectedSubjects((prev) => ({ ...prev, [resourceId]: subject }))

    // Added: one number field for one combo, used both with and without tabs (issue #35)
    const renderField = (resource, { combo, label }, lastCombos) => {
        const value = values[resource.id]?.[combo.id] ?? ''
        const invalid = !isValidCount(value)
        return (
            <InputField
                key={combo.id}
                name={`${resource.id}-${combo.id}`}
                label={label}
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={value}
                error={invalid}
                validationText={
                    invalid
                        ? i18n.t('Enter a whole number, 0 or more')
                        : undefined
                }
                helpText={lastCountText(lastCombos[combo.id])}
                onChange={({ value: next }) =>
                    setValue(resource.id, combo.id, next)
                }
            />
        )
    }

    return (
        <form
            className={classes.content}
            onSubmit={(event) => {
                event.preventDefault()
                // Changed: send the values to the page, which saves them (issue #35)
                if (!hasInvalid && !saving) {
                    onSubmit(values)
                }
            }}
            aria-label={i18n.t('Resource count for {{year}}', { year })}
        >
            {/* Changed: compares with the last count year instead of the last inspection date (issue #35) */}
            <p className={classes.formHint}>
                {previous.year
                    ? i18n.t(
                          'Count each resource by category. The number from the last count ({{year}}) is shown under each field, so you can compare it with what you count today.',
                          { year: previous.year }
                      )
                    : i18n.t(
                          'Count each resource by category. No earlier count was found for this school.'
                      )}
            </p>

            {groups.map((group) => (
                <section key={group.id} className={classes.groupCard}>
                    <h2 className={classes.groupTitle}>{group.label}</h2>
                    {group.resources.map((resource) => {
                        const combos = combosByResource[resource.id] ?? []
                        const grid = toGrid(combos)
                        const lastTotal = previous.totals[resource.id] ?? null
                        const lastCombos = previous.combos[resource.id] ?? {}

                        // Added: the selected subject and its numbers (issue #35)
                        const subject = grid
                            ? (selectedSubjects[resource.id] ?? grid.rows[0])
                            : null
                        const subjectCombos = grid
                            ? combosForSubject(grid, subject)
                            : []
                        const subjectTotal = subjectCombos.reduce(
                            (sum, combo) => {
                                const value = values[resource.id]?.[combo.id]
                                return isValidCount(value ?? '') && value
                                    ? sum + Number(value)
                                    : sum
                            },
                            0
                        )
                        const subjectLastValues = subjectCombos
                            .map((combo) => lastCombos[combo.id])
                            .filter((value) => value !== undefined)
                        const subjectLastTotal =
                            subjectLastValues.length > 0
                                ? subjectLastValues.reduce((a, b) => a + b, 0)
                                : null
                        // Added: mark a tab when one of its fields is invalid,
                        // since the field is hidden in the other tabs (issue #35)
                        const subjectHasInvalid = (row) =>
                            combosForSubject(grid, row).some(
                                (combo) =>
                                    !isValidCount(
                                        values[resource.id]?.[combo.id] ?? ''
                                    )
                            )

                        // Added: one block per resource with its combos (issue #35)
                        return (
                            <fieldset
                                key={resource.id}
                                className={classes.resourceBlock}
                            >
                                <legend className={classes.resourceTitle}>
                                    {resource.label}{' '}
                                    <span className={classes.year}>
                                        {lastTotal === null
                                            ? i18n.t('(no earlier total)')
                                            : i18n.t(
                                                  '(last total: {{count}})',
                                                  {
                                                      nsSeparator: false,
                                                      count: lastTotal,
                                                  }
                                              )}
                                    </span>
                                </legend>

                                {combos.length === 0 && (
                                    <p className={classes.formHint}>
                                        {i18n.t(
                                            'No categories found for this resource in DHIS2.'
                                        )}
                                    </p>
                                )}

                                {grid ? (
                                    // Changed: one tab per subject with one field per level,
                                    // instead of a 4 x 7 grid (issue #35)
                                    <div className={classes.subjectPanel}>
                                        <TabBar>
                                            {grid.rows.map((row) => (
                                                <Tab
                                                    key={row}
                                                    selected={row === subject}
                                                    onClick={(_, event) => {
                                                        // A tab is a button in the form, and must not submit it.
                                                        event?.preventDefault()
                                                        selectSubject(
                                                            resource.id,
                                                            row
                                                        )
                                                    }}
                                                >
                                                    {subjectHasInvalid(row)
                                                        ? i18n.t(
                                                              '{{subject}} (check)',
                                                              { subject: row }
                                                          )
                                                        : row}
                                                </Tab>
                                            ))}
                                        </TabBar>

                                        <div className={classes.fieldsCompact}>
                                            {subjectCombos.map((combo) =>
                                                renderField(
                                                    resource,
                                                    {
                                                        combo,
                                                        label: combo.column,
                                                    },
                                                    lastCombos
                                                )
                                            )}
                                        </div>

                                        {/* Added: total for the selected subject (issue #35) */}
                                        <p className={classes.formHint}>
                                            {subjectLastTotal === null
                                                ? i18n.t(
                                                      'Total {{subject}}: {{total}}',
                                                      {
                                                          nsSeparator: false,
                                                          subject,
                                                          total: subjectTotal,
                                                      }
                                                  )
                                                : i18n.t(
                                                      'Total {{subject}}: {{total}} (last count: {{last}})',
                                                      {
                                                          nsSeparator: false,
                                                          subject,
                                                          total: subjectTotal,
                                                          last: subjectLastTotal,
                                                      }
                                                  )}
                                        </p>
                                    </div>
                                ) : (
                                    // Changed: one field per combo, e.g. Good / Fair / Poor (issue #35)
                                    <div className={classes.fields}>
                                        {combos.map((combo) =>
                                            renderField(
                                                resource,
                                                {
                                                    combo,
                                                    label: combo.name,
                                                },
                                                lastCombos
                                            )
                                        )}
                                    </div>
                                )}
                            </fieldset>
                        )
                    })}
                </section>
            ))}

            <div className={classes.actions}>
                <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to inspection form')}
                </Button>
                {/* Invalid numbers cannot be sent.
                    Changed: also disabled while saving (issue #35) */}
                <Button
                    primary
                    large
                    type="submit"
                    disabled={hasInvalid || saving}
                    loading={saving}
                >
                    {i18n.t('Save resource count')}
                </Button>
                {/* Removed: "Saving is not connected yet" note (issue #35) */}
            </div>
        </form>
    )
}

// Changed: new props for combos, the last count and saving state (issue #35)
ResourceCountForm.propTypes = {
    // Values to start with when a saved count is edited again
    initialValues: PropTypes.objectOf(PropTypes.objectOf(PropTypes.string)),
    combosByResource: PropTypes.objectOf(
        PropTypes.arrayOf(
            PropTypes.shape({
                id: PropTypes.string.isRequired,
                name: PropTypes.string.isRequired,
            })
        )
    ).isRequired,
    previous: PropTypes.shape({
        combos: PropTypes.objectOf(PropTypes.objectOf(PropTypes.number))
            .isRequired,
        totals: PropTypes.objectOf(PropTypes.number).isRequired,
        year: PropTypes.number,
    }).isRequired,
    year: PropTypes.number.isRequired,
    onBack: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired,
    saving: PropTypes.bool,
}

export default ResourceCountForm
