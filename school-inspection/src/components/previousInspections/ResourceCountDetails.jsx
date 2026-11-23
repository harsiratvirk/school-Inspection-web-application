import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { CENSUS_LIBRARY } from '../../api/config.js'
import { useResourceCountReview } from '../../hooks/useResourceCountReview.js'
import { getResourceGroups } from '../../utils/resourceCount/resourceCountConfig.js'
import ResourceCountReviewTable from '../inspectionReview/ResourceCountReviewTable.jsx'
import classes from './InspectionDetails.module.css'

// The school's resource count for the year of the visit.
// Shown as the last group of the whole report.
const ResourceCountDetails = ({ schoolId, year }) => {
    const history = useResourceCountReview(schoolId, year, false)
    const resources = [
        ...getResourceGroups().flatMap((group) => group.resources),
        { id: 'library', label: i18n.t('Library'), censusUid: CENSUS_LIBRARY },
    ]
    // Only counts from the year of this visit belong to it. An older count is not shown as its own.
    const rows = resources
        .map((resource) => {
            const record = history.records?.[resource.censusUid]
            return record?.latest?.year === String(year)
                ? { ...resource, latest: record.latest }
                : null
        })
        .filter(Boolean)
    return (
        <div className={classes.answerGroup}>
            <h4>{i18n.t('Resource count')}</h4>
            {history.state === 'loading' && (
                <div role="status">
                    <CircularLoader small />
                </div>
            )}
            {history.state === 'error' && (
                <NoticeBox
                    warning
                    title={i18n.t('Could not load the resource count')}
                >
                    {i18n.t('Refresh the page to try again.')}
                </NoticeBox>
            )}
            {history.state === 'ready' &&
                (rows.length > 0 ? (
                    <ResourceCountReviewTable
                        rows={rows}
                        newCounts={false}
                        historyState={history.state}
                        year={year}
                        latestOnly
                    />
                ) : (
                    <p>
                        {i18n.t(
                            'No resource count was recorded for {{year}}.',
                            {
                                year,
                            }
                        )}
                    </p>
                ))}
        </div>
    )
}

export default ResourceCountDetails
