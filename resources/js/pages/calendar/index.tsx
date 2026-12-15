import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Plus,
    Trash2,
    Wrench,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { RequestStatusBadge } from '@/components/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as calendarIndex } from '@/routes/calendar';
import {
    destroy as destroySchedule,
    store as storeSchedule,
    update as updateSchedule,
} from '@/routes/schedules';
import { show as servicesShow } from '@/routes/services';
import type { ServiceRequestItem, ServiceSchedule } from '@/types';

type SimpleService = {
    id: number;
    code: string;
    name: string;
    type: string;
    status: string;
    location: string;
    can_manage: boolean;
};

type SimpleUser = {
    id: number;
    name: string;
    rank?: string | null;
    unit?: string | null;
};

type CalendarEvent = {
    id: string;
    kind: 'dispatch' | 'maintenance' | 'request';
    title: string;
    serviceName: string;
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
    status: string;
};

export default function CalendarPage({
    isAdmin,
    month,
    monthLabel,
    schedules,
    approvedRequests,
    services,
    users,
    filters,
}: {
    isAdmin: boolean;
    month: string;
    monthLabel: string;
    schedules: ServiceSchedule[];
    approvedRequests: ServiceRequestItem[];
    services: SimpleService[];
    users: SimpleUser[];
    filters: { type: string; service_id: string };
}) {
    const manageableServices = services.filter((s) => s.can_manage);
    const [createOpen, setCreateOpen] = useState(false);

    const form = useForm({
        service_id: manageableServices[0]
            ? String(manageableServices[0].id)
            : '',
        schedule_type: 'dispatch',
        title: '',
        status: 'scheduled',
        start_at: `${month}-01T08:00`,
        end_at: `${month}-01T17:00`,
        assigned_to_user_id: '',
        assigned_to_name: '',
        notes: '',
    });

    const navigateMonth = (delta: number) => {
        const [y, m] = month.split('-').map(Number);
        const dt = new Date(y, m - 1 + delta, 1);
        const nextMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        router.get(calendarIndex().url, {
            month: nextMonth,
            type: filters.type !== 'all' ? filters.type : undefined,
            service_id:
                filters.service_id !== 'all' ? filters.service_id : undefined,
        });
    };

    const applyFilter = (patch: Partial<typeof filters>) => {
        const next = { ...filters, ...patch };
        router.get(
            calendarIndex().url,
            {
                month,
                type: next.type !== 'all' ? next.type : undefined,
                service_id:
                    next.service_id !== 'all' ? next.service_id : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const calendarDays = useMemo(() => {
        const [y, m] = month.split('-').map(Number);
        const firstDay = new Date(y, m - 1, 1);
        const startOffset = firstDay.getDay(); // 0=Sun
        const startDate = new Date(y, m - 1, 1 - startOffset);

        const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] =
            [];
        for (let i = 0; i < 42; i++) {
            const d = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate() + i,
            );
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            cells.push({
                dateStr,
                dayNum: d.getDate(),
                inMonth: d.getMonth() === m - 1,
            });
        }
        return cells;
    }, [month]);

    const events: CalendarEvent[] = useMemo(() => {
        const list: CalendarEvent[] = [];
        for (const sch of schedules) {
            list.push({
                id: `sch-${sch.id}`,
                kind: sch.schedule_type,
                title: sch.title,
                serviceName: sch.service?.name ?? '',
                startDate: sch.start_at.slice(0, 10),
                endDate: sch.end_at.slice(0, 10),
                status: sch.status,
            });
        }
        for (const req of approvedRequests) {
            list.push({
                id: `req-${req.id}`,
                kind: 'request',
                title: `${req.request_number}: ${req.purpose}`,
                serviceName: req.service?.name ?? '',
                startDate: req.requested_start_at.slice(0, 10),
                endDate: req.requested_end_at.slice(0, 10),
                status: req.status,
            });
        }
        return list;
    }, [schedules, approvedRequests]);

    const openCreateForDate = (dateStr: string) => {
        if (manageableServices.length === 0) return;
        form.setData({
            ...form.data,
            start_at: `${dateStr}T08:00`,
            end_at: `${dateStr}T17:00`,
        });
        setCreateOpen(true);
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post(storeSchedule().url, {
            onSuccess: () => {
                setCreateOpen(false);
                form.reset('title', 'assigned_to_name', 'notes');
            },
        });
    };

    const markStatus = (scheduleId: number, status: string) => {
        router.patch(
            updateSchedule(scheduleId).url,
            { status },
            { preserveScroll: true },
        );
    };

    const removeSchedule = (scheduleId: number) => {
        router.delete(destroySchedule(scheduleId).url, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Calendar" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {isAdmin
                                ? 'Availability, Dispatch & Maintenance Calendar'
                                : 'Service Availability Calendar'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? 'Schedule dispatches and maintenance windows and track real-time asset availability.'
                                : 'View service availability, scheduled activity, and your approved requests.'}
                        </p>
                    </div>
                    {manageableServices.length > 0 && (
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-1.5 size-4" />
                            Schedule Dispatch / Maintenance
                        </Button>
                    )}
                </div>

                {/* Controls */}
                <Card>
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => navigateMonth(-1)}
                                aria-label="Previous month"
                            >
                                <ChevronLeft className="size-4" />
                            </Button>
                            <div className="min-w-36 text-center text-base font-semibold">
                                {monthLabel}
                            </div>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => navigateMonth(1)}
                                aria-label="Next month"
                            >
                                <ChevronRight className="size-4" />
                            </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="w-40">
                                <Select
                                    value={filters.type}
                                    onValueChange={(v) =>
                                        applyFilter({ type: v })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Types
                                        </SelectItem>
                                        <SelectItem value="dispatch">
                                            Dispatch
                                        </SelectItem>
                                        <SelectItem value="maintenance">
                                            Maintenance
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="w-56">
                                <Select
                                    value={filters.service_id}
                                    onValueChange={(v) =>
                                        applyFilter({ service_id: v })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Services" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Services
                                        </SelectItem>
                                        {services.map((s) => (
                                            <SelectItem
                                                key={s.id}
                                                value={String(s.id)}
                                            >
                                                [{s.code}] {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-sky-500" />
                        Dispatch
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-amber-500" />
                        Maintenance
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-emerald-500" />
                        Approved / Active Client Request
                    </span>
                    <span className="ml-auto">
                        Tip: Click any day cell to schedule on that date.
                    </span>
                </div>

                {/* Month Grid */}
                <Card className="overflow-hidden">
                    <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-semibold text-muted-foreground">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                            (d) => (
                                <div key={d} className="py-2">
                                    {d}
                                </div>
                            ),
                        )}
                    </div>
                    <div className="grid grid-cols-7 divide-x divide-y">
                        {calendarDays.map((cell) => {
                            const dayEvents = events.filter(
                                (ev) =>
                                    cell.dateStr >= ev.startDate &&
                                    cell.dateStr <= ev.endDate,
                            );
                            return (
                                <div
                                    key={cell.dateStr}
                                    onClick={() =>
                                        openCreateForDate(cell.dateStr)
                                    }
                                    className={`min-h-24 cursor-pointer p-1.5 transition-colors hover:bg-muted/30 ${cell.inMonth ? 'bg-background' : 'bg-muted/20 text-muted-foreground'}`}
                                >
                                    <div className="mb-1 text-right text-xs font-medium">
                                        {cell.dayNum}
                                    </div>
                                    <div className="space-y-1">
                                        {dayEvents.slice(0, 3).map((ev) => (
                                            <div
                                                key={ev.id}
                                                className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                                    ev.kind === 'maintenance'
                                                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                        : ev.kind === 'request'
                                                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                                          : 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
                                                }`}
                                                title={`${ev.serviceName}: ${ev.title}`}
                                            >
                                                {ev.serviceName
                                                    ? `${ev.serviceName}: `
                                                    : ''}
                                                {ev.title}
                                            </div>
                                        ))}
                                        {dayEvents.length > 3 && (
                                            <div className="text-[10px] text-muted-foreground">
                                                +{dayEvents.length - 3} more
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>

                {/* Schedule Agenda */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Scheduled Dispatches & Maintenance
                            </CardTitle>
                            <CardDescription>
                                Manage operational status and return completion
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {schedules.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No schedules in this month.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {schedules.map((sch) => (
                                        <div
                                            key={sch.id}
                                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-xs"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    {sch.schedule_type ===
                                                    'maintenance' ? (
                                                        <Wrench className="size-3.5 text-amber-500" />
                                                    ) : (
                                                        <CalendarClock className="size-3.5 text-sky-500" />
                                                    )}
                                                    <span className="font-semibold">
                                                        {sch.title}
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className="capitalize"
                                                    >
                                                        {sch.status.replaceAll(
                                                            '_',
                                                            ' ',
                                                        )}
                                                    </Badge>
                                                </div>
                                                <div>
                                                    {sch.service && (
                                                        <Link
                                                            href={servicesShow(
                                                                sch.service.id,
                                                            )}
                                                            className="font-medium hover:underline"
                                                        >
                                                            {sch.service.name} (
                                                            {sch.service.code})
                                                        </Link>
                                                    )}
                                                </div>
                                                <div className="text-muted-foreground">
                                                    {new Date(
                                                        sch.start_at,
                                                    ).toLocaleString()}{' '}
                                                    →{' '}
                                                    {new Date(
                                                        sch.end_at,
                                                    ).toLocaleString()}
                                                </div>
                                                {sch.assigned_to_name && (
                                                    <div className="text-muted-foreground">
                                                        Assigned:{' '}
                                                        {sch.assigned_to_name}
                                                    </div>
                                                )}
                                            </div>

                                            {sch.can_manage && (
                                                <div className="flex items-center gap-1.5">
                                                    {sch.status ===
                                                        'scheduled' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                markStatus(
                                                                    sch.id,
                                                                    'in_progress',
                                                                )
                                                            }
                                                        >
                                                            Start
                                                        </Button>
                                                    )}
                                                    {sch.status !==
                                                        'completed' &&
                                                        sch.status !==
                                                            'cancelled' && (
                                                            <Button
                                                                size="sm"
                                                                variant="secondary"
                                                                onClick={() =>
                                                                    markStatus(
                                                                        sch.id,
                                                                        'completed',
                                                                    )
                                                                }
                                                            >
                                                                <CheckCircle2 className="mr-1 size-3.5" />
                                                                Complete
                                                            </Button>
                                                        )}
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-8 text-destructive"
                                                        onClick={() =>
                                                            removeSchedule(
                                                                sch.id,
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Approved & Active Client Reservations
                            </CardTitle>
                            <CardDescription>
                                Service requests occupying asset availability
                                this month
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {approvedRequests.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No approved client reservations this month.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {approvedRequests.map((req) => (
                                        <div
                                            key={req.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border p-3 text-xs"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-semibold">
                                                        {req.request_number}
                                                    </span>
                                                    <RequestStatusBadge
                                                        status={req.status}
                                                    />
                                                </div>
                                                <div className="font-medium">
                                                    {req.service?.name} —{' '}
                                                    {req.purpose}
                                                </div>
                                                <div className="text-muted-foreground">
                                                    Borrower: {req.client?.name}{' '}
                                                    ·{' '}
                                                    {new Date(
                                                        req.requested_start_at,
                                                    ).toLocaleDateString()}{' '}
                                                    to{' '}
                                                    {new Date(
                                                        req.requested_end_at,
                                                    ).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Schedule Modal */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Schedule Dispatch / Maintenance
                        </DialogTitle>
                        <DialogDescription>
                            Reserve a service for dispatch or schedule
                            preventive/corrective maintenance.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label>Service</Label>
                            <Select
                                value={form.data.service_id}
                                onValueChange={(v) =>
                                    form.setData('service_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {manageableServices.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            [{s.code}] {s.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.service_id} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Schedule Type</Label>
                                <Select
                                    value={form.data.schedule_type}
                                    onValueChange={(v) =>
                                        form.setData('schedule_type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="dispatch">
                                            Dispatch
                                        </SelectItem>
                                        <SelectItem value="maintenance">
                                            Maintenance
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>State</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(v) =>
                                        form.setData('status', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="scheduled">
                                            Scheduled
                                        </SelectItem>
                                        <SelectItem value="in_progress">
                                            In Progress Now
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="cal-title">Title</Label>
                            <Input
                                id="cal-title"
                                value={form.data.title}
                                onChange={(e) =>
                                    form.setData('title', e.target.value)
                                }
                                required
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="cal-start">Start</Label>
                                <Input
                                    id="cal-start"
                                    type="datetime-local"
                                    value={form.data.start_at}
                                    onChange={(e) =>
                                        form.setData('start_at', e.target.value)
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cal-end">End</Label>
                                <Input
                                    id="cal-end"
                                    type="datetime-local"
                                    value={form.data.end_at}
                                    onChange={(e) =>
                                        form.setData('end_at', e.target.value)
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label>Assign User (Optional)</Label>
                            <Select
                                value={form.data.assigned_to_user_id || 'none'}
                                onValueChange={(v) =>
                                    form.setData(
                                        'assigned_to_user_id',
                                        v === 'none' ? '' : v,
                                    )
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        Unassigned / External Crew
                                    </SelectItem>
                                    {users.map((u) => (
                                        <SelectItem
                                            key={u.id}
                                            value={String(u.id)}
                                        >
                                            {u.rank ? `${u.rank} ` : ''}
                                            {u.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="cal-assignee">
                                Crew / Unit Name
                            </Label>
                            <Input
                                id="cal-assignee"
                                value={form.data.assigned_to_name}
                                onChange={(e) =>
                                    form.setData(
                                        'assigned_to_name',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                Create Schedule
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

CalendarPage.layout = {
    breadcrumbs: [
        {
            title: 'Calendar',
            href: calendarIndex(),
        },
    ],
};
