import i18n from '@dhis2/d2-i18n'
import { IconCheckmarkCircle16, IconWarningFilled16, Tag } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import classes from './KeyFindings.module.css'

// Key findings in the summary tab (requirement 5).
// Design choices:
// - What needs attention comes first, in its own group, as that is what the
//   inspector and the head teacher should talk about (proximity and grouping).
// - One point per thing, with a short bold title and a detail under it, so the
//   list can be scanned quickly (visual hierarchy).
// - Icon, group heading and text all say the same, so the status never
//   depends on colour alone (accessibility).

const Finding = ({ ok, title, detail }) => (
    <li className={classes.item}>
        <span
            className={ok ? classes.iconOk : classes.iconAttention}
            aria-hidden="true"
        >
            {ok ? <IconCheckmarkCircle16 /> : <IconWarningFilled16 />}
        </span>
        <span>
            <span className={classes.itemTitle}>{title}</span>
            <span className={classes.itemDetail}>{detail}</span>
        </span>
    </li>
)

Finding.propTypes = {
    detail: PropTypes.string.isRequired,
    ok: PropTypes.bool.isRequired,
    title: PropTypes.string.isRequired,
}

const Group = ({ title, findings }) =>
    findings.length > 0 && (
        <section className={classes.group}>
            <h3 className={classes.groupTitle}>{title}</h3>
            <ul className={classes.list}>
                {findings.map((finding) => (
                    <Finding key={finding.title} {...finding} />
                ))}
            </ul>
        </section>
    )

Group.propTypes = {
    findings: PropTypes.array.isRequired,
    title: PropTypes.string.isRequired,
}

// findings: [{ ok, title, detail }] from getKeyFindings
const KeyFindings = ({ findings }) => {
    const attention = findings.filter((finding) => !finding.ok)
    const good = findings.filter((finding) => finding.ok)

    return (
        <div className={classes.keyFindings}>
            <div className={classes.header}>
                <h2 className={classes.title}>{i18n.t('Main findings')}</h2>
                {/* The count gives the overall picture before reading the list */}
                {attention.length > 0 ? (
                    <Tag negative>
                        {i18n.t('{{count}} areas need attention', {
                            count: attention.length,
                        })}
                    </Tag>
                ) : (
                    <Tag positive>
                        {i18n.t('No concerns found in these results')}
                    </Tag>
                )}
            </div>
            <Group title={i18n.t('Needs attention')} findings={attention} />
            <Group title={i18n.t('Positive findings')} findings={good} />
        </div>
    )
}

KeyFindings.propTypes = {
    findings: PropTypes.arrayOf(
        PropTypes.shape({
            detail: PropTypes.string.isRequired,
            ok: PropTypes.bool.isRequired,
            title: PropTypes.string.isRequired,
        })
    ).isRequired,
}

export default KeyFindings
