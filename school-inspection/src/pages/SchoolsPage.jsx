import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Card,
    CircularLoader,
    InputField,
    NoticeBox,
    Pagination,
    SingleSelectField,
    SingleSelectOption,
    Tag,
} from '@dhis2/ui'
import React, { useState } from 'react'
import InspectionProgress from '../components/InspectionProgress.jsx'
import './SchoolsPage.css'

const PAGE_SIZE = 10

// Include schools from all assigned districts so search needs no district selection.
const districtQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,level,children[id,name,displayName,level]]',
        },
    },
}

const SchoolsPage = ({ onStartInspection }) => {
    // Fetches the logged-in user's assigned districts (organisation units at level 3).
    const {
        data: districtData,
        loading: districtLoading,
        error: districtError,
    } = useDataQuery(districtQuery)

    // Uses the assigned organisation units at district level.
    const districts =
        districtData?.me?.organisationUnits?.filter(
            (orgUnit) => orgUnit.level === 3
        ) ?? []

    // Stores the selected district.
    const [selectedDistrict, setSelectedDistrict] = useState('')

    // Stores the text entered in the search field.
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)

    // Finds the name of the selected district.
    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.displayName

    const searchText = searchTerm.trim().toLowerCase()

    // Filter and sort before paging so the full result set stays alphabetical.
    const availableSchools = districts.flatMap((district) =>
        (district.children ?? []).map((school) => ({
            ...school,
            districtId: district.id,
            districtName: district.displayName,
        }))
    )

    // Filters the schools based on the selected district and search term, sorts them alphabetically, and paginates the results.
    const visibleSchools = availableSchools
        .filter(
            (school) =>
                (!selectedDistrict || school.districtId === selectedDistrict) &&
                school.displayName.toLowerCase().includes(searchText)
        )
        .sort((a, b) =>
            a.displayName.localeCompare(b.displayName, undefined, {
                sensitivity: 'base',
            })
        )
    // Calculates the number of pages and the current page, and slices the visible schools to get the paginated results.
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    // Start with guidance, show results for either a search or district browsing.
    const hasActiveFilter = Boolean(selectedDistrict || searchText)

    return (
        <main className="schools-page">
            {/* Page header */}
            <header className="schools-page-header">
                <h1>{i18n.t('New inspection')}</h1>

                {/* Reusable progress indicator.
                    This page represents step 1. */}
                <InspectionProgress currentStep={1} />
            </header>

            {/* School selection */}
            <section
                className="schools-page-content"
                aria-labelledby="choose-school-heading"
            >
                <h2 id="choose-school-heading">{i18n.t('Choose a school')}</h2>

                {districtLoading ? (
                    <div className="schools-page-loading" role="status">
                        <CircularLoader
                            small
                            aria-label={i18n.t('Loading schools...')}
                        />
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
                        <div className="schools-page-search">
                            <InputField
                                label={i18n.t('Search schools')}
                                placeholder={i18n.t('Search for school name')}
                                helpText={
                                    selectedDistrict ? i18n.t('Search within the selected district') : i18n.t('Search across all available districts')
                                }
                                type="search"
                                inputWidth="100%"
                                value={searchTerm}
                                clearable
                                onChange={({ value }) => {
                                    setSearchTerm(value)
                                    setPage(1)
                                }}
                            />
                        </div>

                        {/* Alternatively, browse the schools in a district. */}
                        <div className="schools-page-district">
                            <SingleSelectField
                                label={i18n.t('Choose a district')}
                                placeholder={i18n.t('Choose a district')}
                                helpText={i18n.t(
                                    'Select a district to show available schools within that district'
                                )}
                                selected={selectedDistrict}
                                inputWidth="100%"
                                clearable
                                onChange={({ selected }) => {
                                    setSelectedDistrict(selected || '')
                                    setSearchTerm('')
                                    setPage(1)
                                }}
                            >
                                {districts.map((district) => (
                                    <SingleSelectOption
                                        key={district.id}
                                        label={district.displayName}
                                        value={district.id}
                                    />
                                ))}
                            </SingleSelectField>
                        </div>

                        {/* School search results */}
                        <div className="schools-page-school-section">
                            {/* Show the number of matching schools. */}
                            {hasActiveFilter && (
                                <p
                                    className="schools-page-school-count"
                                    role="status"
                                >
                                    {selectedDistrictName
                                        ? `${selectedDistrictName} · `
                                        : ''}
                                    {visibleSchools.length} {i18n.t('schools')}
                                </p>
                            )}

                            {!hasActiveFilter ? (
                                // No search or district has been entered yet.
                                <div className="schools-page-empty">
                                    {i18n.t(
                                        'Search for a school by name, or select a district to browse available schools.'
                                    )}
                                </div>
                            ) : visibleSchools.length > 0 ? (
                                // Display the schools matching the search.
                                <>
                                    <ul className="schools-page-list">
                                        {paginatedSchools.map((school) => (
                                            <li key={school.id}>
                                                <Card className="schools-page-card">
                                                    <div className="schools-page-card-content">
                                                        <div className="schools-page-school-info">
                                                            <h3>
                                                                {
                                                                    school.displayName
                                                                }
                                                            </h3>
                                                            <p>
                                                                {i18n.t(
                                                                    'District: {{districtName}}',
                                                                    {
                                                                        districtName:
                                                                            school.districtName,
                                                                    }
                                                                )}
                                                            </p>

                                                            {/* Previous inspection
                                                    information, if available */}
                                                            {school.inspectionText && (
                                                                <p>
                                                                    {
                                                                        school.inspectionText
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div className="schools-page-card-actions">
                                                            {/* Status label */}
                                                            {school.statusLabel && (
                                                                <Tag neutral>
                                                                    {
                                                                        school.statusLabel
                                                                    }
                                                                </Tag>
                                                            )}

                                                            {/* Starts an inspection once
                                                    navigation is connected */}
                                                            <Button
                                                                primary
                                                                disabled={
                                                                    !onStartInspection
                                                                }
                                                                onClick={() =>
                                                                    onStartInspection?.(
                                                                        school
                                                                    )
                                                                }
                                                            >
                                                                {i18n.t(
                                                                    'Start'
                                                                )}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </Card>
                                            </li>
                                        ))}
                                    </ul>
                                    {pageCount > 1 && (
                                        <Pagination
                                            className="schools-page-pagination"
                                            page={currentPage}
                                            pageSize={PAGE_SIZE}
                                            pageCount={pageCount}
                                            total={visibleSchools.length}
                                            onPageChange={setPage}
                                            hidePageSizeSelect
                                        />
                                    )}
                                </>
                            ) : (
                                // The search returned no matching schools.
                                <div
                                    className="schools-page-empty"
                                    role="status"
                                >
                                    {i18n.t('No matching schools found.')}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </section>
        </main>
    )
}

export default SchoolsPage
