import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16 } from '@dhis2/ui'
import React from 'react'
import { useNavigate } from 'react-router'
import classes from './BackToDashboard.module.css'

// Use the same dashboard link and spacing above each overview page title.
const BackToDashboard = ({ onBack }) => {
    const navigate = useNavigate()
    return (
        <div className={classes.navigation}>
            <Button
                small
                className={classes.link}
                icon={<IconArrowLeft16 />}
                onClick={() => (onBack ? onBack() : navigate('/'))}
            >
                {i18n.t('Go to dashboard')}
            </Button>
        </div>
    )
}

export default BackToDashboard
