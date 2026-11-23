// Keep the current page highlighted in the sidebar.
import i18n from '@dhis2/d2-i18n'
import {
    IconClockHistory24,
    IconEdit24,
    IconHome24,
    IconList24,
    Menu,
    MenuItem,
} from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate } from 'react-router'

// Show starting pages here. Individual inspection steps are reached through the flow.
const AppMenu = () => {
    const navigate = useNavigate()
    const { pathname } = useLocation()

    const menuItems = [
        {
            path: '/',
            label: i18n.t('Dashboard'),
            icon: <IconHome24 />,
            active: pathname === '/',
        },
        {
            path: '/schools',
            label: i18n.t('New inspection'),
            icon: <IconEdit24 />,
            // Stay highlighted during the inspection flow
            active:
                pathname === '/schools' || pathname.startsWith('/inspection'),
        },
        {
            path: '/resources',
            label: i18n.t('Resource count'),
            icon: <IconList24 />,
            active: pathname === '/resources',
        },
        {
            path: '/previous-inspections',
            label: i18n.t('Previous inspections'),
            icon: <IconClockHistory24 />,
            active: pathname === '/previous-inspections',
        },
    ]

    return (
        <Menu>
            {menuItems.map(({ path, label, icon, active }) => (
                <MenuItem
                    key={path}
                    label={label}
                    icon={icon}
                    active={active}
                    onClick={() => navigate(path)}
                />
            ))}
        </Menu>
    )
}

export default AppMenu
