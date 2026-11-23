import i18n from '@dhis2/d2-i18n'
import { Help, InputField, Tab, TabBar } from '@dhis2/ui'
import React from 'react'
import {
    compareResourceCounts,
    COUNT_STATUS,
} from '../../utils/resourceCount/compareResourceCounts.js'
import {
    isValidCount,
    lastCountText,
    toGrid,
    combosForSubject,
    mismatchText,
    missingText,
} from '../../utils/resourceCount/resourceCountForm.js'
import classes from './ResourceCount.module.css'

// Render one resource and its categories. The form keeps all entered values.
const ResourceCountResource = ({
    resource,
    combos,
    values,
    previous,
    savedValues,
    selectedSubject,
    onSubjectChange,
    onValueChange,
    saving,
    allowPartialCounts,
    active,
    check,
    showMissing,
    highlighted,
}) => {
    // Use the same field and feedback for plain lists and subject tabs.
    const renderField = (combo, label) => {
        const value = values?.[combo.id] ?? ''
        const invalid = !isValidCount(value)
        // The baseline comes from DHIS2 for this year, not the last input value.
        const saved = savedValues?.[combo.id]
        const changingSavedCount =
            allowPartialCounts &&
            value !== '' &&
            !invalid &&
            /^\d+$/.test(saved ?? '') &&
            Number(value) !== Number(saved)
        const comparison =
            allowPartialCounts &&
            active &&
            value !== '' &&
            !invalid &&
            lastCombos[combo.id] !== undefined
                ? compareResourceCounts(lastCombos[combo.id], Number(value))
                : null
        return (
            <div key={combo.id}>
                <InputField
                    name={`${resource.id}-${combo.id}`}
                    label={label}
                    type="number"
                    min="0"
                    step="1"
                    placeholder={allowPartialCounts ? '' : '0'}
                    value={value}
                    disabled={saving}
                    error={invalid}
                    dataTest={invalid ? 'resource-count-error' : undefined}
                    validationText={
                        invalid
                            ? i18n.t('Enter a whole number, 0 or more')
                            : undefined
                    }
                    helpText={
                        allowPartialCounts && lastCombos[combo.id] === undefined
                            ? undefined
                            : lastCountText(lastCombos[combo.id], previous.year)
                    }
                    onChange={({ value: next }) =>
                        onValueChange(combo.id, next)
                    }
                />
                {changingSavedCount && (
                    <Help>
                        {i18n.t('Saved: {{saved}} → Entered: {{current}}', {
                            nsSeparator: false,
                            saved: Number(saved),
                            current: Number(value),
                        })}
                    </Help>
                )}
                {comparison && (
                    <Help
                        warning={
                            comparison.status === COUNT_STATUS.INCREASE ||
                            comparison.status === COUNT_STATUS.DECREASE
                        }
                    >
                        {comparison.status === COUNT_STATUS.DECREASE
                            ? i18n.t(
                                  'Large decrease: {{change}}. Check the count.',
                                  {
                                      nsSeparator: false,
                                      change: comparison.changeText,
                                  }
                              )
                            : comparison.status === COUNT_STATUS.INCREASE
                              ? i18n.t(
                                    'Large increase: {{change}}. Check the count.',
                                    {
                                        nsSeparator: false,
                                        change: comparison.changeText,
                                    }
                                )
                              : comparison.changeText}
                    </Help>
                )}
            </div>
        )
    }

    const grid = toGrid(combos)
    // Compare individual categories when a count is incomplete.
    const currentValues = combos.map(({ id }) => values?.[id] ?? '')
    const incomplete = currentValues.some((value) => value === '')
    const knownValues = currentValues.filter(
        (value) => value !== '' && isValidCount(value)
    )
    const currentTotal = knownValues.reduce(
        (sum, value) => sum + Number(value),
        0
    )
    const lastTotal = previous.total ?? null
    const lastCombos = previous.combos ?? {}

    // Calculate the total for the selected subject.
    const subject = grid ? (selectedSubject ?? grid.rows[0]) : null
    const subjectCombos = grid ? combosForSubject(grid, subject) : []
    const subjectTotal = subjectCombos.reduce((sum, combo) => {
        const value = values?.[combo.id]
        return isValidCount(value ?? '') && value ? sum + Number(value) : sum
    }, 0)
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
            (combo) => !isValidCount(values?.[combo.id] ?? '')
        )

    // Keep category fields together under their resource heading.
    return (
        <fieldset
            key={resource.id}
            id={`resource-${resource.id}`}
            className={`${classes.resourceBlock} ${highlighted ? classes.qualityTarget : ''}`}
        >
            <legend className={classes.resourceTitle}>
                {resource.label}{' '}
                {!allowPartialCounts && (
                    <>
                        <span className={classes.year}>
                            {lastTotal === null
                                ? i18n.t('(no earlier total)')
                                : i18n.t('(last total: {{count}})', {
                                      nsSeparator: false,
                                      count: lastTotal,
                                  })}
                        </span>
                        {previous.year && (
                            <span className={classes.year}>
                                {' '}
                                ({previous.year})
                            </span>
                        )}
                    </>
                )}
                {check && (
                    <span className={classes.year}>
                        {' · '}
                        {check.count !== null
                            ? i18n.t('{{number}} in the inspection form', {
                                  number: check.count,
                              })
                            : i18n.t('yes in the inspection form')}
                    </span>
                )}
            </legend>

            {allowPartialCounts && knownValues.length > 0 && (
                <p className={classes.formHint}>
                    {incomplete
                        ? i18n.t(
                              'Counted so far: {{total}} (incomplete count)',
                              {
                                  nsSeparator: false,
                                  total: currentTotal,
                              }
                          )
                        : i18n.t('Total counted: {{total}}', {
                              nsSeparator: false,
                              total: currentTotal,
                          })}
                </p>
            )}
            {check?.mismatch && (
                <div data-test="resource-count-error">
                    <Help error>{mismatchText(check)}</Help>
                </div>
            )}
            {check?.missing && showMissing && !check.mismatch && (
                <div data-test="resource-count-error">
                    <Help error>{missingText(check)}</Help>
                </div>
            )}

            {combos.length === 0 && (
                <p className={classes.formHint}>
                    {i18n.t('No categories found for this resource in DHIS2.')}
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
                                    onSubjectChange(row)
                                }}
                            >
                                {subjectHasInvalid(row)
                                    ? i18n.t('{{subject}} (check)', {
                                          subject: row,
                                      })
                                    : row}
                            </Tab>
                        ))}
                    </TabBar>

                    <div className={classes.fieldsCompact}>
                        {subjectCombos.map((combo) =>
                            renderField(combo, combo.column)
                        )}
                    </div>

                    {/* Show the selected subject total separately from the resource total. */}
                    {!allowPartialCounts && (
                        <p className={classes.formHint}>
                            {subjectLastTotal === null
                                ? i18n.t('Total {{subject}}: {{total}}', {
                                      nsSeparator: false,
                                      subject,
                                      total: subjectTotal,
                                  })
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
                    )}
                </div>
            ) : (
                // For categories without subjects, show one field per category.
                <div className={classes.fields}>
                    {combos.map((combo) => renderField(combo, combo.name))}
                </div>
            )}
        </fieldset>
    )
}

export default ResourceCountResource
