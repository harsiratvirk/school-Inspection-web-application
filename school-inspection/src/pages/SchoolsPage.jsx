import i18n from '@dhis2/d2-i18n'
import { Button, Card, IconArrowLeft16, Tab, TabBar } from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionSchoolList from '../components/inspectionSetup/InspectionSchoolList.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import DemoInspectionSetup from '../demo/inspectionSetup/DemoInspectionSetup.jsx'
import './SchoolsPage.css'

const SchoolsPage = ({ onStartInspection, onBackToDashboard }) => {
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('inspection')
    // Preserve real-school filters while the offline demonstration is open.
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    return (
        <main className="schools-page">
            <header className="schools-page-header">
                <div className="schools-page-back-navigation">
                    <Button
                        small
                        className="schools-page-back-link"
                        icon={<IconArrowLeft16 />}
                        onClick={() =>
                            onBackToDashboard
                                ? onBackToDashboard()
                                : navigate('/')
                        }
                    >
                        {i18n.t('Go to dashboard')}
                    </Button>
                </div>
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
                            {i18n.t('Demo scenarios')}
                        </Tab>
                    </TabBar>
                    {activeTab === 'demo' ? (
                        <DemoInspectionSetup />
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
