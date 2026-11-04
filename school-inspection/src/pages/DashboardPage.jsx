import i18n from '@dhis2/d2-i18n'
import {
    CssVariables,
    IconEdit24,
    IconList24,
    IconVisualizationColumn24,
} from '@dhis2/ui'
import React from 'react'
import { useNavigate } from 'react-router'
import DashboardCard from '@/components/DashboardCard'
import classes from './DashboardPage.module.css'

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
                    description={i18n.t('Routine or follow-up visit')}
                    color="var(--colors-blue700)"
                    onClick={() => navigate('/inspection/start')}
                />
                {/* Shown as "next iteration" in the MVP, so not clickable yet */}
                <DashboardCard
                    icon={<IconList24 />}
                    title={i18n.t('Resource count')}
                    description={i18n.t('Next iteration')}
                    color="var(--colors-grey200)"
                    disabled
                />
                <DashboardCard
                    icon={<IconVisualizationColumn24 />}
                    title={i18n.t('Inspection analytics')}
                    description={i18n.t('Next iteration')}
                    color="var(--colors-grey200)"
                    disabled
                />
            </div>

            <h2 className={classes.sectionHeading}>{i18n.t('Drafts')}</h2>

            {/* TODO: list saved drafts when the group has decided where they are stored */}
            <p className={classes.emptyState}>{i18n.t('No drafts yet')}</p>
        </div>
    )
}

export default DashboardPage