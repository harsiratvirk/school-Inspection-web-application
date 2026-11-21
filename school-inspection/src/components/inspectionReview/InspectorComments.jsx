import i18n from '@dhis2/d2-i18n'
import { IconEdit24 } from '@dhis2/ui'
import React from 'react'
import classes from './ReviewAnswers.module.css'

// The inspector's notes from the form, shown as plain text above the answers.
const InspectorComments = ({ notes = [] }) => {
    const comments = notes.filter((note) => note.value?.trim())
    return (
        <section
            className={classes.comments}
            aria-labelledby="inspector-comments-heading"
        >
            <h3 id="inspector-comments-heading">
                <span className={classes.commentsIcon} aria-hidden="true">
                    <IconEdit24 />
                </span>
                {i18n.t('Inspector’s comments')}
            </h3>
            <div className={classes.commentsBody}>
                {comments.length > 0 ? (
                    comments.map((note, index) => (
                        <p key={index}>{note.value}</p>
                    ))
                ) : (
                    <p className={classes.noComments}>
                        {i18n.t(
                            'No comments were entered in the inspection form.'
                        )}
                    </p>
                )}
            </div>
        </section>
    )
}

export default InspectorComments
