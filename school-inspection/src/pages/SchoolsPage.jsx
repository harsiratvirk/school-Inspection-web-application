import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import InspectionProgress from '../components/InspectionProgress.jsx'
import SchoolFilters from '../components/SchoolFilters.jsx'
import SchoolResults from '../components/SchoolResults.jsx'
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

const SchoolsPage = ({ onStartInspection }) => {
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

    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.displayName

    const searchText = searchTerm.trim().toLowerCase()

    // Combine schools from all available districts.
    const availableSchools = districts.flatMap((district) =>
        (district.children ?? []).map((school) => ({
            ...school,
            districtId: district.id,
            districtName: district.displayName,
        }))
    )

    // Filter by district and school name, then sort alphabetically.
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

    // Show 10 schools per page.
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))

    const currentPage = Math.min(page, pageCount)

    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    // Show results when the user searches or selects a district.
    const hasActiveFilter = Boolean(selectedDistrict || searchText)

    return (
        <main className="schools-page">
            <header className="schools-page-header">
                <h1>{i18n.t('New inspection')}</h1>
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
                            hasActiveFilter={hasActiveFilter}
                            selectedDistrictName={selectedDistrictName}
                            total={visibleSchools.length}
                            paginatedSchools={paginatedSchools}
                            currentPage={currentPage}
                            pageCount={pageCount}
                            pageSize={PAGE_SIZE}
                            onPageChange={setPage}
                            onStartInspection={onStartInspection}
                        />
                    </>
                )}
            </section>
        </main>
    )
}

export default SchoolsPage
