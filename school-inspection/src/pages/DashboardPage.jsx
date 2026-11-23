// Open a new inspection, resource counts or previous inspections from one place.
import i18n from '@dhis2/d2-i18n'
import {
    CssVariables,
    IconClockHistory24,
    IconEdit24,
    IconList24,
} from '@dhis2/ui'
import React from 'react'
import { useNavigate } from 'react-router'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import classes from './DashboardPage.module.css'
import DashboardCard from '@/components/appLayout/DashboardCard'

const DashboardPage = () => {
    const navigate = useNavigate()

    return (
        <div className={classes.page}>
            {/* Makes DHIS2 colors and spacers available as CSS variables */}
            <CssVariables colors spacers theme />

            <PageTitle className={classes.heading}>
                {i18n.t('Dashboard')}
            </PageTitle>

            <div className={classes.grid}>
                <DashboardCard
                    icon={<IconEdit24 />}
                    title={i18n.t('New inspection')}
                    description={i18n.t('Routine or follow-up visit')}
                    color="var(--colors-blue700)"
                    onClick={() => navigate('/schools')}
                />
                <DashboardCard
                    icon={<IconList24 />}
                    title={i18n.t('Resource count')}
                    description={i18n.t('Record and compare school resources')}
                    color="var(--colors-blue700)"
                    onClick={() => navigate('/resources')}
                />
                <DashboardCard
                    icon={<IconClockHistory24 />}
                    title={i18n.t('Previous inspections')}
                    description={i18n.t('View past visits')}
                    color="var(--colors-blue700)"
                    onClick={() => navigate('/previous-inspections')}
                />
            </div>
        </div>
    )
}

export default DashboardPage
