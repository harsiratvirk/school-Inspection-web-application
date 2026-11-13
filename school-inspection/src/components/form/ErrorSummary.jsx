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
const ErrorSummary = ({ problems }) =>
    problems.length === 0 ? null : (
        <NoticeBox
            warning
            title={i18n.t('Fix {{count}} answers before you send', {
                count: problems.length,
            })}
        >
            <ul>
                {problems.map((problem) => (
                    <li key={problem.fieldId}>
                        <Button
                            small
                            secondary
                            onClick={() => goTo(problem.fieldId)}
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
