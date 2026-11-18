import React from 'react'
import classes from './PageTitle.module.css'

// Use one style for the main heading on every page.
const PageTitle = ({ children, className = '' }) => (
    <h1 className={`${classes.title} ${className}`.trim()}>{children}</h1>
)

export default PageTitle
