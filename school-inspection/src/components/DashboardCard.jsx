import PropTypes from 'prop-types'
import React from 'react'
import classes from './DashboardCard.module.css'

// The DHIS2 Card component has no click or keyboard behaviour, so a styled
// button is used to keep the card accessible with tab + enter
const DashboardCard = ({
    icon,
    title,
    description,
    color,
    background,
    badge,
    disabled,
    onClick,
}) => {
    const cardClasses = [
        classes.card,
        background ? classes.customBg : '',
        // Dashed card for features planned for a later iteration
        disabled ? classes.disabled : '',
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <button
            type="button"
            className={cardClasses}
            style={background ? { '--card-bg': background } : undefined}
            disabled={disabled}
            onClick={onClick}
        >
            <span
                className={classes.icon}
                style={{ backgroundColor: color }}
                aria-hidden="true"
            >
                {icon}
            </span>
            <span className={classes.text}>
                <span className={classes.title}>{title}</span>
                <span className={classes.description}>{description}</span>
                {badge && <span className={classes.badge}>{badge}</span>}
            </span>
        </button>
    )
}

DashboardCard.propTypes = {
    color: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    icon: PropTypes.node.isRequired,
    title: PropTypes.string.isRequired,
    background: PropTypes.string,
    badge: PropTypes.string,
    disabled: PropTypes.bool,
    onClick: PropTypes.func,
}

export default DashboardCard
