import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    CalendarClock,
    CheckCircle2,
    ClipboardList,
    Plus,
    Radio,
    RefreshCw,
    ShieldAlert,
    Truck,
    Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    PriorityBadge,
    RequestStatusBadge,
    ServiceStatusBadge,
    ServiceTypeBadge,
} from '@/components/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { dashboard } from '@/routes';
import { index as calendarIndex } from '@/routes/calendar';
import { index as feedbackIndex } from '@/routes/feedback';
import { index as reportsIndex } from '@/routes/reports';
import { index as requestsIndex } from '@/routes/requests';
import {
    index as servicesIndex,
    show as servicesShow,
} from '@/routes/services';
import type {
    ServiceRequestItem,
    ServiceSchedule,
    ServiceStatusLog,
} from '@/types';

type DashboardProps = {
    isAdmin: boolean;
    stats: {
        totalServices: number;
        myServices: number;
        activeServices: number;
        inUseServices: number;
        maintenanceServices: number;
        alertServices: number;
        pendingRequests: number;
        openIssues: number;
        readinessRate: number;
    };
    statusDistribution: Record<string, number>;
    typeDistribution: Record<string, number>;
    activeBorrows: ServiceRequestItem[];
    recentStatusLogs: ServiceStatusLog[];
    upcomingSchedules: ServiceSchedule[];
    recentRequests: ServiceRequestItem[];
    lastRefreshedAt: string;
};

const STATUS_BAR_COLORS: Record<string, string> = {
    Active: 'bg-emerald-500',
    'In Use': 'bg-sky-500',
    'Under Maintenance': 'bg-amber-500',
    Inactive: 'bg-slate-400',
    Decommissioned: 'bg-zinc-500',
    Lost: 'bg-purple-500',
    Damaged: 'bg-red-500',
};

