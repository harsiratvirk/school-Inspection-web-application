// Choose a school, then open its completed visits. The URL can point to one visit.
import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import React, { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { schoolSelectionQuery } from '../api/schoolQueries.js'
import BackToDashboard from '../components/navigation/BackToDashboard.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import InspectionSchoolPicker from '../components/previousInspections/InspectionSchoolPicker.jsx'
import classes from '../components/previousInspections/PreviousInspections.module.css'
import SchoolInspectionHistory from '../components/previousInspections/SchoolInspectionHistory.jsx'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import { getSchoolsWithInspectionAvailability } from '../utils/inspectionSetup/getSchoolsWithInspectionAvailability.js'
import './SchoolsPage.css'

const PreviousInspectionsPage = () => {
    const { state } = useLocation()
    const inspectionReturn = state?.inspectionReturn
    // Keep search and the school-list page when returning from a visit.
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [searchParams, setSearchParams] = useSearchParams()
    const { data, loading, error } = useDataQuery(schoolSelectionQuery)
    const districts =
        data?.me?.organisationUnits?.filter(({ level }) => level === 3) ?? []
    const assignedUnits = data?.inspectionProgram?.organisationUnits
    const schools = getSchoolsWithInspectionAvailability(
        districts,
        Array.isArray(assignedUnits) ? assignedUnits : []
    )
        .filter(({ inspectionReady }) => inspectionReady)
        .sort((a, b) =>
            a.displayName.localeCompare(b.displayName, undefined, {
                sensitivity: 'base',
            })
        )
    const selectedSchool = schools.find(
        ({ id }) => id === searchParams.get('schoolId')
    )

    // Wait for a school choice instead of loading visits for every district.
    const history = useSchoolInspections(districts, {
        schoolId: selectedSchool?.id,
        enabled: Boolean(selectedSchool),
    })

    // Show one of two views:
    // 1. InspectionSchoolPicker: search for and choose a school.
    // 2. SchoolInspectionHistory: show visits and details for the chosen school.
    return (
        <main className="schools-page">
            <BackToDashboard />
            <header className={classes.pageHeader}>
                <PageTitle>{i18n.t('Previous inspections')}</PageTitle>
            </header>
            {!loading && !error && selectedSchool ? (
                <SchoolInspectionHistory
                    key={`${selectedSchool.id}:${searchParams.get('eventId') ?? ''}`}
                    school={selectedSchool}
                    history={history}
                    initialEventId={searchParams.get('eventId') ?? ''}
                    onChangeSchool={() => setSearchParams({})}
                    inspectionReturn={inspectionReturn}
                />
            ) : (
                <InspectionSchoolPicker
                    schools={schools}
                    loading={loading}
                    error={error || !Array.isArray(assignedUnits)}
                    searchTerm={searchTerm}
                    page={page}
                    onSearchChange={(value) => {
                        setSearchTerm(value)
                        setPage(1)
                        setSearchParams({})
                    }}
                    onPageChange={setPage}
                    onSelectSchool={(schoolId) => setSearchParams({ schoolId })}
                />
            )}
        </main>
    )
}

export default PreviousInspectionsPage
