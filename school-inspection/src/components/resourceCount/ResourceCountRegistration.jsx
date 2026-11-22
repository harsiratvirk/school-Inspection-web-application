import { useDataEngine, useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    NoticeBox,
    SingleSelectField,
    SingleSelectOption,
} from '@dhis2/ui'
import React, { useEffect, useRef, useState } from 'react'
import { resourceCountRegistrationQuery } from '../../api/resourceCountRegistration.js'
import {
    getRegistrationProblem,
    getResourceCombos,
    getRegistrationCounts,
    prepareRegistration,
} from '../../utils/resourceCountRegistration.js'
import { saveResourceCount } from '../../utils/resourceCountSave.js'
import classes from './ResourceCount.module.css'
import ResourceCountForm from './ResourceCountForm.jsx'

// Standalone capture: no Tracker event or inspection-program assignment is needed.
const ResourceCountRegistration = ({
    school,
    isDemo,
    dataValues,
    loading,
    error,
    onSaved,
    onEditingChange,
}) => {
    const engine = useDataEngine()
    const metadata = useDataQuery(resourceCountRegistrationQuery, {
        lazy: isDemo,
    })
    const thisYear = new Date().getFullYear()
    const [year, setYear] = useState(thisYear)
    const [mode, setMode] = useState('overview')
    const [values, setValues] = useState(null)
    const [saving, setSaving] = useState(false)
    const sending = useRef(false)
    const [message, setMessage] = useState(null)
    const messageRef = useRef(null)
    useEffect(() => {
        if (message) {
            messageRef.current?.scrollIntoView?.({ block: 'center' })
            messageRef.current?.focus({ preventScroll: true })
        }
    }, [message])
    const problem = isDemo
        ? i18n.t('Example schools cannot save resource counts.')
        : getRegistrationProblem(metadata.data?.dataSet, school.id)
    const combos = getResourceCombos(metadata.data?.dataSet)
    const records = getRegistrationCounts(dataValues, {
        schoolId: school.id,
        year,
        combos,
    })
    const ready =
        !isDemo && !metadata.loading && !metadata.error && !loading && !error
    const hasFields = Object.values(combos).some((items) => items.length > 0)
    const hasRecorded = Object.values(records.current).some(
        (byCombo) => Object.keys(byCombo).length > 0
    )
    const close = () => {
        if (sending.current) {
            return
        }
        setMode('overview')
        setMessage(null)
        onEditingChange(false)
    }
    const save = async (next) => {
        if (sending.current || !ready || problem) {
            return
        }
        setValues(next)
        let changes
        try {
            const prepared = prepareRegistration(next, records.current, combos)
            changes = prepared.changes
            // Existing counts need no new import. An empty form is not a saved count.
            if (!changes.length) {
                setMode('overview')
                onEditingChange(false)
                setMessage({
                    info: true,
                    text: prepared.hasCounts
                        ? i18n.t('These counts are already saved.')
                        : i18n.t('No counts entered.'),
                })
                return
            }
        } catch (error) {
            setMessage({ error: true, validation: true, text: error.message })
            return
        }
        sending.current = true
        setSaving(true)
        setMessage(null)
        let saved = false
        try {
            await saveResourceCount(engine, {
                orgUnit: school.id,
                period: String(year),
                dataValues: changes,
            })
            saved = true
            // A refresh failure must not turn a successful save into another submission.
            setMode('overview')
            setValues(null)
            setMessage({
                text: i18n.t(
                    'Resource counts saved for {{school}} for {{year}}.',
                    { school: school.displayName, year }
                ),
            })
            try {
                await onSaved()
            } catch {
                setMessage({
                    warning: true,
                    text: i18n.t(
                        'The counts were saved, but the overview could not be refreshed. Reload the page to see them.'
                    ),
                })
            }
        } catch (error) {
            setMessage({ error: true, text: error.message })
        } finally {
            sending.current = false
            setSaving(false)
            onEditingChange(!saved)
        }
    }
    return (
        <section
            className={classes.registration}
            aria-labelledby="register-resource-count-heading"
        >
            <h2
                id="register-resource-count-heading"
                className={classes.groupTitle}
            >
                {i18n.t('Register resource counts')}
            </h2>
            <SingleSelectField
                className={classes.registrationYear}
                label={i18n.t('Year')}
                selected={String(year)}
                disabled={mode !== 'overview' || saving}
                onChange={({ selected }) => {
                    setYear(Number(selected))
                    setValues(null)
                    setMessage(null)
                }}
            >
                {Array.from(
                    { length: thisYear - 2015 + 1 },
                    (_, index) => thisYear - index
                ).map((value) => (
                    <SingleSelectOption
                        key={value}
                        value={String(value)}
                        label={String(value)}
                    />
                ))}
            </SingleSelectField>
            {(metadata.loading || loading) && !isDemo && (
                <div role="status">
                    <CircularLoader small />
                    {i18n.t('Loading resource counts...')}
                </div>
            )}
            {(metadata.error || error) && !isDemo && (
                <NoticeBox
                    error
                    title={i18n.t('Could not load resource counts')}
                >
                    {i18n.t('Reload the page before registering counts.')}
                </NoticeBox>
            )}
            {(isDemo || ready) && problem && <p>{problem}</p>}
            {message && (
                <div
                    ref={messageRef}
                    tabIndex={-1}
                    role={message.error ? 'alert' : 'status'}
                >
                    <NoticeBox
                        error={Boolean(message.error)}
                        warning={Boolean(message.warning)}
                        valid={
                            !message.error && !message.warning && !message.info
                        }
                        title={
                            message.error
                                ? message.validation
                                    ? i18n.t('Check the entered counts')
                                    : i18n.t('Could not save resource counts')
                                : i18n.t('Resource count')
                        }
                    >
                        {message.text}
                    </NoticeBox>
                </div>
            )}
            {ready && !problem && !hasFields && (
                <p>
                    {i18n.t(
                        'No resource fields are available for registration.'
                    )}
                </p>
            )}
            {ready && !problem && hasFields && mode === 'overview' && (
                <>
                    <p>
                        {hasRecorded
                            ? i18n.t(
                                  'Some counts are recorded for {{year}}. You can add missing counts or update existing numbers.',
                                  { year }
                              )
                            : i18n.t(
                                  'No resource counts recorded for {{year}}.',
                                  { year }
                              )}
                    </p>
                    <Button
                        primary
                        disabled={saving}
                        onClick={() => {
                            setValues(values ?? records.current)
                            setMode('edit')
                            setMessage(null)
                            onEditingChange(true)
                        }}
                    >
                        {i18n.t('Register resource count')}
                    </Button>
                </>
            )}
            {mode === 'edit' && (
                <>
                    <p>
                        {i18n.t(
                            'Enter the counts you know. Leave unknown counts empty. Enter 0 only when you have counted none. Blank fields do not delete saved counts.'
                        )}
                    </p>
                    <ResourceCountForm
                        key={`${school.id}:${year}:edit`}
                        year={year}
                        combosByResource={combos}
                        previous={records.previous}
                        initialValues={values}
                        savedValues={records.current}
                        saving={saving}
                        onValuesChange={setValues}
                        onSubmit={save}
                        onBack={close}
                        backLabel={i18n.t('Back to overview')}
                        submitLabel={i18n.t('Save counts')}
                        allowPartialCounts
                        unavailableResources={Object.entries(combos)
                            .filter(([, items]) => !items.length)
                            .map(([id]) => id)}
                    />
                </>
            )}
        </section>
    )
}
export default ResourceCountRegistration
