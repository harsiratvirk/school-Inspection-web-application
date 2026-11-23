import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useRef, useState } from 'react'
import {
    isValidCount,
    toGrid,
    combosForSubject,
    mismatchText,
    missingText,
} from '../../utils/resourceCount/resourceCountForm.js'
import { getResourceCountQuality } from '../../utils/resourceCount/resourceCountQuality.js'
import ErrorSummary from '../form/ErrorSummary.jsx'
import classes from './ResourceCount.module.css'
import ResourceCountQualityNotice from './ResourceCountQualityNotice.jsx'
import ResourceCountResource from './ResourceCountResource.jsx'
import { getResourceGroups } from '@/utils/resourceCount/resourceCountConfig'

// Keep entered counts, field checks and navigation together.
// Each resource has category fields. The parent handles saving or moving to Review.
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
    // Keep typed values under their resource and category IDs.
    const [values, setValues] = useState(initialValues ?? {})
    // Keep the parent draft up to date, including when the browser Back button is used.
    const valuesChange = useRef(onValuesChange)
    valuesChange.current = onValuesChange
    useEffect(() => {
        valuesChange.current?.(values)
    }, [values])
    // Each resource remembers its selected subject tab.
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

    // Change one category without losing other entered values.
    const setValue = (resourceId, comboId, next) => {
        setActiveResourceIds((ids) =>
            ids.includes(resourceId) ? ids : [...ids, resourceId]
        )
        setValues((prev) => ({
            ...prev,
            [resourceId]: { ...prev[resourceId], [comboId]: next },
        }))
    }

    // Switching subjects keeps the numbers entered in other tabs.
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
                // Let the parent decide whether to save now or continue the inspection.
                onSubmit(values)
            }}
            aria-label={i18n.t('Resource count for {{year}}', { year })}
        >
            {/* Compare annual resource counts, rather than inspection dates. */}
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
                    {group.resources.map((resource) => (
                        <ResourceCountResource
                            key={resource.id}
                            resource={resource}
                            combos={combosByResource[resource.id] ?? []}
                            values={values[resource.id] ?? {}}
                            savedValues={savedValues[resource.id] ?? {}}
                            previous={{
                                total: previous.totals[resource.id],
                                combos: previous.combos[resource.id] ?? {},
                                year: previous.years?.[resource.id],
                            }}
                            selectedSubject={selectedSubjects[resource.id]}
                            onSubjectChange={(subject) =>
                                selectSubject(resource.id, subject)
                            }
                            onValueChange={(comboId, next) =>
                                setValue(resource.id, comboId, next)
                            }
                            saving={saving}
                            allowPartialCounts={allowPartialCounts}
                            active={activeResourceIds.includes(resource.id)}
                            check={checkResource(resource.id)}
                            showMissing={errorAttempt > 0}
                            highlighted={
                                focusTarget?.resourceId === resource.id
                            }
                        />
                    ))}
                </section>
            ))}

            {errorAttempt > 0 && hasErrors && (
                <ErrorSummary
                    problems={problems}
                    getTitle={(count) =>
                        i18n.t('Check {{count}} answers before continuing.', {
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
                {/* Prevent another submission while saving, or when numbers are invalid. */}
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

// Document the values and callbacks needed by the shared form.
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
