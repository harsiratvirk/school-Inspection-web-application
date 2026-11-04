import i18n from '@dhis2/d2-i18n'
import React, { useState } from 'react'
import { SECTIONS } from '@/api/fields'
import FieldRow from '@/components/form/FieldRow'
import FormSection from '@/components/form/FormSection'

// Inspection form. Answers live here for now; later in the shared inspection state.
const InspectionFormPage = () => {
    // Today's answers: { dataElementId: value }
    const [values, setValues] = useState({})
    const onChange = (id, value) =>
        setValues((prev) => ({ ...prev, [id]: value }))

    return (
        <div>
            <h2>{i18n.t('Inspection form')}</h2>
            {SECTIONS.map((section) => (
                <FormSection key={section.id} title={section.title}>
                    {section.fields.map((field) => (
                        <FieldRow
                            key={field.id}
                            field={field}
                            values={values}
                            onChange={onChange}
                            lastVisit={null}
                        />
                    ))}
                </FormSection>
            ))}
        </div>
    )
}

export default InspectionFormPage
