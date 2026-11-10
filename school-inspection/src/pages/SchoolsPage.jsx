// Main page for selecting a school to inspect. Shows a list of schools assigned to the logged-in user, with search and filter options.

import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Button, CircularLoader, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import InspectionProgress from '../components/InspectionProgress.jsx'
import SchoolFilters from '../components/SchoolFilters.jsx'
import SchoolResults from '../components/SchoolResults.jsx'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import {compareSchoolNames, prepareSchoolsWithHistory,} from '../utils/sortSchools.js'
import './SchoolsPage.css'

const PAGE_SIZE = 10

// Fetch the districts and schools assigned to the logged-in user.
const districtQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,level,children[id,name,displayName,level]]',
        },
    },
}

const SchoolsPage = ({ onStartInspection, onBackToDashboard }) => {
    const navigate = useNavigate()
    const handleStartInspection = (school) => {
        if (onStartInspection) {
            onStartInspection(school)
            return
        }
        navigate(`/inspection/start?schoolId=${encodeURIComponent(school.id)}`, {
            state: { school },
        })
    }
    const {
        data: districtData,
        loading: districtLoading,
        error: districtError,
    } = useDataQuery(districtQuery)

    // Get the districts assigned to the user.
    const districts =
        districtData?.me?.organisationUnits?.filter(
            (orgUnit) => orgUnit.level === 3
        ) ?? []

    const [selectedDistrict, setSelectedDistrict] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const searchText = searchTerm.trim().toLowerCase()

    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.displayName

    // Combine schools from all available districts.
    const availableSchools = districts.flatMap((district) =>
        (district.children ?? []).map((school) => ({
            ...school,
            districtId: district.id,
            districtName: district.displayName,
        }))
    )

    const inspectionHistory = useSchoolInspections(districts)
    // Sort schools by inspection history, or show the loading/error state if the history is not ready.
    const schoolsWithHistory =
        inspectionHistory.state === 'ready' ? prepareSchoolsWithHistory(availableSchools, inspectionHistory.events)
        : availableSchools.map((school) => ({
            ...school,inspection: { state: inspectionHistory.state },}))
            .sort(compareSchoolNames)

    // Filter schools by the selected district and search term.
    const visibleSchools = schoolsWithHistory.filter(
        (school) =>
            (!selectedDistrict || school.districtId === selectedDistrict) &&
            school.displayName.toLowerCase().includes(searchText)
    )

    // Show 10 schools per page.
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))

    const currentPage = Math.min(page, pageCount)

    // Get the schools to show on the current page.
    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    // Show results when the user searches or selects a district.
    const hasActiveFilter = Boolean(selectedDistrict || searchText)

    // Render the page.
    return (
        <main className="schools-page">
            <header className="schools-page-header">
                <div className="schools-page-back-navigation">
                    <Button
                        small
                        icon={<IconArrowLeft16 />}
                        onClick={() => {
                            if (onBackToDashboard) {
                                onBackToDashboard()
                            } else {
                                navigate('/')
                            }
                        }}
                    >
                        {i18n.t('Go to dashboard')}
                    </Button>
                </div>
                <h1>{i18n.t('Start inspection')}</h1>
                <InspectionProgress currentStep={1} />
            </header>

            <section
                className="schools-page-content"
                aria-labelledby="choose-school-heading"
            >
                <h2 id="choose-school-heading">{i18n.t('Choose a school')}</h2>

                {districtLoading ? (
                    <div className="schools-page-loading" role="status">
                        <CircularLoader small />
                        <p>{i18n.t('Loading schools...')}</p>
                    </div>
                ) : districtError ? (
                    <div role="alert">
                        <NoticeBox
                            error
                            title={i18n.t('Could not load schools')}
                        >
                            {i18n.t('Refresh the page to try again.')}
                        </NoticeBox>
                    </div>
                ) : (
                    <>
                        <SchoolFilters
                            districts={districts}
                            selectedDistrict={selectedDistrict}
                            searchTerm={searchTerm}
                            onSearchChange={(value) => {
                                setSearchTerm(value)
                                setPage(1)
                            }}
                            onDistrictChange={(selected) => {
                                setSelectedDistrict(selected)
                                setSearchTerm('')
                                setPage(1)
                            }}
                        />
                        <SchoolResults
                            inspectionState={inspectionHistory.state}
                            hasActiveFilter={hasActiveFilter}
                            selectedDistrictName={selectedDistrictName}
                            total={visibleSchools.length}
                            paginatedSchools={paginatedSchools}
                            currentPage={currentPage}
                            pageCount={pageCount}
                            pageSize={PAGE_SIZE}
                            onPageChange={setPage}
                            onStartInspection={handleStartInspection}
                        />
                    </>
                )}
            </section>
        </main>
    )
}

export default SchoolsPage
