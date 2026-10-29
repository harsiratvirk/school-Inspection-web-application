import i18n from '@dhis2/d2-i18n'
import { Menu, MenuItem } from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate } from 'react-router'

// Side menu: only the starting points. Inspection steps are reached through the flow (issue #2)
const AppMenu = () => {
    const navigate = useNavigate()
    const { pathname } = useLocation()

    const menuItems = [
        // Dashboard is the new start page (issue #4)
        {
            path: '/',
            label: i18n.t('Dashboard'),
            active: pathname === '/',
        },

        // Previous start page, replaced by the dashboard (issue #4)
        // {
        //     path: '/',
        //     label: i18n.t('My schools'),
        //     // Stay highlighted during the inspection flow
        //     active: pathname === '/' || pathname.startsWith('/inspection'),
        // },

        // School list moved to /schools and renamed to match the dashboard card.
        // "My" is avoided, following the DHIS2 Design System (issue #4)
        {
            path: '/schools',
            label: i18n.t('New inspection'),
            // Stay highlighted during the inspection flow
            active:
                pathname === '/schools' || pathname.startsWith('/inspection'),
        },
        {
            path: '/resources',
            label: i18n.t('Resource count'),
            active: pathname === '/resources',
        },
        {
            path: '/analytics',
            label: i18n.t('Analytics'),
            active: pathname === '/analytics' || pathname === '/report',
        },
    ]

    return (
        <Menu>
            {menuItems.map(({ path, label, active }) => (
                <MenuItem
                    key={path}
                    label={label}
                    active={active}
                    onClick={() => navigate(path)}
                />
            ))}
        </Menu>
    )
}

export default AppMenu