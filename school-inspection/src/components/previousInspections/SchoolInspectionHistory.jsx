import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    IconCalendar24,
    IconChevronRight24,
    NoticeBox,
    Pagination,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import InspectionDetails from './InspectionDetails.jsx'
import classes from './PreviousInspections.module.css'

const PAGE_SIZE = 10

// Keep visit selection and its pagination together. Changing school resets both.
const SchoolInspectionHistory = ({
    school,
    history,
    onChangeSchool,
    initialEventId = '',
}) => {
    const [page, setPage] = useState(null)
    const [selectedEventId, setSelectedEventId] = useState(initialEventId)
    const inspections = history.events
        .filter(
            (event) =>
                event.orgUnit === school.id &&
                event.status === 'COMPLETED' &&
                !event.deleted
        )
        .sort((a, b) =>
            (getVisitDay(b.occurredAt) ?? '').localeCompare(
                getVisitDay(a.occurredAt) ?? ''
            )
        )
    const pageCount = Math.max(1, Math.ceil(inspections.length / PAGE_SIZE))
    // A link to a specific visit must open its page, even when it is older than the first ten.
    const linkedIndex = inspections.findIndex(
        ({ event }) => event === initialEventId
    )
    const initialPage =
        linkedIndex < 0 ? 1 : Math.floor(linkedIndex / PAGE_SIZE) + 1
    const currentPage = Math.min(page ?? initialPage, pageCount)
    const paginatedInspections = inspections.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    )
    const selectedInspection =
        paginatedInspections.find(({ event }) => event === selectedEventId) ??
        paginatedInspections[0]

    return (
        <div className={classes.layout}>
            <div className={classes.leftColumn}>
                <section
                    className={classes.panel}
                    aria-live="polite"
                    aria-labelledby="school-history-heading"
                >
                    <header className={classes.schoolHeading}>
                        <div>
                            <h2>{school.displayName}</h2>
                            <p>{school.districtName}</p>
                        </div>
                        <Button small onClick={onChangeSchool}>
                            {i18n.t('Change school')}
                        </Button>
                    </header>
                    <h3 id="school-history-heading">
                        {i18n.t('Inspection history')}
                    </h3>
                    <p>
                        {i18n.t(
                            '{{count}} completed inspections · newest first',
                            { count: inspections.length }
                        )}
                    </p>
                    {history.state === 'loading' ? (
                        <div role="status">
                            <CircularLoader small />
                            {i18n.t('Loading inspection history...')}
                        </div>
                    ) : history.state === 'error' ? (
                        <NoticeBox
                            warning
                            title={i18n.t('Inspection history unavailable')}
                        >
                            {i18n.t('Refresh the page to try again.')}
                        </NoticeBox>
                    ) : inspections.length === 0 ? (
                        <p>{i18n.t('No recorded inspection')}</p>
                    ) : (
                        <>
                            <ul className={classes.inspections}>
                                {paginatedInspections.map((event) => {
                                    const day = getVisitDay(event.occurredAt)
                                    const selected =
                                        selectedInspection?.event ===
                                        event.event
                                    return (
                                        <li key={event.event}>
                                            <Button
                                                className={`${classes.visitButton} ${selected ? classes.selectedVisit : ''}`}
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    setSelectedEventId(
                                                        event.event
                                                    )
                                                }
                                            >
                                                <span
                                                    className={
                                                        classes.visitDate
                                                    }
                                                >
                                                    <span aria-hidden="true">
                                                        <IconCalendar24 />
                                                    </span>
                                                    {day ? (
                                                        <time dateTime={day}>
                                                            {day}
                                                        </time>
                                                    ) : (
                                                        i18n.t('Not recorded')
                                                    )}
                                                </span>
                                                <span aria-hidden="true">
                                                    <IconChevronRight24 />
                                                </span>
                                            </Button>
                                        </li>
                                    )
                                })}
                            </ul>
                            {pageCount > 1 && (
                                <Pagination
                                    page={currentPage}
                                    pageSize={PAGE_SIZE}
                                    pageCount={pageCount}
                                    total={inspections.length}
                                    onPageChange={(nextPage) => {
                                        setPage(nextPage)
                                        setSelectedEventId('')
                                    }}
                                    hidePageSizeSelect
                                />
                            )}
                        </>
                    )}
                </section>
            </div>
            <section
                className={`${classes.panel} ${classes.detailPanel}`}
                aria-label={i18n.t('Inspection details')}
            >
                {selectedInspection ? (
                    <InspectionDetails
                        key={selectedInspection.event}
                        eventId={selectedInspection.event}
                        schoolId={school.id}
                    />
                ) : (
                    <div className={classes.emptyDetails}>
                        <h2>{i18n.t('Inspection details')}</h2>
                        <p>
                            {i18n.t(
                                'Select a visit to see the inspection details.'
                            )}
                        </p>
                    </div>
                )}
            </section>
        </div>
    )
}

export default SchoolInspectionHistory
