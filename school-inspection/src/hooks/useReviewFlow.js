import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { getVisitDay } from '../utils/inspectionReview/inspectionComparison.js'
import {
    getReviewFingerprint,
    isReviewConfirmed,
} from '../utils/inspectionReview/reviewConfirmation.js'
import { clearTypedCounts } from '../utils/resourceCountDraft.js'

// Keep tab changes, report state and submission recovery in one place.
export const useReviewFlow = ({ current, school, draft, navigationState }) => {
    const tabsRef = useRef(null)
    const scrollToTab = useRef(false)
    const focusTab = useRef(false)
    const location = useLocation()
    const pendingReport = navigationState?.pendingReport
    const [submissionLocked, setSubmissionLocked] = useState(
        Boolean(pendingReport)
    )
    const [activeTab, setActiveTab] = useState(
        pendingReport ? 'results' : 'answers'
    )
    const [analyticsOpened, setAnalyticsOpened] = useState(
        Boolean(pendingReport)
    )
    const [reportPlan, setReportPlan] = useState(() => {
        if (pendingReport?.report?.approval) {
            return {
                improvements: pendingReport.report.improvements,
                headTeacherName: pendingReport.report.approval.headTeacherName,
                approved: pendingReport.report.approval.approved === true,
            }
        }
        const existingPlan = draft?.reportPlan ?? navigationState?.reportPlan
        if (existingPlan) {
            // Drafts saved earlier started with an empty row. Do not show it again.
            return {
                ...existingPlan,
                improvements: existingPlan.improvements.filter(
                    ({ description, dueDate, carriedFrom }) =>
                        description?.trim() || dueDate || carriedFrom
                ),
            }
        }
        // Keep any text entered with the previous report design.
        // Otherwise start without a row; the inspector adds the first one.
        const agreedActions =
            draft?.agreedActions ?? navigationState?.agreedActions
        return {
            improvements: agreedActions
                ? [{ id: 1, description: agreedActions, dueDate: '' }]
                : [],
            headTeacherName: '',
            approved: false,
        }
    })
    const [checkedAnswers, setCheckedAnswers] = useState(
        Boolean(pendingReport) || isReviewConfirmed(draft, navigationState)
    )
    const canContinue = checkedAnswers
    const navigate = useNavigate()
    // Keep the report plan with the same draft when navigating back.
    // This is navigation state only; no server save or approval happens here.
    // The review confirmation is kept too, for as long as the answers stay the same.
    const reviewState = {
        ...navigationState,
        ...(draft
            ? {
                  inspectionDraft: {
                      ...draft,
                      reportPlan,
                      reviewConfirmed: checkedAnswers
                          ? getReviewFingerprint(draft)
                          : undefined,
                  },
              }
            : { reportPlan, reviewConfirmed: checkedAnswers }),
    }
    // Scroll after React shows the new panel, so its height cannot move us back down.
    useLayoutEffect(() => {
        if (!scrollToTab.current) {
            return
        }
        scrollToTab.current = false
        tabsRef.current?.scrollIntoView?.({
            block: 'start',
            behavior: 'instant',
        })
        if (focusTab.current) {
            focusTab.current = false
            const index = ['answers', 'results'].indexOf(activeTab)
            tabsRef.current
                ?.querySelectorAll('[role="tab"]')
                [index]?.focus({ preventScroll: true })
        }
    }, [activeTab])

    // Use the same confirmation rule for tabs and the Continue button.
    const selectTab = (tab) => {
        if (submissionLocked || (tab !== 'answers' && !canContinue)) {
            return false
        }
        if (tab === 'results') {
            setAnalyticsOpened(true)
        }
        if (tab !== activeTab) {
            scrollToTab.current = true
        }
        setActiveTab(tab)
        return true
    }
    const goToTab = (tab) => {
        if (selectTab(tab)) {
            focusTab.current = true
        }
    }
    const goToResourceCount = () =>
        navigate(
            `/inspection/resource-count?schoolId=${encodeURIComponent(current.orgUnit)}${current.event ? `&eventId=${encodeURIComponent(current.event)}` : ''}`,
            {
                state: draft
                    ? reviewState
                    : {
                          ...reviewState,
                          school: {
                              ...school,
                              districtName: school.parent?.displayName,
                          },
                          eventId: current.event,
                      },
            }
        )
    const savePendingReport = (pending) =>
        navigate(
            { pathname: location.pathname, search: location.search },
            {
                replace: true,
                state: { ...navigationState, pendingReport: pending },
            }
        )
    const onSubmitted = ({ eventId }) => {
        // The count is saved with the inspection, so the typed numbers are done.
        clearTypedCounts()
        return navigate(
            `/inspection/submitted?eventId=${encodeURIComponent(eventId)}`,
            {
                state: {
                    ...reviewState,
                    pendingReport: undefined,
                    school,
                    occurredAt: getVisitDay(current.occurredAt),
                    eventId,
                },
                replace: true,
            }
        )
    }
    const inspectionType =
        pendingReport?.report?.inspectionType ??
        draft?.inspectionType ??
        navigationState?.inspectionType
    return {
        tabsRef,
        activeTab,
        analyticsOpened,
        submissionLocked,
        setSubmissionLocked,
        reportPlan,
        setReportPlan,
        checkedAnswers,
        setCheckedAnswers,
        canContinue,
        pendingReport,
        inspectionType,
        selectTab,
        goToTab,
        goToResourceCount,
        savePendingReport,
        onSubmitted,
    }
}
