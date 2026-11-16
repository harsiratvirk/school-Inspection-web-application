import i18n from '@dhis2/d2-i18n'
import {
    Button,
    ButtonStrip,
    CssVariables,
    IconArrowLeft16,
    Tag,
} from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate } from 'react-router'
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
    const navigate = useNavigate()
    // Back to step 4. The school follows along, so the resource count
    // opens for the same school.
    const goBack = () =>
        navigate(
            state?.school
                ? `/inspection/resource-count?schoolId=${encodeURIComponent(state.school.id)}`
                : '/inspection/resource-count',
            { state }
        )
    // Phase 1: example numbers, but with the name of the chosen school.
    // Replaced by the answers from the form and the history from DHIS2.
    const school = state?.school
        ? {
              ...DEMO_SCHOOL,
              id: state.school.id,
              displayName: state.school.displayName,
          }
        : DEMO_SCHOOL

    // This visit: the answers from the inspection form (step 3), sent along
    // by the router. They are missing if the page is opened directly or
    // reloaded, then the example visit is shown instead.
    const answers = state?.values
    const visits = answers
        ? [
              ...DEMO_VISITS.slice(0, -1),
              {
                  date: new Date().toISOString().slice(0, 10),
                  values: answers,
              },
          ]
        : DEMO_VISITS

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
                    {/* Remove when the page reads everything from DHIS2 */}
                    <Tag neutral>
                        {answers
                            ? i18n.t(
                                  'Earlier visits and learner numbers are example data'
                              )
                            : i18n.t('Example data')}
                    </Tag>
                </div>
                <InspectionAnalytics
                    school={school}
                    visits={visits}
                    clusterSchools={DEMO_CLUSTER}
                />
            </section>

            <ButtonStrip>
                <Button large icon={<IconArrowLeft16 />} onClick={goBack}>
                    {i18n.t('Back to resource count')}
                </Button>
            </ButtonStrip>
        </div>
    )
}

export default ReviewPage
