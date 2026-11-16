// Displays schools eligible for inspection within the user's assigned districts,
// with separate demo scenarios for testing the inspection workflow.

import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Card,
    CircularLoader,
    IconArrowLeft16,
    IconInfo16,
    NoticeBox,
    Tab,
    TabBar,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { schoolSelectionQuery } from '../api/schoolQueries.js'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import DemoSchoolSection from '../components/inspectionSetup/DemoSchoolSection.jsx'
import SchoolFilters from '../components/inspectionSetup/SchoolFilters.jsx'
import SchoolResults from '../components/inspectionSetup/SchoolResults.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import {
    createDemoSchool,
    createDemoSchoolWithoutHistory,
} from '../utils/inspectionSetup/createDemoSchool.js'
import { getSchoolsWithInspectionAvailability } from '../utils/inspectionSetup/getSchoolsWithInspectionAvailability.js'
import {
    compareSchoolNames,
    prepareSchoolsWithHistory,
} from '../utils/inspectionSetup/sortSchools.js'
import './SchoolsPage.css'

const PAGE_SIZE = 10

const SchoolsPage = ({ onStartInspection, onBackToDashboard }) => {
    const navigate = useNavigate()
    const {
        data: districtData,
        loading: districtLoading,
        error: districtError,
    } = useDataQuery(schoolSelectionQuery)

    // Limit school selection to districts assigned to the current user.
    const districts =
        districtData?.me?.organisationUnits?.filter(
            (orgUnit) => orgUnit.level === 3
        ) ?? []

    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    // Keep each list separate while preserving the real-school search and page.
    const [activeTab, setActiveTab] = useState('inspection')
    const showDemoSchools = activeTab === 'demo'
    const searchText = searchTerm.trim().toLowerCase()

    // Include only schools assigned to the School Inspection program
    // within the user's accessible districts.
    const assignedUnits = districtData?.inspectionProgram?.organisationUnits
    const assignmentUnavailable =
        !districtLoading && !Array.isArray(assignedUnits)
    const availableSchools = getSchoolsWithInspectionAvailability(
        districts,
        Array.isArray(assignedUnits) ? assignedUnits : []
    ).filter((school) => school.inspectionReady)

    const inspectionHistory = useSchoolInspections(districts)

    // Attach inspection history when available.
    // Otherwise, preserve the school list with the current loading or error state.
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

    // Keep demo schools separate from real-school search results and counts.
    const visibleSchools = schoolsWithHistory.filter((school) =>
        school.displayName.toLowerCase().includes(searchText)
    )
    const demoSchools = [createDemoSchool(), createDemoSchoolWithoutHistory()]

    // Paginate filtered results and keep the current page within valid bounds (10 items per page).
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    const handleStartInspection = (school) => {
        // If the selected school is a demo school, navigate to the inspection setup page with the demo school state.
        if (school.isDemo && demoSchools.some(({ id }) => id === school.id)) {
            navigate(`/inspection/start?schoolId=${school.id}`, {
                state: { school },
            })
            return
        }
        // Verify that real schools belong to the current eligible school list.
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
        // Pass the selected school to the inspection setup page.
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
                        className="schools-page-back-link"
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
                <InspectionProgress currentStep={1} />
                <PageTitle>{i18n.t('Start inspection')}</PageTitle>
            </header>

            <Card className="schools-page-selection-panel">
                <div className="schools-page-selection-content">
                    <h2
                        id="choose-school-heading"
                        className="schools-page-selection-heading"
                    >
                        {i18n.t('Choose a school')}
                    </h2>
                    <TabBar className="schools-page-tabs">
                        <Tab
                            selected={activeTab === 'inspection'}
                            onClick={() => setActiveTab('inspection')}
                        >
                            {i18n.t('Inspection schools')}
                        </Tab>
                        <Tab
                            selected={activeTab === 'demo'}
                            onClick={() => setActiveTab('demo')}
                        >
                            {i18n.t('Demo scenarios')}
                        </Tab>
                    </TabBar>
                    {!showDemoSchools && (
                        <section
                            className="schools-page-content"
                            aria-labelledby="choose-school-heading"
                        >
                            <p className="schools-page-introduction">
                                <span
                                    className="schools-page-info-icon"
                                    aria-hidden="true"
                                >
                                    <IconInfo16 />
                                </span>
                                <span>
                                    {i18n.t(
                                        'Only schools available for inspection are shown.'
                                    )}
                                </span>
                            </p>

                            {districtLoading ? (
                                <div
                                    className="schools-page-loading"
                                    role="status"
                                >
                                    <CircularLoader small />
                                    <p>{i18n.t('Loading schools...')}</p>
                                </div>
                            ) : districtError || assignmentUnavailable ? (
                                <div role="alert">
                                    <NoticeBox
                                        error
                                        title={i18n.t('Could not load schools')}
                                    >
                                        {i18n.t(
                                            'Refresh the page to try again.'
                                        )}
                                    </NoticeBox>
                                </div>
                            ) : (
                                <>
                                    <SchoolFilters
                                        searchTerm={searchTerm}
                                        onSearchChange={(value) => {
                                            setSearchTerm(value)
                                            setPage(1)
                                        }}
                                    />
                                    <p
                                        className="schools-page-school-count"
                                        role="status"
                                    >
                                        <span>
                                            {visibleSchools.length === 1
                                                ? i18n.t('1 school')
                                                : i18n.t('{{count}} schools', {
                                                      count: visibleSchools.length,
                                                  })}
                                        </span>
                                    </p>
                                    {availableSchools.length === 0 ? (
                                        <NoticeBox
                                            title={i18n.t(
                                                'No schools available for inspection'
                                            )}
                                        >
                                            {i18n.t(
                                                'No schools in your assigned area are currently configured for school inspections.'
                                            )}
                                        </NoticeBox>
                                    ) : (
                                        <SchoolResults
                                            inspectionState={
                                                inspectionHistory.state
                                            }
                                            total={visibleSchools.length}
                                            paginatedSchools={paginatedSchools}
                                            currentPage={currentPage}
                                            pageCount={pageCount}
                                            pageSize={PAGE_SIZE}
                                            onPageChange={setPage}
                                            onStartInspection={
                                                handleStartInspection
                                            }
                                        />
                                    )}
                                </>
                            )}
                        </section>
                    )}
                    {showDemoSchools && (
                        <DemoSchoolSection
                            schools={demoSchools}
                            onSelectSchool={handleStartInspection}
                        />
                    )}
                </div>
            </Card>
        </main>
    )
}

export default SchoolsPage
