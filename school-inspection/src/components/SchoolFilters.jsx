// Filter component for the schools page, allowing users to search for schools by name and filter by district.

import i18n from '@dhis2/d2-i18n'
import {
    IconSearch16,
    InputField,
    SingleSelectField,
    SingleSelectOption,
} from '@dhis2/ui'
import React from 'react'

const SchoolFilters = ({
    districts,
    selectedDistrict,
    searchTerm,
    onSearchChange,
    onDistrictChange,
}) => {
    const selectedDistrictName = districts.find(
        (district) => district.id === selectedDistrict
    )?.displayName

    return (
        <>
            {/* Search schools */}
            <div className="schools-page-search">
                <InputField
                    name="school-search"
                    label={i18n.t('Search schools')}
                    placeholder={i18n.t('Search for school name')}
                    helpText={
                        selectedDistrictName
                            ? i18n.t('Searching within {{districtName}}', {
                                  districtName: selectedDistrictName,
                              })
                            : i18n.t('Searching all available districts')
                    }
                    prefixIcon={<IconSearch16 />}
                    type="text"
                    inputWidth="100%"
                    value={searchTerm}
                    clearable
                    onChange={({ value }) => onSearchChange(value)}
                />
            </div>

            {/* Optional district filter */}
            <div className="schools-page-district">
                <SingleSelectField
                    label={i18n.t('District (optional)')}
                    placeholder={i18n.t('Choose a district')}
                    selected={selectedDistrict}
                    inputWidth="100%"
                    clearable
                    onChange={({ selected }) =>
                        onDistrictChange(selected || '')
                    }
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
        </>
    )
}

export default SchoolFilters
