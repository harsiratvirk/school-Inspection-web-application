import i18n from '@dhis2/d2-i18n'
// issue #4: added icons to the import
import {
    IconEdit24,
    IconFile24,
    IconHome24,
    IconList24,
    IconLocation24,
    Menu,
    MenuItem,
} from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate } from 'react-router'

// Side menu: only the starting points. Inspection steps are reached through the flow (issue #2)
const AppMenu = () => {
    const navigate = useNavigate()
    const { pathname } = useLocation()

    const menuItems = [
        // issue #4: Dashboard is the new start page
        {
            path: '/',
            label: i18n.t('Dashboard'),
            icon: <IconHome24 />,
            active: pathname === '/',
        },
        // issue #4: "New inspection" goes to the start of the inspection flow
        {
            path: '/inspection/start',
            label: i18n.t('New inspection'),
            icon: <IconEdit24 />,
            // Stay highlighted during the inspection flow
            active: pathname.startsWith('/inspection'),
        },
        // issue #4: menu item for the school list
        {
            path: '/schools',
            label: i18n.t('Schools'),
            icon: <IconLocation24 />,
            active: pathname === '/schools',
        },
        // Resource count is now a regular menu item (no longer "Later")
        {
            path: '/resources',
            label: i18n.t('Resource count'),
            icon: <IconList24 />,
            active: pathname === '/resources',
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
            {/* issue #4: "Drafts" is shown as in the MVP, but has no page yet, so it is disabled */}
            <MenuItem
                label={i18n.t('Drafts')}
                icon={<IconFile24 />}
                disabled
            />
        </Menu>
    )
}

export default AppMenu