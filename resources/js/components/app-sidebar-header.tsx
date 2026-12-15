import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Bell,
    CheckCheck,
    CheckCircle2,
    Info,
    LogOut,
    Search,
    Settings,
    ShieldAlert,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useInitials } from '@/hooks/use-initials';
import { logout } from '@/routes';
import { read as markAsRead, readAll as markAllAsRead } from '@/routes/notifications';
import { edit as profileEdit } from '@/routes/profile';
import { index as servicesIndex } from '@/routes/services';
import type {
    BreadcrumbItem as BreadcrumbItemType,
    NotificationItem,
    SharedNotifications,
} from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const page = usePage<{
        auth: { user: { name: string; email: string; role: string; rank?: string | null } };
        notifications: SharedNotifications;
    }>();
    const { auth, notifications } = page.props;
    const getInitials = useInitials();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.reload({ only: ['notifications'] });
            }
        }, 15000);

        return () => window.clearInterval(timer);
    }, []);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(servicesIndex().url, {
            search: searchQuery.trim() || undefined,
        });
    };

    const handleNotificationClick = (item: NotificationItem) => {
        if (!item.read_at) {
            router.post(
                markAsRead(item.id).url,
                {},
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (item.action_url) {
                            router.visit(item.action_url);
                        }
                    },
                },
            );
        } else if (item.action_url) {
            router.visit(item.action_url);
        }
    };

    const handleMarkAllRead = () => {
        router.post(markAllAsRead().url, {}, { preserveScroll: true });
    };

    const handleLogout = () => {
        router.flushAll();
        router.post(logout().url);
    };

    return (
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-sidebar-border/50 px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-2 md:gap-3">
                {/* Search Bar */}
                <form
                    onSubmit={handleSearch}
                    className="relative hidden w-56 sm:block lg:w-72"
                >
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search services, codes, locations..."
                        aria-label="Global service search"
                        className="h-8 pl-8 text-xs"
                    />
                </form>

                {/* Notifications */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="relative size-8"
                            aria-label="Notifications"
                        >
                            <Bell className="size-4" />
                            {notifications?.unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                                    {notifications.unreadCount > 9
                                        ? '9+'
                                        : notifications.unreadCount}
                                </span>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-80">
                        <DropdownMenuLabel className="flex items-center justify-between">
                            <span>Alerts & Notifications</span>
                            {notifications?.unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    className="inline-flex items-center gap-1 text-xs font-normal text-primary hover:underline"
                                >
                                    <CheckCheck className="size-3" />
                                    Mark all read
                                </button>
                            )}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <div className="max-h-80 overflow-y-auto">
                            {!notifications?.items?.length ? (
                                <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                                    No notifications yet.
                                </div>
                            ) : (
                                notifications.items.map((item) => (
                                    <DropdownMenuItem
                                        key={item.id}
                                        onClick={() =>
                                            handleNotificationClick(item)
                                        }
                                        className="flex cursor-pointer items-start gap-2.5 px-3 py-2.5"
                                    >
                                        <span className="mt-0.5 shrink-0">
                                            {item.severity === 'critical' ? (
                                                <ShieldAlert className="size-4 text-red-500" />
                                            ) : item.severity === 'warning' ? (
                                                <AlertTriangle className="size-4 text-amber-500" />
                                            ) : item.severity === 'success' ? (
                                                <CheckCircle2 className="size-4 text-emerald-500" />
                                            ) : (
                                                <Info className="size-4 text-sky-500" />
                                            )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`truncate text-xs ${item.read_at ? 'font-normal text-muted-foreground' : 'font-semibold text-foreground'}`}
                                                >
                                                    {item.title}
                                                </span>
                                                {!item.read_at && (
                                                    <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                                                )}
                                            </div>
                                            <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                                                {item.message}
                                            </p>
                                            <span className="mt-1 block text-[10px] text-muted-foreground/80">
                                                {item.created_at_human}
                                            </span>
                                        </div>
                                    </DropdownMenuItem>
                                ))
                            )}
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>

                {/* User Profile */}
                {auth?.user && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                className="h-8 gap-2 px-2"
                                aria-label="User Profile"
                            >
                                <Avatar className="size-6">
                                    <AvatarFallback className="bg-emerald-700 text-[10px] text-white">
                                        {getInitials(auth.user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden max-w-28 truncate text-xs font-medium md:inline">
                                    {auth.user.rank
                                        ? `${auth.user.rank} ${auth.user.name}`
                                        : auth.user.name}
                                </span>
                                <Badge
                                    variant={
                                        auth.user.role === 'admin'
                                            ? 'default'
                                            : 'secondary'
                                    }
                                    className="hidden h-4 px-1.5 text-[10px] uppercase sm:inline-flex"
                                >
                                    {auth.user.role}
                                </Badge>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">
                                        {auth.user.name}
                                    </p>
                                    <p className="text-xs leading-none text-muted-foreground">
                                        {auth.user.email}
                                    </p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link
                                    href={profileEdit()}
                                    className="cursor-pointer"
                                >
                                    <Settings className="mr-2 size-4" />
                                    Profile & Settings
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={handleLogout}
                                className="cursor-pointer text-red-600 focus:text-red-600"
                            >
                                <LogOut className="mr-2 size-4" />
                                Logout
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}

                {/* Direct Logout button */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                >
                    <LogOut className="size-4" />
                </Button>
            </div>
        </header>
    );
}
