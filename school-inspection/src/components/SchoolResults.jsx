import i18n from '@dhis2/d2-i18n'
import { Pagination } from '@dhis2/ui'
import React from 'react'
import SchoolCard from './SchoolCard.jsx'

const SchoolResults = ({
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
    <div className="schools-page-school-section">
        {hasActiveFilter && (
            <p className="schools-page-school-count" role="status">
                {selectedDistrictName ? `${selectedDistrictName} · ` : ''}
                {total} {i18n.t('schools')}
            </p>
        )}

        {!hasActiveFilter ? (
            <div
                className="schools-page-empty schools-page-guidance"
                role="status"
            >
                {i18n.t(
                    'Search for a school by name, or select a district to browse available schools.'
                )}
            </div>
        ) : total > 0 ? (
            <>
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
            <div className="schools-page-empty" role="status">
                {i18n.t('No matching schools found.')}
            </div>
        )}
    </div>
)

export default SchoolResults
