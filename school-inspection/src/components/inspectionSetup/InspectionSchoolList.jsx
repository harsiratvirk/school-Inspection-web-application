import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader, IconInfo16, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { useNavigate } from 'react-router'
import { schoolSelectionQuery } from '../../api/schoolQueries.js'
import { useSchoolInspections } from '../../hooks/useSchoolInspections.js'
import { getSchoolsWithInspectionAvailability } from '../../utils/inspectionSetup/getSchoolsWithInspectionAvailability.js'
import {
    compareSchoolNames,
    prepareSchoolsWithHistory,
} from '../../utils/inspectionSetup/sortSchools.js'
import SchoolFilters from './SchoolFilters.jsx'
import SchoolResults from './SchoolResults.jsx'

const PAGE_SIZE = 10

// This component owns real-school queries. It is not mounted during a demonstration.
const InspectionSchoolList = ({
    searchTerm,
    page,
    onSearchChange,
    onPageChange,
    onStartInspection,
}) => {
    const navigate = useNavigate()
    const searchText = searchTerm.trim().toLowerCase()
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

    // Filter the assigned schools by name before counting and pagination.
    const visibleSchools = schoolsWithHistory.filter((school) =>
        school.displayName.toLowerCase().includes(searchText)
    )

    // Paginate filtered results and keep the current page within valid bounds (10 items per page).
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    const handleStartInspection = (school) => {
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

    return (
        <section
            className="schools-page-content"
            aria-labelledby="choose-school-heading"
        >
            <p className="schools-page-introduction">
                <span className="schools-page-info-icon" aria-hidden="true">
                    <IconInfo16 />
                </span>
                <span>
                    {i18n.t('Only schools available for inspection are shown.')}
                </span>
            </p>

            {districtLoading ? (
                <div className="schools-page-loading" role="status">
                    <CircularLoader small />
                    <p>{i18n.t('Loading schools...')}</p>
                </div>
            ) : districtError || assignmentUnavailable ? (
                <div role="alert">
                    <NoticeBox error title={i18n.t('Could not load schools')}>
                        {i18n.t('Refresh the page to try again.')}
                    </NoticeBox>
                </div>
            ) : (
                <>
                    <SchoolFilters
                        searchTerm={searchTerm}
                        onSearchChange={onSearchChange}
                    />
                    <p className="schools-page-school-count" role="status">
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
                            inspectionState={inspectionHistory.state}
                            total={visibleSchools.length}
                            paginatedSchools={paginatedSchools}
                            currentPage={currentPage}
                            pageCount={pageCount}
                            pageSize={PAGE_SIZE}
                            onPageChange={onPageChange}
                            onStartInspection={handleStartInspection}
                        />
                    )}
                </>
            )}
        </section>
    )
}

export default InspectionSchoolList
