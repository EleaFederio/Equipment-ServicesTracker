import {
    Activity,
    AlertTriangle,
    Building2,
    CheckCircle2,
    Clock,
    Crosshair,
    HelpCircle,
    ShieldAlert,
    Truck,
    Users,
    Wrench,
    XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const SERVICE_STATUS_STYLES: Record<string, string> = {
    Active: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    'Under Maintenance':
        'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
    Inactive:
        'border-slate-500/30 bg-slate-500/12 text-slate-700 dark:text-slate-300',
    'In Use':
        'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300',
    Decommissioned:
        'border-zinc-500/30 bg-zinc-500/12 text-zinc-700 dark:text-zinc-300',
    Lost: 'border-purple-500/30 bg-purple-500/12 text-purple-700 dark:text-purple-300',
    Damaged:
        'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
};

export function ServiceStatusBadge({
    status,
    className,
}: {
    status: string;
    className?: string;
}) {
    const Icon =
        status === 'Active'
            ? CheckCircle2
            : status === 'Under Maintenance'
              ? Wrench
              : status === 'In Use'
                ? Activity
                : status === 'Damaged'
                  ? AlertTriangle
                  : status === 'Lost'
                    ? HelpCircle
                    : status === 'Decommissioned'
                      ? XCircle
                      : Clock;

    return (
        <Badge
            variant="outline"
            className={cn(
                'gap-1 font-medium',
                SERVICE_STATUS_STYLES[status] ??
                    'border-border bg-muted text-foreground',
                className,
            )}
        >
            <Icon className="size-3" />
            {status}
        </Badge>
    );
}

export function ServiceTypeBadge({
    type,
    className,
}: {
    type: string;
    className?: string;
}) {
    const Icon =
        type === 'Vehicle'
            ? Truck
            : type === 'Equipment'
              ? Wrench
              : type === 'Facility'
                ? Building2
                : type === 'Personnel'
                  ? Users
                  : type === 'Weapon'
                    ? Crosshair
                    : ShieldAlert;

    return (
        <Badge
            variant="secondary"
            className={cn('gap-1 font-medium', className)}
        >
            <Icon className="size-3" />
            {type}
        </Badge>
    );
}

const REQUEST_STATUS_STYLES: Record<string, string> = {
    pending:
        'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
    approved:
        'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    dispatched:
        'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300',
    in_use: 'border-cyan-500/30 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
    returned:
        'border-teal-500/30 bg-teal-500/12 text-teal-700 dark:text-teal-300',
    completed:
        'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    rejected:
        'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
    cancelled:
        'border-zinc-500/30 bg-zinc-500/12 text-zinc-700 dark:text-zinc-300',
};

export function RequestStatusBadge({ status }: { status: string }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                'capitalize',
                REQUEST_STATUS_STYLES[status] ??
                    'border-border bg-muted text-foreground',
            )}
        >
            {status.replaceAll('_', ' ')}
        </Badge>
    );
}

const PRIORITY_STYLES: Record<string, string> = {
    low: 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    normal: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    high: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    urgent: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
};

export function PriorityBadge({ priority }: { priority: string }) {
    return (
        <Badge
            variant="outline"
            className={cn('uppercase text-[10px]', PRIORITY_STYLES[priority])}
        >
            {priority}
        </Badge>
    );
}
