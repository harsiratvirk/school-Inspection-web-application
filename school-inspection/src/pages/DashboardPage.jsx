import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    CssVariables,
    IconEdit24,
    IconList24,
    IconVisualizationColumn24,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import React from 'react'
import { useNavigate } from 'react-router'
import DashboardCard from '@/components/DashboardCard'
import useDashboardSchools from '@/hooks/useDashboardSchools'
import classes from './DashboardPage.module.css'

const VISIBLE_SCHOOLS = 3

const formatDate = (date) =>
    date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })

const DashboardPage = () => {
    const navigate = useNavigate()
    const { loading, error, schools } = useDashboardSchools()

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
                {/* "next iteration" in the MVP, so not clickable yet */}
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

            <h2 className={classes.sectionHeading}>
                {i18n.t('Schools to visit')}
            </h2>

            {loading && <CircularLoader small />}

            {error && (
                <NoticeBox error title={i18n.t('Could not load schools')}>
                    {error.message}
                </NoticeBox>
            )}

            {!loading && !error && schools.length === 0 && (
                <p className={classes.emptyState}>{i18n.t('No schools found')}</p>
            )}

            {schools.length > 0 && (
                <>
                    <ul className={classes.schoolList}>
                        {schools.slice(0, VISIBLE_SCHOOLS).map((school) => (
                            <li key={school.id} className={classes.schoolRow}>
                                <div className={classes.schoolText}>
                                    <span className={classes.schoolName}>
                                        {school.name}
                                    </span>
                                    <span className={classes.schoolDetails}>
                                        {school.area} ·{' '}
                                        {school.lastInspection
                                            ? i18n.t('Last inspection {{date}}', {
                                                  date: formatDate(
                                                      school.lastInspection
                                                  ),
                                              })
                                            : i18n.t('No inspection yet')}
                                    </span>
                                </div>
                                <Tag neutral>
                                    {school.visitType === 'follow-up'
                                        ? i18n.t('Follow-up due')
                                        : i18n.t('Routine due')}
                                </Tag>
                                {/* Passes the school on as location.state.school */}
                                <Button
                                    primary
                                    onClick={() =>
                                        navigate('/inspection/start', {
                                            state: { school },
                                        })
                                    }
                                >
                                    {i18n.t('Start')}
                                </Button>
                            </li>
                        ))}
                    </ul>

                    <div className={classes.showAll}>
                        <button
                            type="button"
                            className={classes.linkButton}
                            onClick={() => navigate('/schools')}
                        >
                            {i18n.t('Show all {{total}} schools', {
                                total: schools.length,
                            })}
                        </button>
                    </div>
                </>
            )}

            <h2 className={classes.sectionHeading}>{i18n.t('Drafts')}</h2>

            {/* TODO: list saved drafts when the group has decided where they are stored */}
            <p className={classes.emptyState}>{i18n.t('No drafts yet')}</p>
        </div>
    )
}

export default DashboardPage