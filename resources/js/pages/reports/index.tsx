import { Head, Link, router } from '@inertiajs/react';
import {
    BarChart3,
    Download,
    FileSpreadsheet,
    FileText,
    Star,
} from 'lucide-react';
import { useState } from 'react';
import {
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    index as reportsIndex,
} from '@/routes/reports';
import { csv as exportCsv, pdf as exportPdf } from '@/routes/reports/export';
import { show as servicesShow } from '@/routes/services';
import type {
    Service,
    ServiceRequestItem,
    ServiceSchedule,
    ServiceStatusLog,
} from '@/types';

export default function ReportsIndex({
    filters,
    options,
    metrics,
    services,
    usageHistory,
    maintenanceHistory,
    statusHistory,
}: {
    filters: {
        type: string;
        status: string;
        location: string;
        from: string;
        to: string;
    };
    options: { types: string[]; statuses: string[]; locations: string[] };
    metrics: {
        totalServices: number;
        availabilityRate: number;
        totalRequests: number;
        returnComplianceRate: number;
        maintenanceCount: number;
        averageRating: number | null;
    };
    services: Service[];
    usageHistory: ServiceRequestItem[];
    maintenanceHistory: ServiceSchedule[];
    statusHistory: ServiceStatusLog[];
}) {
    const [tab, setTab] = useState<'services' | 'usage' | 'maintenance' | 'logs'>('services');
    const [fromDate, setFromDate] = useState(filters.from);
    const [toDate, setToDate] = useState(filters.to);

    const buildQuery = (patch: Partial<typeof filters> = {}) => {
        const next = {
            ...filters,
            from: fromDate,
            to: toDate,
            ...patch,
        };

        return {
            type: next.type !== 'all' ? next.type : undefined,
            status: next.status !== 'all' ? next.status : undefined,
            location: next.location !== 'all' ? next.location : undefined,
            from: next.from || undefined,
            to: next.to || undefined,
        };
    };

    const applyFilter = (patch: Partial<typeof filters>) => {
        router.get(reportsIndex().url, buildQuery(patch), {
            preserveState: true,
            replace: true,
        });
    };

    const csvHref = exportCsv.url({ query: buildQuery() });
    const pdfHref = exportPdf.url({ query: buildQuery() });

    return (
        <>
            <Head title="Reports & Analytics" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Historical Data Analysis & Reports
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Service usage, maintenance history, borrow/return compliance, and performance metrics.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" asChild>
                            <a href={csvHref}>
                                <FileSpreadsheet className="mr-1.5 size-4" />
                                Export CSV
                            </a>
                        </Button>
                        <Button asChild>
                            <a href={pdfHref}>
                                <Download className="mr-1.5 size-4" />
                                Export PDF
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-6">
                        <div className="grid gap-1.5">
                            <Label className="text-xs">Type</Label>
                            <Select
                                value={filters.type}
                                onValueChange={(v) => applyFilter({ type: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Types
                                    </SelectItem>
                                    {options.types.map((t) => (
                                        <SelectItem key={t} value={t}>
                                            {t}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-1.5">
                            <Label className="text-xs">Status</Label>
                            <Select
                                value={filters.status}
                                onValueChange={(v) => applyFilter({ status: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Statuses
                                    </SelectItem>
                                    {options.statuses.map((s) => (
                                        <SelectItem key={s} value={s}>
                                            {s}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-1.5">
                            <Label className="text-xs">Location</Label>
                            <Select
                                value={filters.location}
                                onValueChange={(v) =>
                                    applyFilter({ location: v })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Locations
                                    </SelectItem>
                                    {options.locations.map((loc) => (
                                        <SelectItem key={loc} value={loc}>
                                            {loc}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-1.5">
                            <Label className="text-xs">From Date</Label>
                            <Input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label className="text-xs">To Date</Label>
                            <Input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                            />
                        </div>

                        <div className="flex items-end">
                            <Button
                                type="button"
                                variant="secondary"
                                className="w-full"
                                onClick={() => applyFilter({})}
                            >
                                Apply Range
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Metrics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Availability / Readiness
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {metrics.availabilityRate}%
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Across {metrics.totalServices} filtered services
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Service Requests
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {metrics.totalRequests}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {metrics.returnComplianceRate}% return/completion rate
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Maintenance Events
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {metrics.maintenanceCount}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Scheduled & completed inspections
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Client Feedback Score
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-1.5 text-2xl font-bold">
                                <Star className="size-5 fill-amber-500 text-amber-500" />
                                {metrics.averageRating ?? 'N/A'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Average rating out of 5.0
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Report Tables */}
                <Card>
                    <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <BarChart3 className="size-4" />
                                    Detailed Report Breakdown
                                </CardTitle>
                                <CardDescription>
                                    Switch views for inventory, usage, maintenance, or status audit history
                                </CardDescription>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    size="sm"
                                    variant={
                                        tab === 'services'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() => setTab('services')}
                                >
                                    Services ({services.length})
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        tab === 'usage' ? 'default' : 'outline'
                                    }
                                    onClick={() => setTab('usage')}
                                >
                                    Usage & Returns ({usageHistory.length})
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        tab === 'maintenance'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() => setTab('maintenance')}
                                >
                                    Maintenance ({maintenanceHistory.length})
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        tab === 'logs' ? 'default' : 'outline'
                                    }
                                    onClick={() => setTab('logs')}
                                >
                                    Status History ({statusHistory.length})
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        {tab === 'services' && (
                            <table className="w-full text-left text-xs">
                                <thead className="border-y bg-muted/40 uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Code</th>
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Location</th>
                                        <th className="px-4 py-3">Requests</th>
                                        <th className="px-4 py-3">Schedules</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {services.map((s) => (
                                        <tr key={s.id}>
                                            <td className="px-4 py-2.5 font-mono font-semibold">
                                                {s.code}
                                            </td>
                                            <td className="px-4 py-2.5 font-medium">
                                                <Link
                                                    href={servicesShow(s.id)}
                                                    className="hover:underline"
                                                >
                                                    {s.name}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <ServiceTypeBadge
                                                    type={s.type}
                                                />
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <ServiceStatusBadge
                                                    status={s.status}
                                                />
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {s.location}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {s.requests_count ?? 0}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {s.schedules_count ?? 0}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        {tab === 'usage' && (
                            <table className="w-full text-left text-xs">
                                <thead className="border-y bg-muted/40 uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Request #</th>
                                        <th className="px-4 py-3">Service</th>
                                        <th className="px-4 py-3">Borrower</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Dispatched</th>
                                        <th className="px-4 py-3">Returned</th>
                                        <th className="px-4 py-3">Condition</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {usageHistory.map((req) => (
                                        <tr key={req.id}>
                                            <td className="px-4 py-2.5 font-mono">
                                                {req.request_number}
                                            </td>
                                            <td className="px-4 py-2.5 font-medium">
                                                {req.service?.name}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {req.client?.name}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <RequestStatusBadge
                                                    status={req.status}
                                                />
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {req.dispatched_at
                                                    ? new Date(
                                                          req.dispatched_at,
                                                      ).toLocaleString()
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {req.returned_at
                                                    ? new Date(
                                                          req.returned_at,
                                                      ).toLocaleString()
                                                    : 'Outstanding'}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {req.return_condition || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        {tab === 'maintenance' && (
                            <table className="w-full text-left text-xs">
                                <thead className="border-y bg-muted/40 uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Service</th>
                                        <th className="px-4 py-3">Title</th>
                                        <th className="px-4 py-3">Crew / Assigned</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Window</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {maintenanceHistory.map((m) => (
                                        <tr key={m.id}>
                                            <td className="px-4 py-2.5 font-medium">
                                                {m.service?.name}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {m.title}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {m.assigned_to_name || '—'}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <Badge
                                                    variant="outline"
                                                    className="capitalize"
                                                >
                                                    {m.status.replaceAll(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {new Date(
                                                    m.start_at,
                                                ).toLocaleDateString()}{' '}
                                                →{' '}
                                                {new Date(
                                                    m.end_at,
                                                ).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        {tab === 'logs' && (
                            <table className="w-full text-left text-xs">
                                <thead className="border-y bg-muted/40 uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Service</th>
                                        <th className="px-4 py-3">From</th>
                                        <th className="px-4 py-3">To</th>
                                        <th className="px-4 py-3">Notes</th>
                                        <th className="px-4 py-3">Timestamp</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {statusHistory.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-2.5 font-medium">
                                                {log.service?.name}
                                            </td>
                                            <td className="px-4 py-2.5 text-muted-foreground">
                                                {log.previous_status ?? 'New'}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <ServiceStatusBadge
                                                    status={log.new_status}
                                                />
                                            </td>
                                            <td className="px-4 py-2.5 text-muted-foreground">
                                                <span className="inline-flex items-center gap-1">
                                                    <FileText className="size-3" />
                                                    {log.notes || '—'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {new Date(
                                                    log.created_at,
                                                ).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Reports',
            href: reportsIndex(),
        },
    ],
};
