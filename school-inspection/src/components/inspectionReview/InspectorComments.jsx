import i18n from '@dhis2/d2-i18n'
import React from 'react'
import classes from './ReviewAnswers.module.css'

// The inspector's notes from the form, shown like the answer groups above.
const InspectorComments = ({ notes = [] }) => {
    const comments = notes.filter((note) => note.value?.trim())
    return (
        <section
            className={classes.group}
            aria-labelledby="inspector-comments-heading"
        >
            <div className={classes.groupHeader}>
                <h3 id="inspector-comments-heading">
                    {i18n.t('Inspector’s comments')}
                </h3>
            </div>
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
