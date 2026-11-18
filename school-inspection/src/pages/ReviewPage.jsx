import i18n from '@dhis2/d2-i18n'
import {
    Button,
    ButtonStrip,
    CircularLoader,
    CssVariables,
    IconArrowLeft16,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import React, { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import classes from './ReviewPage.module.css'
import InspectionAnalytics from '@/components/analytics/InspectionAnalytics'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import useInspectionHistory from '@/hooks/useInspectionHistory'
import useResourceCensus from '@/hooks/useResourceCensus'
import { getClusterSchools } from '@/utils/analytics/inspectionHistory'
import { toResourceCounts } from '@/utils/analytics/resourceCounts'
import { getResourceGroups } from '@/utils/resourceCountConfig'

// Used when the page is opened without going through the inspection flow.
// Same school as the inspection form saves to for now.
const TEST_SCHOOL = { id: 'RVonF1pqAyH', displayName: 'Atta Awun Islamic LBS' }

// Step 5: review. Part 1 shows the registered data, part 2 is the analytics
// the inspector and the head teacher discuss together (requirement 5).
const ReviewPage = () => {
    const { state } = useLocation()
    const navigate = useNavigate()
    // Earlier inspections, the other schools and learner numbers from DHIS2
    const history = useInspectionHistory()
    const today = new Date().toISOString().slice(0, 10)

    // Back to step 4. The school follows along, so the resource count
    // opens for the same school.
    const goBack = () =>
        navigate(
            state?.school
                ? `/inspection/resource-count?schoolId=${encodeURIComponent(state.school.id)}`
                : '/inspection/resource-count',
            { state }
        )

    const chosenSchool = state?.school ?? TEST_SCHOOL
    const school = {
        id: chosenSchool.id,
        displayName: chosenSchool.displayName,
        learners: history.learners[chosenSchool.id] ?? null,
    }

    const savedVisits = history.visitsBySchool[school.id] ?? []
    // This visit: the answers from the inspection form (step 3), sent along
    // by the router. The same inspection is already saved in DHIS2 with
    // today's date, so visits from today are left out of the earlier ones.
    // Without answers (page opened directly or reloaded), the latest saved
    // visit is shown as this visit.
    const answers = state?.values
    const visits = answers
        ? [
              ...savedVisits.filter((visit) => visit.date < today),
              { date: today, values: answers },
          ]
        : savedVisits

    // Resource numbers for the Resources tab, read the same way as on the
    // resource count step (census in DHIS2), so both pages show the same numbers
    const census = useResourceCensus(school.id)
    const resourceCounts = useMemo(
        () =>
            toResourceCounts(
                census.censusByUid,
                getResourceGroups().flatMap((group) => group.resources)
            ),
        [census.censusByUid]
    )

    const clusterSchools = getClusterSchools({
        schools: history.schools,
        schoolId: school.id,
        visitsBySchool: history.visitsBySchool,
        learners: history.learners,
    })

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
                    {/* Remove when the learners are read from the census */}
                    {school.learners !== null && (
                        <Tag neutral>
                            {i18n.t('Learner numbers are example data')}
                        </Tag>
                    )}
                </div>

                {history.loading && <CircularLoader small />}
                {history.error && (
                    <NoticeBox
                        warning
                        title={i18n.t('Could not load earlier inspections')}
                    >
                        {i18n.t(
                            'Check the connection and open the page again to compare with earlier visits and other schools.'
                        )}
                    </NoticeBox>
                )}

                {!history.loading &&
                    (visits.length > 0 ? (
                        <InspectionAnalytics
                            school={school}
                            visits={visits}
                            clusterSchools={clusterSchools}
                            clusterName={history.clusterName}
                            resourceCounts={resourceCounts}
                            resourcesLoading={census.censusLoading}
                        />
                    ) : (
                        <NoticeBox title={i18n.t('No inspection to show')}>
                            {i18n.t(
                                'Fill in and send the inspection form first. The results are shown here afterwards.'
                            )}
                        </NoticeBox>
                    ))}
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
