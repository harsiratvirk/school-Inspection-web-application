// Browse schools in the user's area and start inspections where configured.

import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    IconArrowLeft16,
    NoticeBox,
    Tab,
    TabBar,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { SCHOOL_INSPECTION_PROGRAM } from '../api/config.js'
import InspectionProgress from '../components/InspectionProgress.jsx'
import SchoolFilters from '../components/SchoolFilters.jsx'
import SchoolResults from '../components/SchoolResults.jsx'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import { getSchoolsWithInspectionAvailability } from '../utils/getSchoolsWithInspectionAvailability.js'
import {
    compareSchoolNames,
    prepareSchoolsWithHistory,
} from '../utils/sortSchools.js'
import './SchoolsPage.css'

const PAGE_SIZE = 10

// Program assignment is metadata, independent of whether a school has past events.
const districtQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,level,children[id,name,displayName,level]]',
        },
    },
    inspectionProgram: {
        resource: `programs/${SCHOOL_INSPECTION_PROGRAM}`,
        params: {
            fields: 'id,organisationUnits[id]',
        },
    },
}

const SchoolsPage = ({ onStartInspection, onBackToDashboard }) => {
    const navigate = useNavigate()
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
    const [schoolView, setSchoolView] = useState('ready')
    const searchText = searchTerm.trim().toLowerCase()

    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.displayName

    const assignedUnits = districtData?.inspectionProgram?.organisationUnits
    // Do not fall back to all schools if the assignment response is missing.
    const assignmentUnavailable =
        !districtLoading && !Array.isArray(assignedUnits)
    const availableSchools = getSchoolsWithInspectionAvailability(
        districts,
        Array.isArray(assignedUnits) ? assignedUnits : []
    )

    const inspectionHistory = useSchoolInspections(districts)
    // Sort schools by inspection history, or show the loading/error state if the history is not ready.
    const schoolsWithHistory =
        inspectionHistory.state === 'ready'
            ? prepareSchoolsWithHistory(
                  availableSchools,
                  inspectionHistory.events
              )
            : availableSchools
                  .map((school) => ({
                      ...school,
                      inspection: { state: inspectionHistory.state },
                  }))
                  .sort(compareSchoolNames)

    // Filter schools by the selected district and search term.
    const visibleSchools = schoolsWithHistory.filter(
        (school) =>
            (!selectedDistrict || school.districtId === selectedDistrict) &&
            (schoolView === 'ready'
                ? school.inspectionReady
                : !school.inspectionReady) &&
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

    const handleStartInspection = (school) => {
        // Check current metadata as well as hiding unavailable card actions.
        if (
            !availableSchools.some(
                ({ id, inspectionReady }) => id === school.id && inspectionReady
            )
        ) {
            return
        }
        if (onStartInspection) {
            onStartInspection(school)
            return
        }
        navigate(
            `/inspection/start?schoolId=${encodeURIComponent(school.id)}`,
            {
                state: { school },
            }
        )
    }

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
                ) : districtError || assignmentUnavailable ? (
                    <div role="alert">
                        <NoticeBox
                            error
                            title={i18n.t('Could not load schools')}
                        >
                            {i18n.t('Refresh the page to try again.')}
                        </NoticeBox>
                    </div>
                ) : availableSchools.length === 0 ? (
                    <NoticeBox title={i18n.t('No schools available')}>
                        {i18n.t('No schools were found in your assigned area.')}
                    </NoticeBox>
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
                        <div className="schools-page-view-tabs">
                            <TabBar>
                                <Tab
                                    selected={schoolView === 'ready'}
                                    onClick={() => {
                                        setSchoolView('ready')
                                        setPage(1)
                                    }}
                                >
                                    {i18n.t('Available for inspection')}
                                </Tab>
                                <Tab
                                    selected={schoolView === 'other'}
                                    onClick={() => {
                                        setSchoolView('other')
                                        setPage(1)
                                    }}
                                >
                                    {i18n.t('Other schools')}
                                </Tab>
                            </TabBar>
                        </div>
                        <SchoolResults
                            inspectionState={inspectionHistory.state}
                            readyOnly={schoolView === 'ready'}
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