export default function Dashboard({
    isAdmin,
    stats,
    statusDistribution,
    typeDistribution,
    activeBorrows,
    recentStatusLogs,
    upcomingSchedules,
    recentRequests,
    lastRefreshedAt,
}: DashboardProps) {
    const [liveMonitoring, setLiveMonitoring] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!liveMonitoring) {
            return;
        }

        const interval = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: [
                        'stats',
                        'statusDistribution',
                        'typeDistribution',
                        'activeBorrows',
                        'recentStatusLogs',
                        'upcomingSchedules',
                        'recentRequests',
                        'lastRefreshedAt',
                    ],
                });
            }
        }, 10000);

        return () => window.clearInterval(interval);
    }, [liveMonitoring]);

    const handleManualRefresh = () => {
        setIsRefreshing(true);
        router.reload({
            onFinish: () => setIsRefreshing(false),
        });
    };

    const totalForBars = Math.max(stats.totalServices, 1);

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Command Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {isAdmin
                                ? 'Operational Command Dashboard'
                                : 'Client Dashboard'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? 'Real-time monitoring of military services, equipment readiness, active dispatches, and client requests.'
                                : 'View service readiness, your active requests, and upcoming calendar activity.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant={liveMonitoring ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setLiveMonitoring((v) => !v)}
                            className={
                                liveMonitoring
                                    ? 'bg-emerald-600 hover:bg-emerald-700'
                                    : ''
                            }
                        >
                            <Radio
                                className={`mr-1.5 size-3.5 ${liveMonitoring ? 'animate-pulse' : ''}`}
                            />
                            {liveMonitoring
                                ? 'Live Sync: ON'
                                : 'Live Sync: PAUSED'}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleManualRefresh}
                            disabled={isRefreshing}
                        >
                            <RefreshCw
                                className={`mr-1.5 size-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                            />
                            Refresh
                        </Button>
                        <Button size="sm" asChild>
                            <Link href={servicesIndex()}>
                                {isAdmin && (
                                    <Plus className="mr-1.5 size-3.5" />
                                )}
                                {isAdmin
                                    ? 'Manage Services'
                                    : 'Browse Services'}
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Top KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total Tracked Services
                            </CardTitle>
                            <Truck className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.totalServices}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {stats.myServices} assigned to your account ·{' '}
                                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                    {stats.readinessRate}% readiness
                                </span>
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Active & In Use
                            </CardTitle>
                            <Activity className="size-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.activeServices + stats.inUseServices}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {stats.activeServices} ready ·{' '}
                                {stats.inUseServices} currently
                                deployed/borrowed
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Maintenance & Alerts
                            </CardTitle>
                            <AlertTriangle className="size-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.maintenanceServices +
                                    stats.alertServices}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {stats.maintenanceServices} in maintenance ·{' '}
                                <span className="text-red-600 dark:text-red-400">
                                    {stats.alertServices} damaged/lost
                                </span>
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                {isAdmin ? 'Requests & Issues' : 'My Requests'}
                            </CardTitle>
                            <ClipboardList className="size-4 text-sky-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.pendingRequests}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {isAdmin ? (
                                    <>
                                        Pending requests ·{' '}
                                        <Link
                                            href={feedbackIndex()}
                                            className="underline hover:text-foreground"
                                        >
                                            {stats.openIssues} open issue
                                            reports
                                        </Link>
                                    </>
                                ) : (
                                    'Pending approval'
                                )}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Status & Category Breakdown */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <Card className="lg:col-span-7">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Real-Time Fleet & Asset Status Distribution
                            </CardTitle>
                            <CardDescription>
                                Live count across all 7 operational service
                                statuses
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {Object.entries(statusDistribution).map(
                                ([status, count]) => {
                                    const pct = Math.round(
                                        (count / totalForBars) * 100,
                                    );
                                    return (
                                        <div key={status} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <ServiceStatusBadge
                                                    status={status}
                                                />
                                                <span className="font-mono text-muted-foreground">
                                                    {count} ({pct}%)
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className={`h-full transition-all ${STATUS_BAR_COLORS[status] ?? 'bg-primary'}`}
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                },
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-5">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Services by Category
                                </CardTitle>
                                <CardDescription>
                                    Breakdown by military service type
                                </CardDescription>
                            </div>
                            {isAdmin && (
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href={reportsIndex()}>
                                        Reports
                                        <ArrowRight className="ml-1 size-3.5" />
                                    </Link>
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {Object.entries(typeDistribution).map(
                                ([type, count]) => (
                                    <div
                                        key={type}
                                        className="flex items-center justify-between rounded-lg border p-2.5"
                                    >
                                        <ServiceTypeBadge type={type} />
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-semibold">
                                                {count}
                                            </span>
                                            <Link
                                                href={servicesIndex({
                                                    query: { type },
                                                })}
                                                className="text-xs text-primary hover:underline"
                                            >
                                                Filter
                                            </Link>
                                        </div>
                                    </div>
                                ),
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Active Borrows & Live Status Log */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Active Borrows & Dispatched Services
                                </CardTitle>
                                <CardDescription>
                                    Who currently holds a service and expected
                                    return
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={requestsIndex()}>
                                    View All
                                    <ArrowRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {activeBorrows.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No active borrowed or dispatched services
                                    right now.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {activeBorrows.map((req) => (
                                        <div
                                            key={req.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    {req.service ? (
                                                        <Link
                                                            href={servicesShow(
                                                                req.service.id,
                                                            )}
                                                            className="truncate text-sm font-semibold hover:underline"
                                                        >
                                                            {req.service.name}
                                                        </Link>
                                                    ) : (
                                                        <span className="text-sm font-semibold">
                                                            Service #
                                                            {req.service_id}
                                                        </span>
                                                    )}
                                                    <RequestStatusBadge
                                                        status={req.status}
                                                    />
                                                </div>
                                                <div className="mt-1 text-xs text-muted-foreground">
                                                    Borrower:{' '}
                                                    <span className="font-medium text-foreground">
                                                        {req.client?.rank
                                                            ? `${req.client.rank} `
                                                            : ''}
                                                        {req.client?.name}
                                                    </span>{' '}
                                                    {req.client?.unit
                                                        ? `(${req.client.unit})`
                                                        : ''}
                                                </div>
                                            </div>
                                            <div className="text-right text-xs text-muted-foreground">
                                                <div>Due return:</div>
                                                <div className="font-medium text-foreground">
                                                    {new Date(
                                                        req.requested_end_at,
                                                    ).toLocaleString()}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Recent Status Change Alerts
                                </CardTitle>
                                <CardDescription>
                                    Audit stream of latest service state
                                    transitions
                                </CardDescription>
                            </div>
                            <Badge variant="outline" className="text-[11px]">
                                Updated{' '}
                                {new Date(lastRefreshedAt).toLocaleTimeString()}
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            {recentStatusLogs.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No status changes logged yet.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {recentStatusLogs.map((log) => (
                                        <div
                                            key={log.id}
                                            className="flex items-start justify-between gap-3 rounded-lg border p-2.5 text-xs"
                                        >
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {log.service ? (
                                                        <Link
                                                            href={servicesShow(
                                                                log.service.id,
                                                            )}
                                                            className="font-semibold hover:underline"
                                                        >
                                                            {log.service.name}
                                                        </Link>
                                                    ) : null}
                                                    <span className="text-muted-foreground">
                                                        {log.previous_status ??
                                                            'New'}{' '}
                                                        →
                                                    </span>
                                                    <ServiceStatusBadge
                                                        status={log.new_status}
                                                    />
                                                </div>
                                                {log.notes && (
                                                    <p className="text-muted-foreground">
                                                        {log.notes}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="shrink-0 text-[11px] text-muted-foreground">
                                                {new Date(
                                                    log.created_at,
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Upcoming Schedules & Recent Requests */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Upcoming Dispatch & Maintenance
                                </CardTitle>
                                <CardDescription>
                                    Scheduled operational and maintenance
                                    windows
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={calendarIndex()}>
                                    Calendar
                                    <ArrowRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {upcomingSchedules.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No upcoming schedules.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {upcomingSchedules.map((sch) => (
                                        <div
                                            key={sch.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border p-2.5 text-xs"
                                        >
                                            <div className="flex items-start gap-2.5">
                                                {sch.schedule_type ===
                                                'maintenance' ? (
                                                    <Wrench className="mt-0.5 size-4 text-amber-500" />
                                                ) : (
                                                    <CalendarClock className="mt-0.5 size-4 text-sky-500" />
                                                )}
                                                <div>
                                                    <div className="font-semibold">
                                                        {sch.title}
                                                    </div>
                                                    <div className="text-muted-foreground">
                                                        {sch.service?.name} ·{' '}
                                                        {new Date(
                                                            sch.start_at,
                                                        ).toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className="capitalize"
                                            >
                                                {sch.schedule_type}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    {isAdmin
                                        ? 'Recent Client Requests'
                                        : 'My Recent Requests'}
                                </CardTitle>
                                <CardDescription>
                                    Latest submitted service requests and status
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={requestsIndex()}>
                                    {isAdmin
                                        ? 'Manage Requests'
                                        : 'View Requests'}
                                    <ArrowRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {recentRequests.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No service requests submitted yet.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {recentRequests.map((req) => (
                                        <div
                                            key={req.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border p-2.5 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-semibold">
                                                        {req.request_number}
                                                    </span>
                                                    <PriorityBadge
                                                        priority={req.priority}
                                                    />
                                                </div>
                                                <div className="truncate text-muted-foreground">
                                                    {req.service?.name} —{' '}
                                                    {req.purpose}
                                                </div>
                                            </div>
                                            <RequestStatusBadge
                                                status={req.status}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
