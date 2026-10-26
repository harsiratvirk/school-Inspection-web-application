import React from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import App from '@/App'
import classes from '@/App.module.css'
import AboutPage from '@/components/About'
import AppMenu from '@/components/AppMenu'
import SchoolsPage from '@/pages/SchoolsPage' // Our start page (issue #2)
import StartInspectionPage from '@/pages/StartInspectionPage' // Step 1 of the inspection flow (issue #2)
import FollowUpPage from '@/pages/FollowUpPage'
import InspectionFormPage from '@/pages/InspectionFormPage'
import ReviewPage from '@/pages/ReviewPage'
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
                    <Routes>
                        {/* Start page: SchoolsPage (replaces the template's App) */}
                        <Route path="/" element={<SchoolsPage />} />
                        {/* Inspection flow lives under /inspection/... (steps 1-5) */}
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
                        <Route path="/about" element={<AboutPage />} />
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
