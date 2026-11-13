import i18n from '@dhis2/d2-i18n'
import React from 'react'
import SchoolCard from './SchoolCard.jsx'

const DemoSchoolSection = ({ schools, onSelectSchool }) => (
    <section
        className="schools-page-demo-section"
        aria-labelledby="demo-schools-heading"
    >
        <h2 id="demo-schools-heading">{i18n.t('Demo scenarios')}</h2>
        <p className="schools-page-demo-description">
            {i18n.t(
                'Fictional examples for exploring inspection types. These schools are separate from the DHIS2 school list, and inspections cannot be submitted.'
            )}
        </p>
        <ul className="schools-page-list">
            {schools.map((school) => (
                <li key={school.id}>
                    <SchoolCard
                        school={school}
                        onStartInspection={onSelectSchool}
                    />
                </li>
            ))}
        </ul>
    </section>
)

export default DemoSchoolSection
