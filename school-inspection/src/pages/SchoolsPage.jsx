import React, { useState } from 'react'
import i18n from '@dhis2/d2-i18n'
import { useDataQuery } from '@dhis2/app-runtime'
import {
    Button,
    Card,
    InputField,
    SingleSelectField,
    SingleSelectOption,
    Tag,
} from '@dhis2/ui'

import InspectionProgress from '../components/InspectionProgress.jsx'
import './SchoolsPage.css'

// Fetches the organisation units assigned to the logged-in user.
const districtQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,name,level]',
        },
    },
}

const SchoolsPage = ({ schools = [], onStartInspection }) => {
    // Fetches the logged-in user's assigned organisation units.
    const { data, loading, error } = useDataQuery(districtQuery)

    // Uses the assigned organisation units at district level.
    const districts =
        data?.me?.organisationUnits?.filter((orgUnit) => orgUnit.level === 3) ??
        []

    // Stores the selected district.
    // Empty string means no district filter is applied.
    const [selectedDistrict, setSelectedDistrict] = useState('')

    // Stores the text entered in the search field.
    const [searchTerm, setSearchTerm] = useState('')

    // Finds the name of the selected district.
    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.name

    const normalizedSearch = searchTerm.trim().toLowerCase()

    // Filters schools by name and optionally by district.
    const visibleSchools = schools.filter(
        (school) =>
            (!selectedDistrict || school.districtId === selectedDistrict) &&
            school.name.toLowerCase().includes(normalizedSearch)
    )

    // Avoids showing the entire school list before the user
    // has searched or selected a district.
    const hasActiveFilter =
        normalizedSearch.length > 0 || selectedDistrict !== ''
        
        if (loading) {
            return <p>{i18n.t('Loading districts...')}</p>
        }
        
        if (error) {
            return <p>{i18n.t('Could not load districts. Please try again.')}</p>
        }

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

                {/* Search is available without selecting a district. */}
                <div className="schools-page-search">
                    <InputField
                        label={i18n.t('Search schools')}
                        placeholder={i18n.t('Search for school name')}
                        type="search"
                        inputWidth="100%"
                        value={searchTerm}
                        clearable
                        onChange={({ value }) => setSearchTerm(value)}
                    />
                </div>

                {/* Optional district filter.
                    The selection can be cleared at any time. */}
                <div className="schools-page-district">
                    <SingleSelectField
                        label={i18n.t('District (optional)')}
                        placeholder={i18n.t('Filter by district')}
                        selected={selectedDistrict}
                        inputWidth="100%"
                        clearable
                        onChange={({ selected }) => {
                            setSelectedDistrict(selected || '')
                        }}
                    >
                        {districts.map((district) => (
                            <SingleSelectOption
                                key={district.id}
                                label={district.name}
                                value={district.id}
                            />
                        ))}
                    </SingleSelectField>
                </div>

                {/* School search results */}
                <div className="schools-page-school-section">
                    {/* Show the number of matching schools. */}
                    {hasActiveFilter && (
                        <p className="schools-page-school-count">
                            {selectedDistrictName
                                ? `${selectedDistrictName} · `
                                : ''}
                            {visibleSchools.length} {i18n.t('schools')}
                        </p>
                    )}

                    {!hasActiveFilter ? (
                        // No search or district filter has been entered yet.
                        <div className="schools-page-empty">
                            {i18n.t(
                                'Search for a school name or choose a district to browse schools.'
                            )}
                        </div>
                    ) : visibleSchools.length > 0 ? (
                        // Display the schools matching the search.
                        <ul className="schools-page-list">
                            {visibleSchools.map((school) => (
                                <li key={school.id}>
                                    <Card className="schools-page-card">
                                        <div className="schools-page-card-content">
                                            <div className="schools-page-school-info">
                                                <h3>{school.name}</h3>

                                                {/* Previous inspection
                                                    information, if available */}
                                                {school.inspectionText && (
                                                    <p>
                                                        {school.inspectionText}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="schools-page-card-actions">
                                                {/* Status label */}
                                                {school.statusLabel && (
                                                    <Tag neutral>
                                                        {school.statusLabel}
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
                                                    {i18n.t('Start')}
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        // The search returned no matching schools.
                        <div className="schools-page-empty">
                            {i18n.t('No matching schools found.')}
                        </div>
                    )}
                </div>
            </section>
        </main>
    )
}

export default SchoolsPage
