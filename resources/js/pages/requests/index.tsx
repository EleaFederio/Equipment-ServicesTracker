import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    ClipboardList,
    FileText,
    MessageSquarePlus,
    Plus,
    RotateCcw,
    Search,
    Truck,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import {
    PriorityBadge,
    RequestStatusBadge,
    ServiceTypeBadge,
} from '@/components/status-badges';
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
import {
    index as requestsIndex,
    status as updateRequestStatus,
    store as storeRequest,
} from '@/routes/requests';
import {
    index as servicesIndex,
    show as servicesShow,
} from '@/routes/services';
import type { ServiceRequestItem } from '@/types';

type AvailableService = {
    id: number;
    code: string;
    name: string;
    type: string;
    status: string;
    location: string;
};

const PROGRESS_STEPS = [
    'pending',
    'approved',
    'dispatched',
    'in_use',
    'returned',
    'completed',
] as const;

export default function ServiceRequestsIndex({
    requests,
    services,
    canCreate,
    filters,
}: {
    requests: ServiceRequestItem[];
    services: AvailableService[];
    canCreate: boolean;
    filters: { status: string; search: string };
}) {
    const [searchText, setSearchText] = useState(filters.search);
    const [createOpen, setCreateOpen] = useState(false);
    const [returnTarget, setReturnTarget] = useState<ServiceRequestItem | null>(
        null,
    );
    const [feedbackTarget, setFeedbackTarget] =
        useState<ServiceRequestItem | null>(null);

    // Real-time progress polling for requests
    useEffect(() => {
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.reload({ only: ['requests'] });
            }
        }, 12000);
        return () => window.clearInterval(timer);
    }, []);

    const createForm = useForm<{
        service_id: string;
        purpose: string;
        priority: string;
        requested_start_at: string;
        requested_end_at: string;
        documentation_notes: string;
        attachment: File | null;
    }>({
        service_id: services[0] ? String(services[0].id) : '',
        purpose: '',
        priority: 'normal',
        requested_start_at: new Date(Date.now() + 3600 * 1000)
            .toISOString()
            .slice(0, 16),
        requested_end_at: new Date(Date.now() + 6 * 3600 * 1000)
            .toISOString()
            .slice(0, 16),
        documentation_notes: '',
        attachment: null,
    });

    const returnForm = useForm({
        status: 'returned',
        return_condition: 'Good - Operational',
        admin_notes: '',
    });

    const feedbackForm = useForm({
        service_id: 0,
        service_request_id: 0,
        kind: 'feedback',
        severity: 'low',
        rating: '5',
        subject: '',
        message: '',
    });

    const applyFilter = (patch: Partial<typeof filters>) => {
        const next = { ...filters, search: searchText, ...patch };
        router.get(
            requestsIndex().url,
            {
                status: next.status !== 'all' ? next.status : undefined,
                search: next.search || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        createForm.post(storeRequest().url, {
            forceFormData: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset(
                    'purpose',
                    'documentation_notes',
                    'attachment',
                );
            },
        });
    };

    const transitionRequest = (id: number, status: string) => {
        router.patch(
            updateRequestStatus(id).url,
            { status },
            { preserveScroll: true },
        );
    };

    const handleReturnSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!returnTarget) return;
        returnForm.patch(updateRequestStatus(returnTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setReturnTarget(null),
        });
    };

    const openFeedbackModal = (req: ServiceRequestItem) => {
        setFeedbackTarget(req);
        feedbackForm.setData({
            service_id: req.service_id,
            service_request_id: req.id,
            kind: 'feedback',
            severity: 'low',
            rating: '5',
            subject: `Feedback on ${req.request_number}`,
            message: '',
        });
    };

    const handleFeedbackSubmit = (e: FormEvent) => {
        e.preventDefault();
        feedbackForm.post(storeFeedback().url, {
            onSuccess: () => setFeedbackTarget(null),
        });
    };

    return (
        <>
            <Head title="Service Requests & Usage Tracking" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {canCreate
                                ? 'Service Requests & Borrow Tracking'
                                : 'My Service Requests'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {canCreate
                                ? 'Review and process client requests, monitor service usage, and track progress in real time.'
                                : 'View the status and progress of your service requests.'}
                        </p>
                    </div>
                    {canCreate && (
                        <Button
                            onClick={() => setCreateOpen(true)}
                            disabled={services.length === 0}
                        >
                            <Plus className="mr-1.5 size-4" />
                            Request Service
                        </Button>
                    )}
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="grid gap-3 md:grid-cols-12">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilter({ search: searchText });
                                }}
                                className="relative md:col-span-6"
                            >
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchText}
                                    onChange={(e) =>
                                        setSearchText(e.target.value)
                                    }
                                    placeholder="Search request #, service, borrower, or purpose..."
                                    className="pl-8"
                                />
                            </form>
                            <div className="md:col-span-3">
                                <Select
                                    value={filters.status}
                                    onValueChange={(v) =>
                                        applyFilter({ status: v })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Statuses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Statuses
                                        </SelectItem>
                                        <SelectItem value="pending">
                                            Pending
                                        </SelectItem>
                                        <SelectItem value="approved">
                                            Approved
                                        </SelectItem>
                                        <SelectItem value="dispatched">
                                            Dispatched
                                        </SelectItem>
                                        <SelectItem value="in_use">
                                            In Use
                                        </SelectItem>
                                        <SelectItem value="returned">
                                            Returned
                                        </SelectItem>
                                        <SelectItem value="completed">
                                            Completed
                                        </SelectItem>
                                        <SelectItem value="rejected">
                                            Rejected
                                        </SelectItem>
                                        <SelectItem value="cancelled">
                                            Cancelled
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Request Cards */}
                {requests.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                            <ClipboardList className="mb-3 size-10 text-muted-foreground/50" />
                            <h3 className="text-base font-semibold">
                                {canCreate
                                    ? 'No service requests found'
                                    : 'You have not submitted any requests yet'}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {canCreate
                                    ? 'Client requests will appear here for review and processing.'
                                    : 'Browse services and equipment to submit a request for approval.'}
                            </p>
                            {!canCreate && (
                                <Button className="mt-4" asChild>
                                    <Link href={servicesIndex()}>
                                        Browse Services
                                    </Link>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {requests.map((req) => {
                            const currentStepIndex = PROGRESS_STEPS.indexOf(
                                req.status as (typeof PROGRESS_STEPS)[number],
                            );
                            const isTerminalAlt =
                                req.status === 'rejected' ||
                                req.status === 'cancelled';

                            return (
                                <Card key={req.id}>
                                    <CardHeader className="pb-3">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-sm font-bold">
                                                        {req.request_number}
                                                    </span>
                                                    <RequestStatusBadge
                                                        status={req.status}
                                                    />
                                                    <PriorityBadge
                                                        priority={req.priority}
                                                    />
                                                    {req.service && (
                                                        <ServiceTypeBadge
                                                            type={
                                                                req.service.type
                                                            }
                                                        />
                                                    )}
                                                </div>
                                                <CardTitle className="mt-1.5 text-base">
                                                    {req.service ? (
                                                        <Link
                                                            href={servicesShow(
                                                                req.service.id,
                                                            )}
                                                            className="hover:underline"
                                                        >
                                                            {req.service.name} (
                                                            {req.service.code})
                                                        </Link>
                                                    ) : (
                                                        `Service #${req.service_id}`
                                                    )}
                                                </CardTitle>
                                                <CardDescription className="mt-1">
                                                    Purpose: {req.purpose} ·
                                                    {canCreate ? (
                                                        <>
                                                            {' '}
                                                            Requested by{' '}
                                                            <span className="font-medium text-foreground">
                                                                {req.client
                                                                    ?.rank
                                                                    ? `${req.client.rank} `
                                                                    : ''}
                                                                {
                                                                    req.client
                                                                        ?.name
                                                                }
                                                            </span>
                                                            {req.client?.unit
                                                                ? ` (${req.client.unit})`
                                                                : ''}
                                                        </>
                                                    ) : (
                                                        ' Your request'
                                                    )}
                                                </CardDescription>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {req.can_process &&
                                                    req.status ===
                                                        'pending' && (
                                                        <>
                                                            <Button
                                                                size="sm"
                                                                onClick={() =>
                                                                    transitionRequest(
                                                                        req.id,
                                                                        'approved',
                                                                    )
                                                                }
                                                            >
                                                                <CheckCircle2 className="mr-1 size-3.5" />
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() =>
                                                                    transitionRequest(
                                                                        req.id,
                                                                        'rejected',
                                                                    )
                                                                }
                                                            >
                                                                <XCircle className="mr-1 size-3.5" />
                                                                Reject
                                                            </Button>
                                                        </>
                                                    )}

                                                {req.can_process &&
                                                    req.status ===
                                                        'approved' && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() =>
                                                                transitionRequest(
                                                                    req.id,
                                                                    'dispatched',
                                                                )
                                                            }
                                                        >
                                                            <Truck className="mr-1 size-3.5" />
                                                            Dispatch
                                                        </Button>
                                                    )}

                                                {req.can_process &&
                                                    req.status ===
                                                        'dispatched' && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() =>
                                                                transitionRequest(
                                                                    req.id,
                                                                    'in_use',
                                                                )
                                                            }
                                                        >
                                                            Mark In Use
                                                        </Button>
                                                    )}

                                                {req.can_process &&
                                                    (req.status ===
                                                        'dispatched' ||
                                                        req.status ===
                                                            'in_use') && (
                                                        <Button
                                                            size="sm"
                                                            variant="secondary"
                                                            onClick={() =>
                                                                setReturnTarget(
                                                                    req,
                                                                )
                                                            }
                                                        >
                                                            <RotateCcw className="mr-1 size-3.5" />
                                                            Record Return
                                                        </Button>
                                                    )}

                                                {req.can_process &&
                                                    req.status ===
                                                        'returned' && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() =>
                                                                transitionRequest(
                                                                    req.id,
                                                                    'completed',
                                                                )
                                                            }
                                                        >
                                                            Complete
                                                        </Button>
                                                    )}

                                                {req.can_cancel && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            transitionRequest(
                                                                req.id,
                                                                'cancelled',
                                                            )
                                                        }
                                                    >
                                                        Cancel Request
                                                    </Button>
                                                )}

                                                {canCreate && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            openFeedbackModal(
                                                                req,
                                                            )
                                                        }
                                                    >
                                                        <MessageSquarePlus className="mr-1 size-3.5" />
                                                        Feedback / Issue
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        {/* Real-time progress bar */}
                                        {!isTerminalAlt && (
                                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                                                {PROGRESS_STEPS.map(
                                                    (step, idx) => {
                                                        const reached =
                                                            currentStepIndex >=
                                                            idx;
                                                        return (
                                                            <div
                                                                key={step}
                                                                className="space-y-1"
                                                            >
                                                                <div
                                                                    className={`h-1.5 rounded-full ${reached ? 'bg-emerald-600' : 'bg-muted'}`}
                                                                />
                                                                <div
                                                                    className={`text-[11px] capitalize ${reached ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                                                                >
                                                                    {step.replaceAll(
                                                                        '_',
                                                                        ' ',
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        )}

                                        {/* Borrow/Return & Documentation details */}
                                        <div className="grid gap-3 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-4">
                                            <div>
                                                <span className="block text-muted-foreground">
                                                    Requested Window
                                                </span>
                                                <span className="font-medium">
                                                    {new Date(
                                                        req.requested_start_at,
                                                    ).toLocaleString()}{' '}
                                                    →{' '}
                                                    {new Date(
                                                        req.requested_end_at,
                                                    ).toLocaleString()}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-muted-foreground">
                                                    Dispatched At
                                                </span>
                                                <span className="font-medium">
                                                    {req.dispatched_at
                                                        ? new Date(
                                                              req.dispatched_at,
                                                          ).toLocaleString()
                                                        : 'Not dispatched yet'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-muted-foreground">
                                                    Returned At
                                                </span>
                                                <span className="font-medium">
                                                    {req.returned_at
                                                        ? new Date(
                                                              req.returned_at,
                                                          ).toLocaleString()
                                                        : 'Outstanding'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-muted-foreground">
                                                    Return Condition / Docs
                                                </span>
                                                <span className="font-medium">
                                                    {req.return_condition ||
                                                        'Pending'}
                                                </span>
                                                {req.attachment_url && (
                                                    <a
                                                        href={
                                                            req.attachment_url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="mt-1 inline-flex items-center gap-1 text-primary underline"
                                                    >
                                                        <FileText className="size-3" />
                                                        View Documentation
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        {(req.documentation_notes ||
                                            req.admin_notes) && (
                                            <div className="grid gap-2 text-xs sm:grid-cols-2">
                                                {req.documentation_notes && (
                                                    <div className="rounded border p-2.5">
                                                        <span className="font-semibold">
                                                            Client Notes:{' '}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {
                                                                req.documentation_notes
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                                {req.admin_notes && (
                                                    <div className="rounded border p-2.5">
                                                        <span className="font-semibold">
                                                            Command / Return
                                                            Notes:{' '}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {req.admin_notes}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* New Request Modal */}
            <Dialog open={canCreate && createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>New Service Request</DialogTitle>
                        <DialogDescription>
                            Request a vehicle, facility, equipment, or personnel
                            service.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label>Service / Equipment</Label>
                            <Select
                                value={createForm.data.service_id}
                                onValueChange={(v) =>
                                    createForm.setData('service_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select service" />
                                </SelectTrigger>
                                <SelectContent>
                                    {services.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            [{s.code}] {s.name} ({s.status})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError
                                message={createForm.errors.service_id}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="cr-purpose">Purpose</Label>
                                <Input
                                    id="cr-purpose"
                                    value={createForm.data.purpose}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'purpose',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={createForm.errors.purpose}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Priority</Label>
                                <Select
                                    value={createForm.data.priority}
                                    onValueChange={(v) =>
                                        createForm.setData('priority', v)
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
                                        <SelectItem value="high">
                                            High
                                        </SelectItem>
                                        <SelectItem value="urgent">
                                            Urgent
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="cr-start">Start Time</Label>
                                <Input
                                    id="cr-start"
                                    type="datetime-local"
                                    value={createForm.data.requested_start_at}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'requested_start_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cr-end">Return Time</Label>
                                <Input
                                    id="cr-end"
                                    type="datetime-local"
                                    value={createForm.data.requested_end_at}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'requested_end_at',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="cr-notes">
                                Documentation / Mission Notes
                            </Label>
                            <textarea
                                id="cr-notes"
                                rows={2}
                                value={createForm.data.documentation_notes}
                                onChange={(e) =>
                                    createForm.setData(
                                        'documentation_notes',
                                        e.target.value,
                                    )
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="cr-attachment">
                                Supporting Documentation (Optional)
                            </Label>
                            <Input
                                id="cr-attachment"
                                type="file"
                                onChange={(e) =>
                                    createForm.setData(
                                        'attachment',
                                        e.target.files?.[0] ?? null,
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
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                Submit Request
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Record Return Modal */}
            <Dialog
                open={returnTarget !== null}
                onOpenChange={(o) => !o && setReturnTarget(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Record Return — {returnTarget?.request_number}
                        </DialogTitle>
                        <DialogDescription>
                            Log return timestamp and condition for{' '}
                            {returnTarget?.service?.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleReturnSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label>Return Condition</Label>
                            <Select
                                value={returnForm.data.return_condition}
                                onValueChange={(v) =>
                                    returnForm.setData('return_condition', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Good - Operational">
                                        Good - Operational (Sets Active)
                                    </SelectItem>
                                    <SelectItem value="Minor Wear - Needs Inspection">
                                        Minor Wear - Needs Inspection
                                    </SelectItem>
                                    <SelectItem value="Damaged - Requires Repair">
                                        Damaged - Requires Repair (Sets Damaged)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="ret-notes">Return Notes</Label>
                            <textarea
                                id="ret-notes"
                                rows={3}
                                value={returnForm.data.admin_notes}
                                onChange={(e) =>
                                    returnForm.setData(
                                        'admin_notes',
                                        e.target.value,
                                    )
                                }
                                placeholder="Mileage, fuel level, missing parts, or inspection comments..."
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setReturnTarget(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={returnForm.processing}
                            >
                                Confirm Return
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Feedback Modal */}
            <Dialog
                open={canCreate && feedbackTarget !== null}
                onOpenChange={(o) => !o && setFeedbackTarget(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Feedback / Issue — {feedbackTarget?.request_number}
                        </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Type</Label>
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
                                    <Label>Rating</Label>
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
                                                5 Stars
                                            </SelectItem>
                                            <SelectItem value="4">
                                                4 Stars
                                            </SelectItem>
                                            <SelectItem value="3">
                                                3 Stars
                                            </SelectItem>
                                            <SelectItem value="2">
                                                2 Stars
                                            </SelectItem>
                                            <SelectItem value="1">
                                                1 Star
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="rf-subject">Subject</Label>
                            <Input
                                id="rf-subject"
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
                            <Label htmlFor="rf-msg">Message</Label>
                            <textarea
                                id="rf-msg"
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
                                onClick={() => setFeedbackTarget(null)}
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

ServiceRequestsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Service Requests',
            href: requestsIndex(),
        },
    ],
};
