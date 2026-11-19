import React from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import ScrollToTop from './components/navigation/ScrollToTop.jsx'
import PreviousInspectionsPage from './pages/PreviousInspectionsPage.jsx'
import classes from '@/App.module.css'
import AppMenu from '@/components/AppMenu'
// Previous start page, now reached through /schools (issue #2)
import SchoolsPage from '@/pages/SchoolsPage'
// New start page (issue #4)
import DashboardPage from '@/pages/DashboardPage'
// Inspection flow, steps 1-5 (issue #2)
import StartInspectionPage from '@/pages/StartInspectionPage'
import FollowUpPage from '@/pages/FollowUpPage'
import InspectionFormPage from '@/pages/InspectionFormPage'
import ReviewPage from '@/pages/ReviewPage'
import SubmittedPage from '@/pages/SubmittedPage'
// Additional requirement 2 and 5 pages
import AnalyticsPage from '@/pages/AnalyticsPage'
import ReportPage from '@/pages/ReportPage'
import ResourceCountPage from '@/pages/ResourceCountPage'
// Step 3 of the inspection flow, static UI preview (resource count phase 1)
import ResourceCountStepPage from '@/pages/ResourceCountStepPage'

const AppWrapper = () => {
    return (
        <div className={classes.appWrapper}>
            {/*
            For the client-side routing to work on a DHIS2 server, it needs to use HashRouter
            otherwise it will interfer with the server-side routing
            */}
            <HashRouter>
                <div className={classes.sidebar}>
                    <AppMenu />
                </div>
                <div className={classes.main}>
                    <ScrollToTop />
                    <Routes>
                        {/* Start page: DashboardPage (issue #4) */}
                        <Route path="/" element={<DashboardPage />} />

                        {/* Previous start page, replaced by the dashboard (issue #4) */}
                        {/* <Route path="/" element={<SchoolsPage />} /> */}

                        {/* School list moved from / to /schools, reached from the
                            "New inspection" card and the side menu (issue #4) */}
                        <Route path="/schools" element={<SchoolsPage />} />
                        <Route
                            path="/previous-inspections"
                            element={<PreviousInspectionsPage />}
                        />

                        {/* Inspection flow lives under /inspection/... (steps 1-6) */}
                        <Route
                            path="/inspection/start"
                            element={<StartInspectionPage />}
                        />
                        <Route
                            path="/inspection/follow-up"
                            element={<FollowUpPage />}
                        />
                        <Route
                            path="/inspection/form"
                            element={<InspectionFormPage />}
                        />
                        <Route
                            path="/inspection/review"
                            element={<ReviewPage />}
                        />
                        <Route
                            path="/inspection/submitted"
                            element={<SubmittedPage />}
                        />
                        <Route
                            path="/inspection/resource-count"
                            element={<ResourceCountStepPage />}
                        />
                        {/* Additional requirements 2 and 5 */}
                        <Route
                            path="/resources"
                            element={<ResourceCountPage />}
                        />
                        <Route path="/analytics" element={<AnalyticsPage />} />
                        <Route path="/report" element={<ReportPage />} />
                    </Routes>
                </div>
                <div className={classes.footer}>
                    <div>{'school-inspection'}</div>
                    <div>
                        This web application was created using{' '}
                        <a
                            target="_blank"
                            rel="noreferrer"
                            href="https://developers.dhis2.org/docs/quickstart/quickstart-web"
                        >
                            @dhis2/create-app
                        </a>
                    </div>
                </div>
            </HashRouter>
        </div>
    )
}

export default AppWrapper
