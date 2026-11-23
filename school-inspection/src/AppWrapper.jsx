// Connect the sidebar and pages. Reset scrolling when the route changes.
import React from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import ScrollToTop from './components/navigation/ScrollToTop.jsx'
import PreviousInspectionsPage from './pages/PreviousInspectionsPage.jsx'
import classes from '@/App.module.css'
import AppMenu from '@/components/appLayout/AppMenu'
import AnalyticsPage from '@/pages/AnalyticsPage'
import DashboardPage from '@/pages/DashboardPage'
import FollowUpPage from '@/pages/FollowUpPage'
import InspectionFormPage from '@/pages/InspectionFormPage'
import ReportPage from '@/pages/ReportPage'
import ResourceCountPage from '@/pages/ResourceCountPage'
import ResourceCountStepPage from '@/pages/ResourceCountStepPage'
import ReviewPage from '@/pages/ReviewPage'
import SchoolsPage from '@/pages/SchoolsPage'
import StartInspectionPage from '@/pages/StartInspectionPage'
import SubmittedPage from '@/pages/SubmittedPage'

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

                        <Route path="/schools" element={<SchoolsPage />} />
                        <Route
                            path="/previous-inspections"
                            element={<PreviousInspectionsPage />}
                        />

                        {/* Inspection flow lives under /inspection/... */}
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
