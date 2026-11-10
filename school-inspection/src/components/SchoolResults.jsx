// Component for displaying a list of schools, including pagination and inspection status.

import i18n from '@dhis2/d2-i18n'
import { IconInfo24, NoticeBox, Pagination } from '@dhis2/ui'
import React from 'react'
import SchoolCard from './SchoolCard.jsx'

const SchoolResults = ({
    inspectionState,
    hasActiveFilter,
    selectedDistrictName,
    total,
    paginatedSchools,
    currentPage,
    pageCount,
    pageSize,
    onPageChange,
    onStartInspection,
}) => (
    // Main container for the school results section.
    <div className="schools-page-school-section">
        {hasActiveFilter && (
            <p className="schools-page-school-count" role="status">
                {selectedDistrictName ? `${selectedDistrictName} · ` : ''}
                {total} {i18n.t('schools')}
            </p>
        )}

        {/* If no active filter is applied, tell the user how to search for schools */}
        {!hasActiveFilter ? (
            <p className="schools-page-guidance" role="status">
                <span aria-hidden="true">
                    <IconInfo24 />
                </span>
                <span>
                    {i18n.t(
                        'Search by school name or select a district to view available schools.'
                    )}
                </span>
            </p>
        ) : // If there are schools to display, show the list of schools with their inspection status and pagination controls.
        total > 0 ? (
            <>
                {inspectionState === 'error' ? (
                    <NoticeBox
                        className="schools-page-history-notice"
                        warning
                        title={i18n.t('Inspection history unavailable')}
                    >
                        {i18n.t(
                            'Schools are sorted alphabetically. Refresh the page to try again.'
                        )}
                    </NoticeBox>
                ) : (
                    // If inspection history is available, inform the user about the sorting order of the schools based on their inspection history.
                    <p className="schools-page-sort-description" role="status">
                        {inspectionState === 'ready'
                            ? i18n.t('Sorted by inspection history')
                            : i18n.t(
                                  'Loading inspection history. Schools are temporarily sorted alphabetically.'
                              )}
                    </p>
                )}
                {/* List of schools with their inspection status and actions. */}
                <ul className="schools-page-list">
                    {paginatedSchools.map((school) => (
                        <li key={school.id}>
                            <SchoolCard
                                school={school}
                                onStartInspection={onStartInspection}
                            />
                        </li>
                    ))}
                </ul>

                {/* Pagination controls for navigating through the list of schools. */}
                {pageCount > 1 && (
                    <Pagination
                        className="schools-page-pagination"
                        page={currentPage}
                        pageSize={pageSize}
                        pageCount={pageCount}
                        total={total}
                        onPageChange={onPageChange}
                        hidePageSizeSelect
                    />
                )}
            </>
        ) : (
            // If no schools match the search criteria, inform the user that no matching schools were found.
            <div className="schools-page-empty" role="status">
                {i18n.t('No matching schools found.')}
            </div>
        )}
    </div>
)

export default SchoolResults
