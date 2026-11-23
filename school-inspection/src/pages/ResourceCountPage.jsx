// Choose a school and switch between its recorded counts and the entry form.
import i18n from '@dhis2/d2-i18n'
import {
    CircularLoader,
    Card,
    CssVariables,
    NoticeBox,
    SingleSelectField,
    SingleSelectOption,
} from '@dhis2/ui'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import BackToDashboard from '../components/navigation/BackToDashboard.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import ResourceCountOverview from '../components/resourceCount/ResourceCountOverview.jsx'
import ResourceCountRegistration from '../components/resourceCount/ResourceCountRegistration.jsx'
import classes from './ResourceCountPage.module.css'
// Fetches schools and earlier numbers from DHIS2 (issue #13)
import useResourceCensus from '@/hooks/useResourceCensus'

// Additional requirement 2: read-only overview of earlier numbers (issue #13)
// The same capture form can be opened here without starting an inspection.

// Replaces the placeholder page from issue #2 (issue #13)
const ResourceCountPage = () => {
    // A school sent from the previous page is selected automatically (issue #13)
    const schoolFromFlow = useLocation().state?.school?.id
    const [schoolId, setSchoolId] = useState(schoolFromFlow)
    const [registering, setRegistering] = useState(false)
    const comparisonRef = useRef(null)
    const focusComparison = useRef(false)

    const {
        schools,
        schoolsLoading,
        schoolsError,
        censusByUid,
        censusLoading,
        censusError,
        dataValues,
        historyDataValues,
        refresh,
        // True when an example school is selected (issue #13)
        isDemo,
    } = useResourceCensus(schoolId)
    const selectedSchool = schools.find(({ id }) => id === schoolId)

    // Wait for refreshed counts before moving the user to the comparison table.
    useEffect(() => {
        if (
            focusComparison.current &&
            !registering &&
            !censusLoading &&
            !censusError &&
            comparisonRef.current
        ) {
            focusComparison.current = false
            comparisonRef.current.scrollIntoView?.({ block: 'start' })
            comparisonRef.current.focus({ preventScroll: true })
        }
    }, [registering, censusLoading, censusError, schoolId])

    // District filter for the school list (issue #13)
    const [districtId, setDistrictId] = useState('')

    // Districts are taken from the schools' parents, so no extra request is needed (issue #13)
    const districts = useMemo(() => {
        const byId = new Map()
        schools.forEach(({ parent }) => {
            if (parent && !byId.has(parent.id)) {
                byId.set(parent.id, parent)
            }
        })
        return [...byId.values()].sort((a, b) =>
            a.displayName.localeCompare(b.displayName)
        )
    }, [schools])

    // Only schools in the selected district are shown, or all if none is selected (issue #13)
    const visibleSchools = useMemo(
        () =>
            districtId
                ? schools.filter(({ parent }) => parent?.id === districtId)
                : schools,
        [schools, districtId]
    )

    // Clears the selected school if it is not in the new district (issue #13)
    const handleDistrictChange = (selected) => {
        const newDistrict = selected || ''
        setDistrictId(newDistrict)
        const stillVisible = schools.some(
            ({ id, parent }) =>
                id === schoolId && (!newDistrict || parent?.id === newDistrict)
        )
        if (!stillVisible) {
            setSchoolId(undefined)
        }
    }

    return (
        <div className={classes.page}>
            {/* Makes DHIS2 colors and spacers available as CSS variables (issue #13) */}
            <CssVariables colors spacers theme />

            <div>
                <BackToDashboard />
                <header className={classes.header}>
                    <PageTitle className={classes.heading}>
                        {i18n.t('Resource count')}
                    </PageTitle>
                    <p className={classes.subtitle}>
                        {i18n.t(
                            'Record school resources and compare them with earlier counts.'
                        )}
                    </p>
                </header>
            </div>

            <Card className={classes.card}>
                {schoolsError && (
                    <NoticeBox
                        error
                        title={i18n.t('Could not load the schools')}
                    >
                        {i18n.t('Check your connection and reload the page.')}
                    </NoticeBox>
                )}

                <div className={classes.filters}>
                    {/* District filter, optional (issue #13) */}
                    <div className={classes.school}>
                        <SingleSelectField
                            label={i18n.t('District')}
                            disabled={registering}
                            placeholder={i18n.t('All districts')}
                            helpText={i18n.t(
                                'Choose a district to only show schools within it'
                            )}
                            clearable
                            loading={schoolsLoading}
                            selected={
                                districts.length > 0 ? districtId : undefined
                            }
                            onChange={({ selected }) =>
                                handleDistrictChange(selected)
                            }
                        >
                            {districts.map(({ id, displayName }) => (
                                <SingleSelectOption
                                    key={id}
                                    value={id}
                                    label={displayName}
                                />
                            ))}
                        </SingleSelectField>
                    </div>

                    {/* School select, with search as the list is long (issue #13) */}
                    <div className={classes.school}>
                        <SingleSelectField
                            label={i18n.t('School')}
                            disabled={registering}
                            filterable
                            noMatchText={i18n.t('No schools found')}
                            placeholder={i18n.t(
                                'Search for or choose a school'
                            )}
                            helpText={
                                districtId
                                    ? i18n.t(
                                          'Showing schools in the selected district'
                                      )
                                    : i18n.t(
                                          'Only schools available for resource counting are shown.'
                                      )
                            }
                            loading={schoolsLoading}
                            // The select cannot show a school that is not in the list yet
                            selected={
                                visibleSchools.some(({ id }) => id === schoolId)
                                    ? schoolId
                                    : undefined
                            }
                            onChange={({ selected }) => setSchoolId(selected)}
                        >
                            {visibleSchools.map(({ id, displayName }) => (
                                <SingleSelectOption
                                    key={id}
                                    value={id}
                                    label={displayName}
                                />
                            ))}
                        </SingleSelectField>
                    </div>
                </div>

                {!schoolsLoading && !schoolsError && schools.length === 0 && (
                    <p>{i18n.t('No schools available for resource counts.')}</p>
                )}

                {selectedSchool && !isDemo && (
                    <ResourceCountRegistration
                        key={schoolId}
                        school={selectedSchool}
                        isDemo={isDemo}
                        dataValues={dataValues}
                        loading={censusLoading}
                        error={censusError}
                        onSaved={refresh}
                        onEditingChange={(editing) => {
                            if (registering && !editing) {
                                focusComparison.current = true
                            }
                            setRegistering(editing)
                        }}
                    />
                )}

                {selectedSchool && censusLoading && (
                    <CircularLoader
                        small
                        aria-label={i18n.t('Loading resource numbers')}
                    />
                )}

                {selectedSchool && !censusLoading && censusError && (
                    <NoticeBox
                        error
                        title={i18n.t('Could not load the resource numbers')}
                    >
                        {i18n.t('Check your connection and try again.')}
                    </NoticeBox>
                )}

                {selectedSchool &&
                    !censusLoading &&
                    !censusError &&
                    !registering && (
                        <ResourceCountOverview
                            key={`overview-${schoolId}`}
                            records={censusByUid}
                            isDemo={isDemo}
                            dataValues={historyDataValues ?? dataValues}
                            comparisonRef={comparisonRef}
                        />
                    )}
            </Card>
        </div>
    )
}

export default ResourceCountPage
