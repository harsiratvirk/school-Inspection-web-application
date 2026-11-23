import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Help,
    IconArrowLeft16,
    InputField,
    Tab,
    TabBar,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useRef, useState } from 'react'
import {
    compareResourceCounts,
    COUNT_STATUS,
} from '../../utils/compareResourceCounts.js'
import { getResourceCountQuality } from '../../utils/resourceCountQuality.js'
import ErrorSummary from '../form/ErrorSummary.jsx'
import classes from './ResourceCount.module.css'
import ResourceCountQualityNotice from './ResourceCountQualityNotice.jsx'
import { getResourceGroups } from '@/utils/resourceCountConfig'

// Check if value is empty or a number that is 0 or larger.
const isValidCount = (value) =>
    value === '' || (/^\d+$/.test(value) && Number(value) >= 0)

// Added: text for the last counted number of one field (issue #35)
const lastCountText = (value, year) =>
    value === null || value === undefined
        ? i18n.t('Last recorded count: none', { nsSeparator: false })
        : year
          ? i18n.t('Last recorded count: {{count}} ({{year}})', {
                nsSeparator: false,
                count: value,
                year,
            })
          : i18n.t('Last recorded count: {{count}}', {
                nsSeparator: false,
                count: value,
            })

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
    inspectionCounts = {},
    unavailableResources = [],
    requiredResources = [],
    initialValues,
    savedValues = {},
    saving,
    onBack,
    onSubmit,
    onValuesChange,
    backLabel = i18n.t('Back to inspection form'),
    submitLabel = i18n.t('Continue to review'),
    allowPartialCounts = false,
}) => {
    // Changed: values are stored per resource and combo:
    // { [resourceId]: { [comboId]: string } } (issue #35)
    const [values, setValues] = useState(initialValues ?? {})
    // Tell the page what is typed, so it can be kept if the inspector leaves the form
    // in another way than the Back button (e.g. the browser's back button).
    const valuesChange = useRef(onValuesChange)
    valuesChange.current = onValuesChange
    useEffect(() => {
        valuesChange.current?.(values)
    }, [values])
    // Added: selected subject tab per resource: { [resourceId]: subject } (issue #35)
    const [selectedSubjects, setSelectedSubjects] = useState({})
    const [activeResourceIds, setActiveResourceIds] = useState([])
    const [focusTarget, setFocusTarget] = useState(null)
    const hasInvalid = Object.values(values)
        .flatMap((byCombo) => Object.values(byCombo))
        .some((value) => !isValidCount(value))
    // Resources the inspection form said the school does not have are not asked about.
    const groups = getResourceGroups()
        .map((group) => ({
            ...group,
            resources: group.resources.filter(
                (resource) => !unavailableResources.includes(resource.id)
            ),
        }))
        .filter((group) => group.resources.length > 0)

    // The inspection form also asked about some of these resources (e.g. classrooms).
    // A resource it says exists must be counted, and the categories must add up
    // to the number entered there.
    const checkResource = (resourceId) => {
        const count = inspectionCounts[resourceId] ?? null
        const required = requiredResources.includes(resourceId)
        if (count === null && !required) {
            return null
        }
        const entered = Object.values(values[resourceId] ?? {})
        const total = entered.reduce(
            (sum, value) =>
                isValidCount(value ?? '') && value ? sum + Number(value) : sum,
            0
        )
        return {
            count,
            required,
            total,
            missing: required && total === 0,
            mismatch:
                count !== null &&
                entered.some((value) => value !== '') &&
                total !== count,
        }
    }
    const hasCountErrors = groups.some((group) =>
        group.resources.some((resource) => {
            const check = checkResource(resource.id)
            return check?.mismatch || check?.missing
        })
    )
    const hasErrors = hasInvalid || hasCountErrors

    const mismatchText = (check) =>
        i18n.t(
            'The categories add up to {{total}}, but you entered {{expected}} in the inspection form. Change the numbers so they match before saving.',
            { total: check.total, expected: check.count }
        )
    const missingText = (check) =>
        check.count !== null
            ? i18n.t(
                  'You entered {{expected}} in the inspection form, so count them here too.',
                  { expected: check.count }
              )
            : i18n.t(
                  'You answered Yes in the inspection form, so count it here too.'
              )
    // All problems in one list, shown by the Save button after a failed save.
    const problems = groups.flatMap((group) =>
        group.resources.flatMap((resource) => {
            const check = checkResource(resource.id)
            const invalid = Object.values(values[resource.id] ?? {}).some(
                (value) => !isValidCount(value ?? '')
            )
            return [
                invalid && i18n.t('Enter a whole number, 0 or more'),
                check?.mismatch && mismatchText(check),
                check?.missing && !check.mismatch && missingText(check),
            ]
                .filter(Boolean)
                .map((text) => ({
                    key: `${resource.id}-${text}`,
                    targetId: `resource-${resource.id}`,
                    label: resource.label,
                    message: text,
                }))
        })
    )

    // Save stays pressable. With errors it takes the inspector to the first one instead.
    const formRef = useRef(null)
    // Quality-check links open the right subject tab before focusing its field.
    useEffect(() => {
        if (!focusTarget) {
            return
        }
        const input = formRef.current?.querySelector(
            `[name="${focusTarget.resourceId}-${focusTarget.comboId}"]`
        )
        input?.scrollIntoView?.({ block: 'center' })
        input?.focus({ preventScroll: true })
    }, [focusTarget])
    const [errorAttempt, setErrorAttempt] = useState(0)
    useEffect(() => {
        if (errorAttempt === 0) {
            return
        }
        const error = formRef.current?.querySelector(
            '[data-test="resource-count-error"]'
        )
        error?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
        error?.querySelector('input')?.focus({ preventScroll: true })
    }, [errorAttempt])

    // Added: update one combo value for one resource (issue #35)
    const setValue = (resourceId, comboId, next) => {
        setActiveResourceIds((ids) =>
            ids.includes(resourceId) ? ids : [...ids, resourceId]
        )
        setValues((prev) => ({
            ...prev,
            [resourceId]: { ...prev[resourceId], [comboId]: next },
        }))
    }

    // Added: switch subject tab for one resource. Values in other tabs are kept (issue #35)
    const selectSubject = (resourceId, subject) =>
        setSelectedSubjects((prev) => ({ ...prev, [resourceId]: subject }))

    const quality = allowPartialCounts
        ? getResourceCountQuality(values, {
              activeResourceIds,
              combos: combosByResource,
              previous,
          })
        : []
    const hasPrevious = groups.some((group) =>
        group.resources.some((resource) =>
            (combosByResource[resource.id] ?? []).some(({ id }) =>
                Number.isFinite(previous.combos[resource.id]?.[id])
            )
        )
    )
    const openQualityField = (finding) => {
        const comboId = finding.changes[0]?.comboId ?? finding.missingIds[0]
        const grid = toGrid(combosByResource[finding.resourceId] ?? [])
        const subject = grid?.rows.find((row) =>
            combosForSubject(grid, row).some(({ id }) => id === comboId)
        )
        if (subject) {
            selectSubject(finding.resourceId, subject)
        }
        setFocusTarget({ resourceId: finding.resourceId, comboId })
    }

    // An invalid number can sit in a subject tab that is not open. Open that tab,
    // so the error can be shown.
    const showHiddenInvalidTabs = () => {
        for (const group of groups) {
            for (const resource of group.resources) {
                const grid = toGrid(combosByResource[resource.id] ?? [])
                if (!grid) {
                    continue
                }
                const hasInvalidInTab = (row) =>
                    combosForSubject(grid, row).some(
                        (combo) =>
                            !isValidCount(values[resource.id]?.[combo.id] ?? '')
                    )
                const open = selectedSubjects[resource.id] ?? grid.rows[0]
                const invalidRow = grid.rows.find(hasInvalidInTab)
                if (invalidRow && !hasInvalidInTab(open)) {
                    selectSubject(resource.id, invalidRow)
                }
            }
        }
    }

    // Added: one number field for one combo, used both with and without tabs (issue #35)
    const renderField = (resource, { combo, label }, lastCombos) => {
        const value = values[resource.id]?.[combo.id] ?? ''
        const invalid = !isValidCount(value)
        // The baseline comes from DHIS2 for this year, not the last input value.
        const saved = savedValues[resource.id]?.[combo.id]
        const changingSavedCount =
            allowPartialCounts &&
            value !== '' &&
            !invalid &&
            /^\d+$/.test(saved ?? '') &&
            Number(value) !== Number(saved)
        const comparison =
            allowPartialCounts &&
            activeResourceIds.includes(resource.id) &&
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
                            : lastCountText(
                                  lastCombos[combo.id],
                                  previous.years?.[resource.id]
                              )
                    }
                    onChange={({ value: next }) =>
                        setValue(resource.id, combo.id, next)
                    }
                />
                {changingSavedCount && (
                    <Help>
                        {i18n.t(
                            'Previously saved: {{saved}} → New count: {{current}}',
                            {
                                nsSeparator: false,
                                saved: Number(saved),
                                current: Number(value),
                            }
                        )}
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

    return (
        <form
            ref={formRef}
            noValidate
            className={classes.content}
            onSubmit={(event) => {
                event.preventDefault()
                if (saving) {
                    return
                }
                if (hasErrors) {
                    showHiddenInvalidTabs()
                    setErrorAttempt((attempt) => attempt + 1)
                    return
                }
                // Changed: send the values to the page, which saves them (issue #35)
                onSubmit(values)
            }}
            aria-label={i18n.t('Resource count for {{year}}', { year })}
        >
            {/* Changed: compares with the last count year instead of the last inspection date (issue #35) */}
            <p className={classes.formHint}>
                {allowPartialCounts
                    ? hasPrevious
                        ? i18n.t(
                              'Earlier counts are shown with their recorded year.'
                          )
                        : i18n.t('No earlier counts available for comparison.')
                    : previous.years
                      ? i18n.t(
                            'Last recorded counts and their years are shown with each resource.'
                        )
                      : previous.year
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
                        // Compare individual categories when a count is incomplete.
                        const currentValues = combos.map(
                            ({ id }) => values[resource.id]?.[id] ?? ''
                        )
                        const incomplete = currentValues.some(
                            (value) => value === ''
                        )
                        const knownValues = currentValues.filter(
                            (value) => value !== '' && isValidCount(value)
                        )
                        const currentTotal = knownValues.reduce(
                            (sum, value) => sum + Number(value),
                            0
                        )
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

                        const check = checkResource(resource.id)

                        // Added: one block per resource with its combos (issue #35)
                        return (
                            <fieldset
                                key={resource.id}
                                id={`resource-${resource.id}`}
                                className={`${classes.resourceBlock} ${focusTarget?.resourceId === resource.id ? classes.qualityTarget : ''}`}
                            >
                                <legend className={classes.resourceTitle}>
                                    {resource.label}{' '}
                                    {!allowPartialCounts && (
                                        <>
                                            <span className={classes.year}>
                                                {lastTotal === null
                                                    ? i18n.t(
                                                          '(no earlier total)'
                                                      )
                                                    : i18n.t(
                                                          '(last total: {{count}})',
                                                          {
                                                              nsSeparator: false,
                                                              count: lastTotal,
                                                          }
                                                      )}
                                            </span>
                                            {previous.years?.[resource.id] && (
                                                <span className={classes.year}>
                                                    {' '}
                                                    (
                                                    {
                                                        previous.years[
                                                            resource.id
                                                        ]
                                                    }
                                                    )
                                                </span>
                                            )}
                                        </>
                                    )}
                                    {check && (
                                        <span className={classes.year}>
                                            {' · '}
                                            {check.count !== null
                                                ? i18n.t(
                                                      '{{number}} in the inspection form',
                                                      { number: check.count }
                                                  )
                                                : i18n.t(
                                                      'yes in the inspection form'
                                                  )}
                                        </span>
                                    )}
                                </legend>

                                {allowPartialCounts &&
                                    knownValues.length > 0 && (
                                        <p className={classes.formHint}>
                                            {incomplete
                                                ? i18n.t(
                                                      'Counted so far: {{total}} (incomplete count)',
                                                      {
                                                          nsSeparator: false,
                                                          total: currentTotal,
                                                      }
                                                  )
                                                : i18n.t(
                                                      'Total counted: {{total}}',
                                                      {
                                                          nsSeparator: false,
                                                          total: currentTotal,
                                                      }
                                                  )}
                                        </p>
                                    )}
                                {check?.mismatch && (
                                    <div data-test="resource-count-error">
                                        <Help error>{mismatchText(check)}</Help>
                                    </div>
                                )}
                                {check?.missing &&
                                    errorAttempt > 0 &&
                                    !check.mismatch && (
                                        <div data-test="resource-count-error">
                                            <Help error>
                                                {missingText(check)}
                                            </Help>
                                        </div>
                                    )}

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
                                        {!allowPartialCounts && (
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
                                        )}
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

            {errorAttempt > 0 && hasErrors && (
                <ErrorSummary
                    problems={problems}
                    getTitle={(count) =>
                        i18n.t('Fix {{count}} answers before you continue', {
                            count,
                        })
                    }
                />
            )}

            {allowPartialCounts && (
                <ResourceCountQualityNotice
                    findings={quality}
                    onOpen={openQualityField}
                />
            )}

            <div className={classes.actions}>
                {onBack && (
                    <Button
                        icon={<IconArrowLeft16 />}
                        onClick={() => onBack(values)}
                        disabled={saving}
                    >
                        {backLabel}
                    </Button>
                )}
                {/* Invalid numbers cannot be sent.
                    Changed: also disabled while saving (issue #35) */}
                <Button
                    primary
                    large
                    type="submit"
                    disabled={saving}
                    loading={saving}
                >
                    {submitLabel}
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
    savedValues: PropTypes.objectOf(PropTypes.objectOf(PropTypes.string)),
    combosByResource: PropTypes.objectOf(
        PropTypes.arrayOf(
            PropTypes.shape({
                id: PropTypes.string.isRequired,
                name: PropTypes.string.isRequired,
            })
        )
    ).isRequired,
    // Numbers from the inspection form, per resource ID (e.g. classrooms)
    inspectionCounts: PropTypes.objectOf(PropTypes.number),
    // Resource IDs the inspection form answered No for, e.g. computerLab
    unavailableResources: PropTypes.arrayOf(PropTypes.string),
    previous: PropTypes.shape({
        combos: PropTypes.objectOf(PropTypes.objectOf(PropTypes.number))
            .isRequired,
        totals: PropTypes.objectOf(PropTypes.number).isRequired,
        year: PropTypes.number,
        years: PropTypes.objectOf(PropTypes.number),
    }).isRequired,
    year: PropTypes.number.isRequired,
    backLabel: PropTypes.string,
    submitLabel: PropTypes.string,
    allowPartialCounts: PropTypes.bool,
    onBack: PropTypes.func,
    onValuesChange: PropTypes.func,
    onSubmit: PropTypes.func.isRequired,
    saving: PropTypes.bool,
}

export default ResourceCountForm
