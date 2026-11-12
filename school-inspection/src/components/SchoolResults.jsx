// Component for displaying a list of schools, including pagination and inspection status.

import i18n from '@dhis2/d2-i18n'
import { NoticeBox, Pagination } from '@dhis2/ui'
import React from 'react'
import SchoolCard from './SchoolCard.jsx'

const SchoolResults = ({
    inspectionState,
    readyOnly = false,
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
        <p className="schools-page-school-count" role="status">
            {selectedDistrictName ? `${selectedDistrictName} · ` : ''}
            {total} {i18n.t('schools')}
        </p>

        {total > 0 ? (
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
                ) : inspectionState !== 'ready' ? (
                    <p className="schools-page-sort-description" role="status">
                        {i18n.t(
                            'Loading inspection history. Schools are temporarily sorted alphabetically.'
                        )}
                    </p>
                ) : null}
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
                {readyOnly
                    ? i18n.t(
                          'No inspection-ready schools match your search or district selection.'
                      )
                    : i18n.t('No matching schools found.')}
            </div>
        )}
    </div>
)

export default SchoolResults
