import i18n from '@dhis2/d2-i18n'
import React from 'react'
import classes from './Form.module.css'

// One group of questions, like a section on the paper form
const FormSection = ({ title, children }) => (
    <section className={classes.section}>
        <h3 className={classes.title}>{i18n.t(title)}</h3>
        {children}
    </section>
)

export default FormSection
