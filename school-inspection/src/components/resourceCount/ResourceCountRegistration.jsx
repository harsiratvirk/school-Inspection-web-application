import { useDataEngine, useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Button, CircularLoader, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useRef, useState } from 'react'
import { resourceCountRegistrationQuery } from '../../api/resourceCountRegistration.js'
import { saveResourceCount } from '../../api/saveResourceCount.js'
import {
    getRegistrationProblem,
    getResourceCombos,
    getRegistrationCounts,
    hasUnsavedEntries,
    prepareRegistration,
} from '../../utils/resourceCount/resourceCountRegistration.js'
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
    // Standalone counts belong to the current year; inspection counts use the visit year.
    const year = new Date().getFullYear()
    const [mode, setMode] = useState('overview')
    const [values, setValues] = useState(null)
    const [saving, setSaving] = useState(false)
    const sending = useRef(false)
    const [message, setMessage] = useState(null)
    const messageRef = useRef(null)
    useEffect(() => {
        if (message && message.focus !== false) {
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
            {mode === 'edit' && (
                <Button
                    icon={<IconArrowLeft16 />}
                    disabled={saving}
                    onClick={() => {
                        // Keep the local entries so returning does not discard them.
                        setMode('overview')
                        onEditingChange(false)
                        // Nothing to warn about when no field was changed.
                        setMessage(
                            hasUnsavedEntries(values, records.current)
                                ? {
                                      info: true,
                                      // The overview receives focus instead of this notice.
                                      focus: false,
                                      text: i18n.t(
                                          'Your entries are kept on this page but have not been saved. Open the form again to continue.'
                                      ),
                                  }
                                : null
                        )
                    }}
                >
                    {i18n.t('Back to overview')}
                </Button>
            )}
            <h2
                id="register-resource-count-heading"
                className={classes.groupTitle}
            >
                {mode === 'edit'
                    ? i18n.t('This count ({{year}})', { year })
                    : i18n.t('Resource count for {{year}}', { year })}
            </h2>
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
                        'No resources are available to count for this school.'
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
                        {i18n.t('Enter or update counts')}
                    </Button>
                </>
            )}
            {mode === 'edit' && (
                <>
                    <p>
                        {i18n.t(
                            'Enter the counts you know. Leave unknown counts empty and enter 0 when there are none. Empty fields will not remove saved counts.'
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
