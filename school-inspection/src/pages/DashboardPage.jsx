import i18n from '@dhis2/d2-i18n'
import { CssVariables, IconEdit24 } from '@dhis2/ui' //dhis2 icon for "new inspection" card
import React from 'react'
import { useNavigate } from 'react-router'
import DashboardCard from '@/components/DashboardCard'
import classes from './DashboardPage.module.css'

// TODO: subtitle with cluster name and number of schools, fetched from the API later

const DashboardPage = () => {
    const navigate = useNavigate()

    return (
        <div className={classes.page}>
            {/* Makes DHIS2 colors and spacers available as CSS variables */}
            <CssVariables colors spacers theme />

            <h1 className={classes.heading}>{i18n.t('Dashboard')}</h1>

            <div className={classes.grid}>
                <DashboardCard
                    icon={<IconEdit24 />}
                    title={i18n.t('New inspection')}
                    description={i18n.t('Choose a school and start')}
                    color="var(--colors-blue900)"
                    background="var(--colors-blue050)"
                    onClick={() => navigate('/schools')}
                />
            </div>
        </div>
    )
}

export default DashboardPage