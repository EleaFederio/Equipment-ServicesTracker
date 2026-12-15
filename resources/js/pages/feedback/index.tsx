import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    MessageSquareWarning,
    Plus,
    Star,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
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
import {
    index as feedbackIndex,
    resolve as resolveFeedback,
    store as storeFeedback,
} from '@/routes/feedback';
import { show as servicesShow } from '@/routes/services';
import type { ServiceFeedbackItem } from '@/types';

type SimpleService = {
    id: number;
    code: string;
    name: string;
    type: string;
    location: string;
};

export default function FeedbackIndex({
    feedbacks,
    services,
    filters,
}: {
    feedbacks: ServiceFeedbackItem[];
    services: SimpleService[];
    filters: { kind: string; status: string };
}) {
    const [createOpen, setCreateOpen] = useState(false);
    const [resolveTarget, setResolveTarget] =
        useState<ServiceFeedbackItem | null>(null);

    const createForm = useForm({
        service_id: services[0] ? String(services[0].id) : '',
        kind: 'issue',
        severity: 'medium',
        rating: '5',
        subject: '',
        message: '',
    });

    const resolveForm = useForm({
        status: 'resolved',
        resolution_notes: '',
    });

    const applyFilter = (patch: Partial<typeof filters>) => {
        const next = { ...filters, ...patch };
        router.get(
            feedbackIndex().url,
            {
                kind: next.kind !== 'all' ? next.kind : undefined,
                status: next.status !== 'all' ? next.status : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        createForm.post(storeFeedback().url, {
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset('subject', 'message');
            },
        });
    };

    const openResolveModal = (item: ServiceFeedbackItem) => {
        setResolveTarget(item);
        resolveForm.setData({
            status: item.status === 'open' ? 'resolved' : item.status,
            resolution_notes: item.resolution_notes ?? '',
        });
    };

    const handleResolveSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!resolveTarget) return;
        resolveForm.patch(resolveFeedback(resolveTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setResolveTarget(null),
        });
    };

    return (
        <>
            <Head title="Feedback & Issue Reports" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Feedback & Issue Reports
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Client feedback ratings and operational or equipment issue reports.
                        </p>
                    </div>
                    <Button
                        onClick={() => setCreateOpen(true)}
                        disabled={services.length === 0}
                    >
                        <Plus className="mr-1.5 size-4" />
                        Submit Feedback / Issue
                    </Button>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="flex flex-wrap gap-3 pt-6">
                        <div className="w-44">
                            <Select
                                value={filters.kind}
                                onValueChange={(v) => applyFilter({ kind: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Entries
                                    </SelectItem>
                                    <SelectItem value="issue">
                                        Issue Reports
                                    </SelectItem>
                                    <SelectItem value="feedback">
                                        Client Feedback
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="w-44">
                            <Select
                                value={filters.status}
                                onValueChange={(v) =>
                                    applyFilter({ status: v })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Statuses
                                    </SelectItem>
                                    <SelectItem value="open">Open</SelectItem>
                                    <SelectItem value="in_review">
                                        In Review
                                    </SelectItem>
                                    <SelectItem value="resolved">
                                        Resolved
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {feedbacks.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                            <MessageSquareWarning className="mb-3 size-10 text-muted-foreground/50" />
                            <h3 className="text-base font-semibold">
                                No feedback or issue reports
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Submit service feedback or report an operational issue.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {feedbacks.map((item) => (
                            <Card key={item.id}>
                                <CardHeader className="pb-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge
                                                variant={
                                                    item.kind === 'issue'
                                                        ? 'destructive'
                                                        : 'secondary'
                                                }
                                                className="capitalize"
                                            >
                                                {item.kind}
                                            </Badge>
                                            {item.kind === 'issue' && (
                                                <Badge
                                                    variant="outline"
                                                    className="uppercase text-[10px]"
                                                >
                                                    {item.severity}
                                                </Badge>
                                            )}
                                            {item.rating && (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-500">
                                                    <Star className="size-3.5 fill-amber-500" />
                                                    {item.rating}/5
                                                </span>
                                            )}
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className="capitalize"
                                        >
                                            {item.status.replaceAll('_', ' ')}
                                        </Badge>
                                    </div>
                                    <CardTitle className="mt-1 text-base">
                                        {item.subject}
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        {item.service ? (
                                            <Link
                                                href={servicesShow(
                                                    item.service.id,
                                                )}
                                                className="font-medium text-foreground hover:underline"
                                            >
                                                {item.service.name} (
                                                {item.service.code})
                                            </Link>
                                        ) : null}{' '}
                                        · By {item.user?.name} ·{' '}
                                        {new Date(
                                            item.created_at,
                                        ).toLocaleString()}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    <p className="text-muted-foreground">
                                        {item.message}
                                    </p>

                                    {item.resolution_notes && (
                                        <div className="rounded-lg border bg-muted/30 p-2.5 text-xs">
                                            <span className="font-semibold">
                                                Resolution Notes:{' '}
                                            </span>
                                            {item.resolution_notes}
                                        </div>
                                    )}

                                    {item.can_resolve && (
                                        <div className="flex justify-end">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    openResolveModal(item)
                                                }
                                            >
                                                <CheckCircle2 className="mr-1.5 size-3.5" />
                                                Update / Resolve
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Submit Modal */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Submit Feedback / Report Issue</DialogTitle>
                        <DialogDescription>
                            Provide operational feedback or flag equipment/service defects.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label>Service</Label>
                            <Select
                                value={createForm.data.service_id}
                                onValueChange={(v) =>
                                    createForm.setData('service_id', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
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
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Entry Type</Label>
                                <Select
                                    value={createForm.data.kind}
                                    onValueChange={(v) =>
                                        createForm.setData('kind', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="issue">
                                            Issue Report
                                        </SelectItem>
                                        <SelectItem value="feedback">
                                            Feedback
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {createForm.data.kind === 'issue' ? (
                                <div className="grid gap-2">
                                    <Label>Severity</Label>
                                    <Select
                                        value={createForm.data.severity}
                                        onValueChange={(v) =>
                                            createForm.setData('severity', v)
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
                                        value={createForm.data.rating}
                                        onValueChange={(v) =>
                                            createForm.setData('rating', v)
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
                                                2 - Poor
                                            </SelectItem>
                                            <SelectItem value="1">
                                                1 - Critical
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cfb-subject">Subject</Label>
                            <Input
                                id="cfb-subject"
                                value={createForm.data.subject}
                                onChange={(e) =>
                                    createForm.setData(
                                        'subject',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cfb-msg">Message</Label>
                            <textarea
                                id="cfb-msg"
                                rows={3}
                                value={createForm.data.message}
                                onChange={(e) =>
                                    createForm.setData(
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
                                onClick={() => setCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                Submit
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Resolve Modal */}
            <Dialog
                open={resolveTarget !== null}
                onOpenChange={(o) => !o && setResolveTarget(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Update Status — {resolveTarget?.subject}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleResolveSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label>Status</Label>
                            <Select
                                value={resolveForm.data.status}
                                onValueChange={(v) =>
                                    resolveForm.setData('status', v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="open">Open</SelectItem>
                                    <SelectItem value="in_review">
                                        In Review
                                    </SelectItem>
                                    <SelectItem value="resolved">
                                        Resolved
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="res-notes">Resolution Notes</Label>
                            <textarea
                                id="res-notes"
                                rows={3}
                                value={resolveForm.data.resolution_notes}
                                onChange={(e) =>
                                    resolveForm.setData(
                                        'resolution_notes',
                                        e.target.value,
                                    )
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setResolveTarget(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={resolveForm.processing}
                            >
                                Save Update
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

FeedbackIndex.layout = {
    breadcrumbs: [
        {
            title: 'Feedback & Issues',
            href: feedbackIndex(),
        },
    ],
};
