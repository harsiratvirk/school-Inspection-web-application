import i18n from '@dhis2/d2-i18n'
import { CssVariables, Tag } from '@dhis2/ui'
import React from 'react'
import { useLocation } from 'react-router'
import classes from './ReviewPage.module.css'
import InspectionAnalytics from '@/components/analytics/InspectionAnalytics'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import {
    DEMO_CLUSTER,
    DEMO_SCHOOL,
    DEMO_VISITS,
} from '@/utils/analytics/analyticsDemo'

// Step 5: review. Part 1 shows the registered data, part 2 is the analytics
// the inspector and the head teacher discuss together (requirement 5).
const ReviewPage = () => {
    const { state } = useLocation()
    // Phase 1: example numbers, but with the name of the chosen school.
    // Replaced by the answers from the form and the history from DHIS2.
    const school = state?.school
        ? {
              ...DEMO_SCHOOL,
              id: state.school.id,
              displayName: state.school.displayName,
          }
        : DEMO_SCHOOL

    return (
        <div className={classes.page}>
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <InspectionProgress currentStep={5} />
                <h1 className={classes.heading}>
                    {i18n.t('Review inspection')}
                </h1>
            </header>

            <section className={classes.section}>
                <h2 className={classes.sectionHeading}>
                    {i18n.t('1. Check the registered data')}
                </h2>
                {/* TODO (part 1): show the answers from the inspection form */}
                <p className={classes.placeholder}>
                    {i18n.t(
                        'Check all answers and large changes before you submit.'
                    )}
                </p>
            </section>

            <section className={classes.section}>
                <div className={classes.sectionTitle}>
                    <h2 className={classes.sectionHeading}>
                        {i18n.t('2. Discuss the results with the head teacher')}
                    </h2>
                    {/* Remove when the page reads from DHIS2 */}
                    <Tag neutral>{i18n.t('Example data')}</Tag>
                </div>
                <InspectionAnalytics
                    school={school}
                    visits={DEMO_VISITS}
                    clusterSchools={DEMO_CLUSTER}
                />
            </section>
        </div>
    )
}

export default ReviewPage
