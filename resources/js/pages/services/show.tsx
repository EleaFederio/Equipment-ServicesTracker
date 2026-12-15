import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    CheckCircle2,
    ClipboardPlus,
    Image as ImageIcon,
    MapPin,
    MessageSquarePlus,
    User as UserIcon,
    Wrench,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import { store as storeFeedback } from '@/routes/feedback';
import { store as storeRequest } from '@/routes/requests';
import {
    store as storeSchedule,
    update as updateSchedule,
} from '@/routes/schedules';
import {
    index as servicesIndex,
    show as servicesShow,
    status as updateServiceStatus,
} from '@/routes/services';
import type { Service, ServiceStatus, ServiceType } from '@/types';

type AssignableUser = {
    id: number;
    name: string;
    rank?: string | null;
    unit?: string | null;
};

export default function ServiceShow({
    service,
    options,
    assignableUsers,
}: {
    service: Service;
    options: { types: ServiceType[]; statuses: ServiceStatus[] };
    assignableUsers: AssignableUser[];
}) {
    const [activeTab, setActiveTab] = useState<
        'usage' | 'schedules' | 'logs' | 'feedback'
    >('usage');
    const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
    const [requestModalOpen, setRequestModalOpen] = useState(false);
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

    const statusForm = useForm({
        status: service.status,
        notes: '',
    });

    const scheduleForm = useForm({
        service_id: service.id,
        schedule_type: 'dispatch',
        title: '',
        status: 'scheduled',
        start_at: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
        end_at: new Date(Date.now() + 6 * 3600 * 1000)
            .toISOString()
            .slice(0, 16),
        assigned_to_user_id: '',
        assigned_to_name: '',
        notes: '',
    });

    const requestForm = useForm({
        service_id: service.id,
        purpose: '',
        priority: 'normal',
        requested_start_at: new Date(Date.now() + 3600 * 1000)
            .toISOString()
            .slice(0, 16),
        requested_end_at: new Date(Date.now() + 5 * 3600 * 1000)
            .toISOString()
            .slice(0, 16),
        documentation_notes: '',
    });

    const feedbackForm = useForm({
        service_id: service.id,
        kind: 'feedback',
        severity: 'low',
        rating: '5',
        subject: '',
        message: '',
    });

    const handleStatusChange = (e: FormEvent) => {
        e.preventDefault();
        statusForm.patch(updateServiceStatus(service.id).url, {
            preserveScroll: true,
            onSuccess: () => statusForm.setData('notes', ''),
        });
    };

    const handleScheduleSubmit = (e: FormEvent) => {
        e.preventDefault();
        scheduleForm.post(storeSchedule().url, {
            onSuccess: () => {
                setScheduleModalOpen(false);
                scheduleForm.reset('title', 'assigned_to_name', 'notes');
            },
        });
    };

    const handleRequestSubmit = (e: FormEvent) => {
        e.preventDefault();
        requestForm.post(storeRequest().url, {
            onSuccess: () => {
                setRequestModalOpen(false);
                requestForm.reset('purpose', 'documentation_notes');
            },
        });
    };

    const handleFeedbackSubmit = (e: FormEvent) => {
        e.preventDefault();
        feedbackForm.post(storeFeedback().url, {
            onSuccess: () => {
                setFeedbackModalOpen(false);
                feedbackForm.reset('subject', 'message');
            },
        });
    };

    const markScheduleStatus = (scheduleId: number, status: string) => {
        router.patch(
            updateSchedule(scheduleId).url,
            { status },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={service.name} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={servicesIndex()}>
                                <ArrowLeft className="mr-1.5 size-4" />
                                Back to Services
                            </Link>
                        </Button>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant="outline"
                                    className="font-mono text-xs"
                                >
                                    {service.code}
                                </Badge>
                                <ServiceTypeBadge type={service.type} />
                                <ServiceStatusBadge status={service.status} />
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight">
                                {service.name}
                            </h1>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {service.can_manage && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setFeedbackModalOpen(true)}
                            >
                                <MessageSquarePlus className="mr-1.5 size-4" />
                                Feedback / Issue
                            </Button>
                        )}
                        {service.status !== 'Decommissioned' &&
                            service.status !== 'Lost' && (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setRequestModalOpen(true)}
                                >
                                    <ClipboardPlus className="mr-1.5 size-4" />
                                    Request Service
                                </Button>
                            )}
                        {service.can_manage && (
                            <Button
                                size="sm"
                                onClick={() => setScheduleModalOpen(true)}
                            >
                                <CalendarClock className="mr-1.5 size-4" />
                                Schedule Dispatch / Maintenance
                            </Button>
                        )}
                    </div>
                </div>

                {/* Top Summary */}
                <div className="grid gap-6 lg:grid-cols-12">
                    <Card className="overflow-hidden lg:col-span-5">
                        <div className="aspect-[16/10] w-full bg-muted">
                            {service.picture_url ? (
                                <img
                                    src={service.picture_url}
                                    alt={service.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground/60">
                                    <ImageIcon className="size-10" />
                                    <span className="text-xs">
                                        No Picture Uploaded
                                    </span>
                                </div>
                            )}
                        </div>
                        <CardContent className="space-y-3 pt-4 text-sm">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                    <div className="text-muted-foreground">
                                        Location
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-1 font-medium">
                                        <MapPin className="size-3.5 text-muted-foreground" />
                                        {service.location}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Serial / Hull ID
                                    </div>
                                    <div className="mt-0.5 font-mono font-medium">
                                        {service.serial_number || 'N/A'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Assigned Custodian
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-1 font-medium">
                                        <UserIcon className="size-3.5 text-muted-foreground" />
                                        {service.owner?.rank
                                            ? `${service.owner.rank} `
                                            : ''}
                                        {service.owner?.name}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Date Added / Updated
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {new Date(
                                            service.created_at,
                                        ).toLocaleDateString()}{' '}
                                        ·{' '}
                                        {new Date(
                                            service.updated_at,
                                        ).toLocaleDateString()}
                                    </div>
                                </div>
                            </div>
                            <div className="border-t pt-3">
                                <div className="text-xs font-medium text-muted-foreground">
                                    Description
                                </div>
                                <p className="mt-1 text-sm leading-relaxed">
                                    {service.description ||
                                        'No detailed description recorded.'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-6 lg:col-span-7">
                        {service.can_manage && (
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        Live Status Control
                                    </CardTitle>
                                    <CardDescription>
                                        Changing status logs an audit entry and
                                        triggers real-time alerts.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={handleStatusChange}
                                        className="grid gap-3 sm:grid-cols-12"
                                    >
                                        <div className="sm:col-span-4">
                                            <Select
                                                value={statusForm.data.status}
                                                onValueChange={(v) =>
                                                    statusForm.setData(
                                                        'status',
                                                        v as ServiceStatus,
                                                    )
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {options.statuses.map(
                                                        (s) => (
                                                            <SelectItem
                                                                key={s}
                                                                value={s}
                                                            >
                                                                {s}
                                                            </SelectItem>
                                                        ),
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="sm:col-span-5">
                                            <Input
                                                value={statusForm.data.notes}
                                                onChange={(e) =>
                                                    statusForm.setData(
                                                        'notes',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Reason / status notes..."
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <Button
                                                type="submit"
                                                className="w-full"
                                                disabled={statusForm.processing}
                                            >
                                                Update Status
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        )}

                        {/* History Tabs */}
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        size="sm"
                                        variant={
                                            activeTab === 'usage'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => setActiveTab('usage')}
                                    >
                                        Borrow & Usage (
                                        {service.requests?.length ?? 0})
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={
                                            activeTab === 'schedules'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() =>
                                            setActiveTab('schedules')
                                        }
                                    >
                                        Dispatch & Maint (
                                        {service.schedules?.length ?? 0})
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={
                                            activeTab === 'logs'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => setActiveTab('logs')}
                                    >
                                        Status Logs (
                                        {service.status_logs?.length ?? 0})
                                    </Button>
                                    {service.can_manage && (
                                        <Button
                                            size="sm"
                                            variant={
                                                activeTab === 'feedback'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            onClick={() =>
                                                setActiveTab('feedback')
                                            }
                                        >
                                            Feedback & Issues (
                                            {service.feedbacks?.length ?? 0})
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {activeTab === 'usage' && (
                                    <div className="space-y-3">
                                        {!service.requests?.length ? (
                                            <p className="py-6 text-center text-sm text-muted-foreground">
                                                No borrow or client request
                                                history yet.
                                            </p>
                                        ) : (
                                            service.requests.map((req) => (
                                                <div
                                                    key={req.id}
                                                    className="rounded-lg border p-3 text-xs"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-semibold">
                                                                {
                                                                    req.request_number
                                                                }
                                                            </span>
                                                            <RequestStatusBadge
                                                                status={
                                                                    req.status
                                                                }
                                                            />
                                                            <PriorityBadge
                                                                priority={
                                                                    req.priority
                                                                }
                                                            />
                                                        </div>
                                                        <span className="text-muted-foreground">
                                                            {new Date(
                                                                req.requested_start_at,
                                                            ).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1.5 font-medium">
                                                        Borrower:{' '}
                                                        {req.client?.rank
                                                            ? `${req.client.rank} `
                                                            : ''}
                                                        {req.client?.name}{' '}
                                                        {req.client?.unit
                                                            ? `(${req.client.unit})`
                                                            : ''}
                                                    </div>
                                                    <div className="mt-1 text-muted-foreground">
                                                        Purpose: {req.purpose}
                                                    </div>
                                                    <div className="mt-1.5 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                                                        <span>
                                                            Dispatched:{' '}
                                                            {req.dispatched_at
                                                                ? new Date(
                                                                      req.dispatched_at,
                                                                  ).toLocaleString()
                                                                : 'Pending'}
                                                        </span>
                                                        <span>
                                                            Returned:{' '}
                                                            {req.returned_at
                                                                ? new Date(
                                                                      req.returned_at,
                                                                  ).toLocaleString()
                                                                : 'Not yet returned'}
                                                        </span>
                                                        {req.return_condition && (
                                                            <span>
                                                                Condition:{' '}
                                                                {
                                                                    req.return_condition
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}

                                {activeTab === 'schedules' && (
                                    <div className="space-y-3">
                                        {!service.schedules?.length ? (
                                            <p className="py-6 text-center text-sm text-muted-foreground">
                                                No dispatch or maintenance
                                                schedules.
                                            </p>
                                        ) : (
                                            service.schedules.map((sch) => (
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
                                                            <div>
                                                                Assigned:{' '}
                                                                {
                                                                    sch.assigned_to_name
                                                                }
                                                                {sch.returned_at &&
                                                                    ` · Returned ${new Date(sch.returned_at).toLocaleString()}`}
                                                            </div>
                                                        )}
                                                    </div>
                                                    {service.can_manage &&
                                                        sch.status !==
                                                            'completed' && (
                                                            <div className="flex gap-1.5">
                                                                {sch.status ===
                                                                    'scheduled' && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={() =>
                                                                            markScheduleStatus(
                                                                                sch.id,
                                                                                'in_progress',
                                                                            )
                                                                        }
                                                                    >
                                                                        Start
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    onClick={() =>
                                                                        markScheduleStatus(
                                                                            sch.id,
                                                                            'completed',
                                                                        )
                                                                    }
                                                                >
                                                                    <CheckCircle2 className="mr-1 size-3.5" />
                                                                    Complete
                                                                </Button>
                                                            </div>
                                                        )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}

                                {activeTab === 'logs' && (
                                    <div className="space-y-2.5">
                                        {!service.status_logs?.length ? (
                                            <p className="py-6 text-center text-sm text-muted-foreground">
                                                No status history recorded.
                                            </p>
                                        ) : (
                                            service.status_logs.map((log) => (
                                                <div
                                                    key={log.id}
                                                    className="flex items-start justify-between gap-2 rounded-lg border p-2.5 text-xs"
                                                >
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-muted-foreground">
                                                                {log.previous_status ??
                                                                    'Initial'}{' '}
                                                                →
                                                            </span>
                                                            <ServiceStatusBadge
                                                                status={
                                                                    log.new_status
                                                                }
                                                            />
                                                        </div>
                                                        {log.notes && (
                                                            <p className="mt-1 text-muted-foreground">
                                                                {log.notes}
                                                            </p>
                                                        )}
                                                        <div className="mt-1 text-[11px] text-muted-foreground">
                                                            By{' '}
                                                            {log.user?.name ??
                                                                'External Telemetry'}
                                                        </div>
                                                    </div>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {new Date(
                                                            log.created_at,
                                                        ).toLocaleString()}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}

                                {service.can_manage &&
                                    activeTab === 'feedback' && (
                                        <div className="space-y-3">
                                            {!service.feedbacks?.length ? (
                                                <p className="py-6 text-center text-sm text-muted-foreground">
                                                    No feedback or issues
                                                    reported for this service.
                                                </p>
                                            ) : (
                                                service.feedbacks.map((fb) => (
                                                    <div
                                                        key={fb.id}
                                                        className="rounded-lg border p-3 text-xs"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <Badge
                                                                    variant={
                                                                        fb.kind ===
                                                                        'issue'
                                                                            ? 'destructive'
                                                                            : 'secondary'
                                                                    }
                                                                    className="capitalize"
                                                                >
                                                                    {fb.kind}
                                                                </Badge>
                                                                <span className="font-semibold">
                                                                    {fb.subject}
                                                                </span>
                                                            </div>
                                                            <Badge
                                                                variant="outline"
                                                                className="capitalize"
                                                            >
                                                                {fb.status.replaceAll(
                                                                    '_',
                                                                    ' ',
                                                                )}
                                                            </Badge>
                                                        </div>
                                                        <p className="mt-1.5 text-muted-foreground">
                                                            {fb.message}
                                                        </p>
                                                        <div className="mt-1 text-[11px] text-muted-foreground">
                                                            Submitted by{' '}
                                                            {fb.user?.name} ·{' '}
                                                            {new Date(
                                                                fb.created_at,
                                                            ).toLocaleDateString()}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Schedule Modal */}
            <Dialog
                open={service.can_manage && scheduleModalOpen}
                onOpenChange={setScheduleModalOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Schedule Dispatch / Maintenance
                        </DialogTitle>
                        <DialogDescription>
                            Schedule operational deployment or maintenance for{' '}
                            {service.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleScheduleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Schedule Type</Label>
                                <Select
                                    value={scheduleForm.data.schedule_type}
                                    onValueChange={(v) =>
                                        scheduleForm.setData('schedule_type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="dispatch">
                                            Dispatch / Borrow
                                        </SelectItem>
                                        <SelectItem value="maintenance">
                                            Maintenance
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Initial State</Label>
                                <Select
                                    value={scheduleForm.data.status}
                                    onValueChange={(v) =>
                                        scheduleForm.setData('status', v)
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
                                            Start Immediately
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="sch-title">Title</Label>
                            <Input
                                id="sch-title"
                                value={scheduleForm.data.title}
                                onChange={(e) =>
                                    scheduleForm.setData(
                                        'title',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. 500-mile PMCS / Sector Patrol"
                                required
                            />
                            <InputError message={scheduleForm.errors.title} />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="sch-start">Start</Label>
                                <Input
                                    id="sch-start"
                                    type="datetime-local"
                                    value={scheduleForm.data.start_at}
                                    onChange={(e) =>
                                        scheduleForm.setData(
                                            'start_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="sch-end">End</Label>
                                <Input
                                    id="sch-end"
                                    type="datetime-local"
                                    value={scheduleForm.data.end_at}
                                    onChange={(e) =>
                                        scheduleForm.setData(
                                            'end_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        {assignableUsers.length > 0 && (
                            <div className="grid gap-2">
                                <Label>Assign Personnel / Borrower</Label>
                                <Select
                                    value={
                                        scheduleForm.data.assigned_to_user_id ||
                                        'none'
                                    }
                                    onValueChange={(v) =>
                                        scheduleForm.setData(
                                            'assigned_to_user_id',
                                            v === 'none' ? '' : v,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Optional user" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Unassigned / External
                                        </SelectItem>
                                        {assignableUsers.map((u) => (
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
                        )}

                        <div className="grid gap-2">
                            <Label htmlFor="sch-assignee">
                                Or Unit / Crew Name
                            </Label>
                            <Input
                                id="sch-assignee"
                                value={scheduleForm.data.assigned_to_name}
                                onChange={(e) =>
                                    scheduleForm.setData(
                                        'assigned_to_name',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. Alpha Platoon / Ordnance Team"
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setScheduleModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={scheduleForm.processing}
                            >
                                Save Schedule
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Request Modal */}
            <Dialog open={requestModalOpen} onOpenChange={setRequestModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Request {service.name}</DialogTitle>
                        <DialogDescription>
                            Submit a service request for approval and real-time
                            tracking.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRequestSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="show-req-purpose">Purpose</Label>
                            <Input
                                id="show-req-purpose"
                                value={requestForm.data.purpose}
                                onChange={(e) =>
                                    requestForm.setData(
                                        'purpose',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Priority</Label>
                            <Select
                                value={requestForm.data.priority}
                                onValueChange={(v) =>
                                    requestForm.setData('priority', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="normal">
                                        Normal
                                    </SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="urgent">
                                        Urgent
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="show-req-start">Start</Label>
                                <Input
                                    id="show-req-start"
                                    type="datetime-local"
                                    value={requestForm.data.requested_start_at}
                                    onChange={(e) =>
                                        requestForm.setData(
                                            'requested_start_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="show-req-end">End</Label>
                                <Input
                                    id="show-req-end"
                                    type="datetime-local"
                                    value={requestForm.data.requested_end_at}
                                    onChange={(e) =>
                                        requestForm.setData(
                                            'requested_end_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRequestModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={requestForm.processing}
                            >
                                Submit Request
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Feedback / Issue Modal */}
            <Dialog
                open={service.can_manage && feedbackModalOpen}
                onOpenChange={setFeedbackModalOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Feedback & Issue Report — {service.name}
                        </DialogTitle>
                        <DialogDescription>
                            Rate service performance or report
                            mechanical/operational issues.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Entry Type</Label>
                                <Select
                                    value={feedbackForm.data.kind}
                                    onValueChange={(v) =>
                                        feedbackForm.setData('kind', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="feedback">
                                            Feedback
                                        </SelectItem>
                                        <SelectItem value="issue">
                                            Issue Report
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {feedbackForm.data.kind === 'issue' ? (
                                <div className="grid gap-2">
                                    <Label>Severity</Label>
                                    <Select
                                        value={feedbackForm.data.severity}
                                        onValueChange={(v) =>
                                            feedbackForm.setData('severity', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="low">
                                                Low
                                            </SelectItem>
                                            <SelectItem value="medium">
                                                Medium
                                            </SelectItem>
                                            <SelectItem value="high">
                                                High
                                            </SelectItem>
                                            <SelectItem value="critical">
                                                Critical
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            ) : (
                                <div className="grid gap-2">
                                    <Label>Rating (1-5)</Label>
                                    <Select
                                        value={feedbackForm.data.rating}
                                        onValueChange={(v) =>
                                            feedbackForm.setData('rating', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="5">
                                                5 - Excellent
                                            </SelectItem>
                                            <SelectItem value="4">
                                                4 - Good
                                            </SelectItem>
                                            <SelectItem value="3">
                                                3 - Satisfactory
                                            </SelectItem>
                                            <SelectItem value="2">
                                                2 - Needs Attention
                                            </SelectItem>
                                            <SelectItem value="1">
                                                1 - Poor
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="fb-subject">Subject</Label>
                            <Input
                                id="fb-subject"
                                value={feedbackForm.data.subject}
                                onChange={(e) =>
                                    feedbackForm.setData(
                                        'subject',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="fb-message">Details</Label>
                            <textarea
                                id="fb-message"
                                rows={3}
                                value={feedbackForm.data.message}
                                onChange={(e) =>
                                    feedbackForm.setData(
                                        'message',
                                        e.target.value,
                                    )
                                }
                                required
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFeedbackModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={feedbackForm.processing}
                            >
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

ServiceShow.layout = {
    breadcrumbs: [
        {
            title: 'Services',
            href: servicesIndex(),
        },
        {
            title: 'Service Details',
            href: '#',
        },
    ],
};
