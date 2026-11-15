import i18n from '@dhis2/d2-i18n'
import {
    Button,
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
} from '@dhis2/ui'
import React from 'react'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import { PREVIEW_COUNTS } from '../../utils/resourceCountPreview.js'
import classes from './ReviewAnswers.module.css'

// Also dummy data as of now.
const ReviewResourceCounts = () => (
    <section className={classes.group} aria-labelledby="review-resource-counts">
        <div className={classes.groupHeader}>
            <div>
                <h3 id="review-resource-counts">
                    {i18n.t('Review resource counts')}
                </h3>
                <p className={classes.groupDescription}>
                    {i18n.t(
                        'Example annual counts from the resource count step. These are separate from inspection answers.'
                    )}
                </p>
            </div>
            <Button small secondary disabled>
                {i18n.t('Edit resource count')}
            </Button>
        </div>
        <div className={classes.tableScroll}>
            <DataTable>
                <DataTableHead>
                    <DataTableRow>
                        <DataTableColumnHeader
                            className={classes.columnHeader}
                            width="46%"
                        >
                            {i18n.t('Resource')}
                        </DataTableColumnHeader>
                        <DataTableColumnHeader
                            className={classes.columnHeader}
                            width="27%"
                        >
                            {i18n.t('Current year')}
                        </DataTableColumnHeader>
                        <DataTableColumnHeader
                            className={classes.columnHeader}
                            width="27%"
                        >
                            {i18n.t('Previous year')}
                        </DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>
                <DataTableBody>
                    {getResourceGroups().flatMap((group) =>
                        group.resources.map((resource) => {
                            const [previous, current] =
                                PREVIEW_COUNTS[resource.id]
                            return (
                                <DataTableRow key={resource.id}>
                                    <DataTableCell
                                        tag="th"
                                        scope="row"
                                        staticStyle
                                    >
                                        {resource.label}
                                    </DataTableCell>
                                    <DataTableCell staticStyle>
                                        <strong>
                                            {current ?? i18n.t('Not recorded')}
                                        </strong>
                                    </DataTableCell>
                                    <DataTableCell muted staticStyle>
                                        {previous ?? i18n.t('Not recorded')}
                                    </DataTableCell>
                                </DataTableRow>
                            )
                        })
                    )}
                </DataTableBody>
            </DataTable>
        </div>
    </section>
)

export default ReviewResourceCounts
