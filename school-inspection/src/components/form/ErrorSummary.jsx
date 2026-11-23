import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React from 'react'

// Scroll to the field. Not href="#id": HashRouter already uses the # for pages.
// This is mean tot create awairness when filling in wrong data in the form

const goTo = (id) =>
    document
        .getElementById(id)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })

// Yellow summary shown when the user tries to send with problems (Norman:feedback)
// Each problem has a label, a message and the ID of the element to scroll to
// (fieldId, or targetId when several problems share one element).
// getTitle can replace the default title, e.g. for saving instead of sending.
const defaultTitle = (count) =>
    i18n.t('Check {{count}} answers before continuing.', { count })

const ErrorSummary = ({ problems, getTitle = defaultTitle }) =>
    problems.length === 0 ? null : (
        <NoticeBox warning title={getTitle(problems.length)}>
            <ul>
                {problems.map((problem) => (
                    <li key={problem.key ?? problem.fieldId}>
                        <Button
                            small
                            secondary
                            onClick={() =>
                                goTo(problem.targetId ?? problem.fieldId)
                            }
                        >
                            {i18n.t(problem.label)}
                        </Button>{' '}
                        {problem.message}
                    </li>
                ))}
            </ul>
        </NoticeBox>
    )

export default ErrorSummary
