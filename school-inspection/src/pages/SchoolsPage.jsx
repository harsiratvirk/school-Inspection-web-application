// Keep real school selection separate from the local first-inspection example.
import i18n from '@dhis2/d2-i18n'
import { Card, Tab, TabBar } from '@dhis2/ui'
import React, { useState } from 'react'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionSchoolList from '../components/inspectionSetup/InspectionSchoolList.jsx'
import BackToDashboard from '../components/navigation/BackToDashboard.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import DemoInspectionSetup from '../demo/inspectionSetup/DemoInspectionSetup.jsx'
import './SchoolsPage.css'

const SchoolsPage = ({ onStartInspection, onBackToDashboard }) => {
    const [activeTab, setActiveTab] = useState('inspection')
    // Preserve real-school filters while the local demonstration is open.
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    return (
        <main className="schools-page">
            <header className="schools-page-header">
                <BackToDashboard onBack={onBackToDashboard} />
                <InspectionProgress currentStep={1} />
                <PageTitle>{i18n.t('Start inspection')}</PageTitle>
            </header>
            <Card className="schools-page-selection-panel">
                <div className="schools-page-selection-content">
                    <h2
                        id="choose-school-heading"
                        className="schools-page-selection-heading"
                    >
                        {i18n.t('Choose a school')}
                    </h2>
                    <TabBar className="schools-page-tabs">
                        <Tab
                            selected={activeTab === 'inspection'}
                            onClick={() => setActiveTab('inspection')}
                        >
                            {i18n.t('Inspection schools')}
                        </Tab>
                        <Tab
                            selected={activeTab === 'demo'}
                            onClick={() => setActiveTab('demo')}
                        >
                            {i18n.t('Try a first inspection')}
                        </Tab>
                    </TabBar>
                    {activeTab === 'demo' ? (
                        <DemoInspectionSetup
                            onBackToSchools={() => setActiveTab('inspection')}
                        />
                    ) : (
                        <InspectionSchoolList
                            searchTerm={searchTerm}
                            page={page}
                            onSearchChange={(value) => {
                                setSearchTerm(value)
                                setPage(1)
                            }}
                            onPageChange={setPage}
                            onStartInspection={onStartInspection}
                        />
                    )}
                </div>
            </Card>
        </main>
    )
}
export default SchoolsPage
