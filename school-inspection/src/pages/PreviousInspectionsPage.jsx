import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    IconCalendar24,
    IconChevronRight24,
    NoticeBox,
    Pagination,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { useSearchParams } from 'react-router'
import { schoolSelectionQuery } from '../api/schoolQueries.js'
import SchoolFilters from '../components/inspectionSetup/SchoolFilters.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import InspectionDetailsPreview from '../components/previousInspections/InspectionDetailsPreview.jsx'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import { getVisitDay } from '../utils/inspectionReview/inspectionComparison.js'
import { getSchoolsWithInspectionAvailability } from '../utils/inspectionSetup/getSchoolsWithInspectionAvailability.js'
import classes from './PreviousInspectionsPage.module.css'
import './SchoolsPage.css'

const PAGE_SIZE = 10

const PreviousInspectionsPage = () => {
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [inspectionPage, setInspectionPage] = useState(1)
    const [selectedEventId, setSelectedEventId] = useState('')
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
    // Reuse the existing paginated history loader; selecting a school needs no extra request.
    const history = useSchoolInspections(districts)
    const selectedSchool = schools.find(
        ({ id }) => id === searchParams.get('schoolId')
    )
    const visibleSchools = schools.filter(({ displayName }) =>
        displayName.toLowerCase().includes(searchTerm.trim().toLowerCase())
    )
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const inspections = history.events
        .filter(
            (event) =>
                event.orgUnit === selectedSchool?.id &&
                event.status === 'COMPLETED' &&
                !event.deleted
        )
        .sort((a, b) =>
            (getVisitDay(b.occurredAt) ?? '').localeCompare(
                getVisitDay(a.occurredAt) ?? ''
            )
        )

    // School results and inspection history have separate pagination.
    const inspectionPageCount = Math.max(
        1,
        Math.ceil(inspections.length / PAGE_SIZE)
    )
    const currentInspectionPage = Math.min(inspectionPage, inspectionPageCount)
    const paginatedInspections = inspections.slice(
        (currentInspectionPage - 1) * PAGE_SIZE,
        currentInspectionPage * PAGE_SIZE
    )

    const selectedInspection =
        paginatedInspections.find(({ event }) => event === selectedEventId) ??
        paginatedInspections[0]

    return (
        <main className="schools-page">
            <PageTitle>{i18n.t('Previous inspections')}</PageTitle>
            {!selectedSchool && (
                <>
                    <p className={classes.introduction}>
                        {i18n.t(
                            'Find a school and view its previous inspections.'
                        )}
                    </p>
                    <div className={classes.searchSection}>
                        <SchoolFilters
                            searchTerm={searchTerm}
                            onSearchChange={(value) => {
                                setSearchTerm(value)
                                setPage(1)
                                setInspectionPage(1)
                                setSelectedEventId('')
                                setSearchParams({})
                            }}
                        />
                    </div>
                </>
            )}
            <div
                className={`${classes.layout} ${!selectedSchool ? classes.schoolSelection : ''}`}
            >
                <div className={classes.leftColumn}>
                    {!selectedSchool && (
                        <section
                            className={classes.panel}
                            aria-label={i18n.t('Find a school')}
                        >
                            <h2>{i18n.t('Choose a school')}</h2>
                            <p>
                                {i18n.t(
                                    'Select a school to see its completed inspections.'
                                )}
                            </p>
                            {loading ? (
                                <div role="status">
                                    <CircularLoader small />
                                    {i18n.t('Loading schools...')}
                                </div>
                            ) : error || !Array.isArray(assignedUnits) ? (
                                <NoticeBox
                                    error
                                    title={i18n.t('Could not load schools')}
                                >
                                    {i18n.t('Refresh the page to try again.')}
                                </NoticeBox>
                            ) : (
                                <>
                                    {visibleSchools.length === 0 ? (
                                        <p role="status">
                                            {i18n.t(
                                                'No schools match your search.'
                                            )}
                                        </p>
                                    ) : (
                                        <ul className={classes.schools}>
                                            {visibleSchools
                                                .slice(
                                                    (currentPage - 1) *
                                                        PAGE_SIZE,
                                                    currentPage * PAGE_SIZE
                                                )
                                                .map((school) => (
                                                    <li
                                                        key={school.id}
                                                        className={
                                                            classes.school
                                                        }
                                                    >
                                                        <div>
                                                            <h3>
                                                                {
                                                                    school.displayName
                                                                }
                                                            </h3>
                                                            <p>
                                                                {
                                                                    school.districtName
                                                                }
                                                            </p>
                                                        </div>
                                                        <Button
                                                            primary
                                                            toggled={
                                                                selectedSchool?.id ===
                                                                school.id
                                                            }
                                                            onClick={() => {
                                                                setInspectionPage(
                                                                    1
                                                                )
                                                                setSelectedEventId(
                                                                    ''
                                                                )
                                                                setSearchParams(
                                                                    {
                                                                        schoolId:
                                                                            school.id,
                                                                    }
                                                                )
                                                            }}
                                                        >
                                                            {i18n.t(
                                                                'View inspections'
                                                            )}
                                                        </Button>
                                                    </li>
                                                ))}
                                        </ul>
                                    )}
                                    {pageCount > 1 && (
                                        <Pagination
                                            page={currentPage}
                                            pageSize={PAGE_SIZE}
                                            pageCount={pageCount}
                                            total={visibleSchools.length}
                                            onPageChange={setPage}
                                            hidePageSizeSelect
                                        />
                                    )}
                                </>
                            )}
                        </section>
                    )}
                    {!loading && !error && selectedSchool ? (
                        <section
                            className={classes.panel}
                            aria-live="polite"
                            aria-labelledby="school-history-heading"
                        >
                            <header className={classes.schoolHeading}>
                                <div>
                                    <h2>{selectedSchool.displayName}</h2>
                                    <p>{selectedSchool.districtName}</p>
                                </div>
                                <Button
                                    small
                                    onClick={() => {
                                        setSearchParams({})
                                        setInspectionPage(1)
                                        setSelectedEventId('')
                                    }}
                                >
                                    {i18n.t('Change school')}
                                </Button>
                            </header>
                            <h3 id="school-history-heading">
                                {i18n.t('Inspection history')}
                            </h3>
                            <p>
                                {i18n.t(
                                    '{{count}} completed inspections · newest first',
                                    { count: inspections.length }
                                )}
                            </p>
                            {history.state === 'loading' ? (
                                <div role="status">
                                    <CircularLoader small />
                                    {i18n.t('Loading inspection history...')}
                                </div>
                            ) : history.state === 'error' ? (
                                <NoticeBox
                                    warning
                                    title={i18n.t(
                                        'Inspection history unavailable'
                                    )}
                                >
                                    {i18n.t('Refresh the page to try again.')}
                                </NoticeBox>
                            ) : inspections.length === 0 ? (
                                <p>{i18n.t('No recorded inspection')}</p>
                            ) : (
                                <>
                                    <ul className={classes.inspections}>
                                        {paginatedInspections.map((event) => {
                                            const day = getVisitDay(
                                                event.occurredAt
                                            )
                                            return (
                                                <li key={event.event}>
                                                    <Button
                                                        className={`${classes.visitButton} ${selectedInspection?.event === event.event ? classes.selectedVisit : ''}`}
                                                        aria-pressed={
                                                            selectedInspection?.event ===
                                                            event.event
                                                        }
                                                        onClick={() =>
                                                            setSelectedEventId(
                                                                event.event
                                                            )
                                                        }
                                                    >
                                                        <span
                                                            className={
                                                                classes.visitDate
                                                            }
                                                        >
                                                            <span aria-hidden="true">
                                                                <IconCalendar24 />
                                                            </span>
                                                            {day ? (
                                                                <time
                                                                    dateTime={
                                                                        day
                                                                    }
                                                                >
                                                                    {day}
                                                                </time>
                                                            ) : (
                                                                i18n.t(
                                                                    'Not recorded'
                                                                )
                                                            )}
                                                        </span>
                                                        <span aria-hidden="true">
                                                            <IconChevronRight24 />
                                                        </span>
                                                    </Button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                    {inspectionPageCount > 1 && (
                                        <Pagination
                                            page={currentInspectionPage}
                                            pageSize={PAGE_SIZE}
                                            pageCount={inspectionPageCount}
                                            total={inspections.length}
                                            onPageChange={(nextPage) => {
                                                setInspectionPage(nextPage)
                                                setSelectedEventId('')
                                            }}
                                            hidePageSizeSelect
                                        />
                                    )}
                                </>
                            )}
                        </section>
                    ) : null}
                </div>
                {selectedSchool && (
                    <section
                        className={`${classes.panel} ${classes.detailPanel}`}
                        aria-label={i18n.t('Inspection details')}
                    >
                        {!loading &&
                        !error &&
                        selectedSchool &&
                        selectedInspection ? (
                            <InspectionDetailsPreview
                                key={selectedInspection.event}
                                inspection={selectedInspection}
                            />
                        ) : (
                            <div className={classes.emptyDetails}>
                                <h2>{i18n.t('Inspection details')}</h2>
                                <p>
                                    {i18n.t(
                                        'Choose a school, then select an inspection to preview its report.'
                                    )}
                                </p>
                            </div>
                        )}
                    </section>
                )}
            </div>
        </main>
    )
}

export default PreviousInspectionsPage
