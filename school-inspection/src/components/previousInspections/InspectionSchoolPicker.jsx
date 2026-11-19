import i18n from '@dhis2/d2-i18n'
import { Button, CircularLoader, NoticeBox, Pagination } from '@dhis2/ui'
import React from 'react'
import SchoolFilters from '../inspectionSetup/SchoolFilters.jsx'
import classes from './PreviousInspections.module.css'

const PAGE_SIZE = 10

// Search and paginate schools without changing the inspection history.
const InspectionSchoolPicker = ({
    schools,
    loading,
    error,
    searchTerm,
    page,
    onSearchChange,
    onPageChange,
    onSelectSchool,
}) => {
    const searchText = searchTerm.trim().toLowerCase()
    const visibleSchools = schools.filter(({ displayName }) =>
        displayName.toLowerCase().includes(searchText)
    )
    const pageCount = Math.max(1, Math.ceil(visibleSchools.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const paginatedSchools = visibleSchools.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )

    return (
        <>
            <p className={classes.introduction}>
                {i18n.t('Find a school and view its previous inspections.')}
            </p>
            <div className={classes.searchSection}>
                <SchoolFilters
                    searchTerm={searchTerm}
                    onSearchChange={onSearchChange}
                />
            </div>
            <div className={`${classes.layout} ${classes.schoolSelection}`}>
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
                    ) : error ? (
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
                                    {i18n.t('No schools match your search.')}
                                </p>
                            ) : (
                                <ul className={classes.schools}>
                                    {paginatedSchools.map((school) => (
                                        <li
                                            key={school.id}
                                            className={classes.school}
                                        >
                                            <div>
                                                <h3>{school.displayName}</h3>
                                                <p>{school.districtName}</p>
                                            </div>
                                            <Button
                                                primary
                                                onClick={() =>
                                                    onSelectSchool(school.id)
                                                }
                                            >
                                                {i18n.t('View inspections')}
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
                                    onPageChange={onPageChange}
                                    hidePageSizeSelect
                                />
                            )}
                        </>
                    )}
                </section>
            </div>
        </>
    )
}

export default InspectionSchoolPicker
