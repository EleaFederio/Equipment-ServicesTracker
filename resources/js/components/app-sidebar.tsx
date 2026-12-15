import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    CalendarDays,
    ClipboardList,
    LayoutGrid,
    MessageSquareWarning,
    Settings,
    ShieldCheck,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as calendarIndex } from '@/routes/calendar';
import { index as feedbackIndex } from '@/routes/feedback';
import { edit as profileEdit } from '@/routes/profile';
import { index as reportsIndex } from '@/routes/reports';
import { index as requestsIndex } from '@/routes/requests';
import { index as servicesIndex } from '@/routes/services';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Services',
        href: servicesIndex(),
        icon: ShieldCheck,
    },
    {
        title: 'Calendar',
        href: calendarIndex(),
        icon: CalendarDays,
    },
    {
        title: 'Reports',
        href: reportsIndex(),
        icon: BarChart3,
    },
    {
        title: 'Settings',
        href: profileEdit(),
        icon: Settings,
    },
];

const operationsNavItems: NavItem[] = [
    {
        title: 'Service Requests',
        href: requestsIndex(),
        icon: ClipboardList,
    },
    {
        title: 'Feedback & Issues',
        href: feedbackIndex(),
        icon: MessageSquareWarning,
    },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const visibleMainNavItems = isAdmin
        ? mainNavItems
        : mainNavItems.filter((item) => item.title !== 'Reports');
    const visibleOperationsNavItems = isAdmin
        ? operationsNavItems
        : operationsNavItems
              .filter((item) => item.title === 'Service Requests')
              .map((item) => ({ ...item, title: 'My Requests' }));

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain
                    items={visibleMainNavItems}
                    label={isAdmin ? 'Command Center' : 'Client Portal'}
                />
                <NavMain
                    items={visibleOperationsNavItems}
                    label={isAdmin ? 'Client & Ops' : 'Requests'}
                />
            </SidebarContent>

            <SidebarFooter>
                <div className="px-2 py-1 text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
                    <div className="font-medium">
                        IMAF Services Tracker v1.0.0
                    </div>
                    <div>By Eleazar Federio</div>
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
