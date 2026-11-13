import i18n from '@dhis2/d2-i18n'
import { IconSearch16, InputField } from '@dhis2/ui'
import React from 'react'

// The SchoolFilters component provides a search input for filtering inspection schools by name.
const SchoolFilters = ({ searchTerm, onSearchChange }) => (
    <div className="schools-page-search">
        <InputField
            name="school-search"
            placeholder={i18n.t('Search inspection schools...')}
            prefixIcon={<IconSearch16 />}
            type="text"
            inputWidth="100%"
            value={searchTerm}
            clearable
            onChange={({ value }) => onSearchChange(value)}
        />
    </div>
)

export default SchoolFilters
