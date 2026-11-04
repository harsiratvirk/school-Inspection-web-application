import i18n from '@dhis2/d2-i18n'
// issue #4: added icons, MenuDivider and Tag to the import
import {
    IconEdit24,
    IconFile24, 
    IconHome24,
    IconList24,
    IconLocation24,
    IconVisualizationColumn24,
    Menu,
    MenuDivider,
    MenuItem,
    Tag,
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
            icon: <IconHome24 />, // issue #4: added icon
            active: pathname === '/',
        },

        // issue #4: previous start page, replaced by the dashboard
        // {
        //     path: '/',
        //     label: i18n.t('My schools'),
        //     // Stay highlighted during the inspection flow
        //     active: pathname === '/' || pathname.startsWith('/inspection'),
        // },

        // issue #4: previous "New inspection" item, which went to the school list
        // {
        //     path: '/schools',
        //     label: i18n.t('New inspection'),
        //     // Stay highlighted during the inspection flow
        //     active:
        //         pathname === '/schools' || pathname.startsWith('/inspection'),
        // },

        // issue #4: "New inspection" now goes to the start of the inspection flow
        {
            path: '/inspection/start',
            label: i18n.t('New inspection'),
            icon: <IconEdit24 />,
            // Stay highlighted during the inspection flow
            active: pathname.startsWith('/inspection'),
        },
        // issue #4: new menu item for the school list
        {
            path: '/schools',
            label: i18n.t('Schools'),
            icon: <IconLocation24 />,
            active: pathname === '/schools',
        },
    ]

    // issue #4: moved to their own list and marked "Later", following the MVP.
    // The paths are unchanged, so both pages can still be opened from the menu
    const laterItems = [
        {
            path: '/resources',
            label: i18n.t('Resource count'),
            icon: <IconList24 />, // issue #4: added icon
            active: pathname === '/resources',
        },
        {
            path: '/analytics',
            label: i18n.t('Analytics'),
            icon: <IconVisualizationColumn24 />, // issue #4: added icon
            active: pathname === '/analytics' || pathname === '/report',
        },
    ]

    return (
        <Menu>
            {menuItems.map(({ path, label, icon, active }) => (
                <MenuItem
                    key={path}
                    label={label}
                    icon={icon} // issue #4: added icon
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
            {/* issue #4: divider and "Later" items, following the MVP */}
            <MenuDivider />


            {/* issue #4: divider and "Later" items, following the MVP */}
            <MenuDivider />
            {laterItems.map(({ path, label, icon, active }) => (
                <MenuItem
                    key={path}
                    label={label}
                    icon={icon}
                    active={active}
                    suffix={<Tag>{i18n.t('Later')}</Tag>}
                    onClick={() => navigate(path)}
                />
            ))}
        </Menu>
    )
}

export default AppMenu