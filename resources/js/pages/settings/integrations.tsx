import { Head, router, useForm } from '@inertiajs/react';
import {
    Cable,
    KeyRound,
    PauseCircle,
    PlayCircle,
    Plus,
    RefreshCw,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
    destroy as destroyIntegration,
    index as integrationsIndex,
    store as storeIntegration,
    sync as syncIntegration,
    toggle as toggleIntegration,
} from '@/routes/integrations';
import type { MilitaryIntegration } from '@/types';

export default function IntegrationsSettings({
    integrations,
    newApiKey,
    apiBaseUrl,
}: {
    integrations: MilitaryIntegration[];
    newApiKey?: string | null;
    apiBaseUrl: string;
}) {
    const [createOpen, setCreateOpen] = useState(false);

    const form = useForm({
        name: '',
        system_code: '',
        protocol: 'REST_JSON',
        endpoint_url: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post(storeIntegration().url, {
            onSuccess: () => {
                setCreateOpen(false);
                form.reset();
            },
        });
    };

    const runSync = (id: number) => {
        router.post(syncIntegration(id).url, {}, { preserveScroll: true });
    };

    const toggleState = (id: number) => {
        router.patch(toggleIntegration(id).url, {}, { preserveScroll: true });
    };

    const removeIntegration = (item: MilitaryIntegration) => {
        if (!window.confirm(`Remove integration ${item.name}?`)) return;
        router.delete(destroyIntegration(item.id).url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Military System Integrations" />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Heading
                        variant="small"
                        title="Military System Integrations"
                        description="Connect external defense logistics, armory, and telemetry platforms via REST API and webhooks"
                    />
                    <Button size="sm" onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-1.5 size-4" />
                        Register Integration
                    </Button>
                </div>

                {newApiKey && (
                    <Alert className="border-emerald-500/40 bg-emerald-500/10">
                        <KeyRound className="size-4 text-emerald-600" />
                        <AlertTitle>New Integration API Key Generated</AlertTitle>
                        <AlertDescription className="mt-1 space-y-1 text-xs">
                            <p>
                                Copy this key now. Pass it in the{' '}
                                <code>X-Integration-Key</code> HTTP header when calling the integration API.
                            </p>
                            <div className="rounded bg-background p-2 font-mono text-xs font-semibold select-all">
                                {newApiKey}
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-sm">
                            <Cable className="size-4" />
                            Inbound Telemetry & Inventory Endpoints
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Authenticated via <code>X-Integration-Key</code> header
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 font-mono text-xs">
                        <div className="rounded border bg-muted/40 p-2">
                            <span className="font-bold text-emerald-600">
                                GET
                            </span>{' '}
                            {apiBaseUrl}/services
                        </div>
                        <div className="rounded border bg-muted/40 p-2">
                            <span className="font-bold text-sky-600">POST</span>{' '}
                            {apiBaseUrl}/services/&#123;code&#125;/status
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-3">
                    {integrations.length === 0 ? (
                        <Card>
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                No external military system integrations configured yet.
                            </CardContent>
                        </Card>
                    ) : (
                        integrations.map((item) => (
                            <Card key={item.id}>
                                <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6 text-xs">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold">
                                                {item.name}
                                            </span>
                                            <Badge
                                                variant="outline"
                                                className="font-mono"
                                            >
                                                {item.system_code}
                                            </Badge>
                                            <Badge variant="secondary">
                                                {item.protocol}
                                            </Badge>
                                            <Badge
                                                variant={
                                                    item.is_enabled
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                            >
                                                {item.is_enabled
                                                    ? 'Enabled'
                                                    : 'Paused'}
                                            </Badge>
                                        </div>
                                        <div className="text-muted-foreground">
                                            Key: <code>{item.api_key_preview}</code>
                                            {item.endpoint_url &&
                                                ` · Endpoint: ${item.endpoint_url}`}
                                        </div>
                                        {item.last_sync_message && (
                                            <div className="text-muted-foreground">
                                                Last sync:{' '}
                                                {item.last_synced_at
                                                    ? new Date(
                                                          item.last_synced_at,
                                                      ).toLocaleString()
                                                    : 'Never'}{' '}
                                                — {item.last_sync_message}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => runSync(item.id)}
                                        >
                                            <RefreshCw className="mr-1 size-3.5" />
                                            Sync Now
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => toggleState(item.id)}
                                        >
                                            {item.is_enabled ? (
                                                <PauseCircle className="mr-1 size-3.5" />
                                            ) : (
                                                <PlayCircle className="mr-1 size-3.5" />
                                            )}
                                            {item.is_enabled
                                                ? 'Pause'
                                                : 'Enable'}
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="size-8 text-destructive"
                                            onClick={() =>
                                                removeIntegration(item)
                                            }
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Register Military Integration</DialogTitle>
                        <DialogDescription>
                            Create an API key and optional webhook/sync target for an existing military system.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="int-name">System Name</Label>
                            <Input
                                id="int-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="e.g. Base Logistics Command Feed"
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="int-code">System Code</Label>
                                <Input
                                    id="int-code"
                                    value={form.data.system_code}
                                    onChange={(e) =>
                                        form.setData(
                                            'system_code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="LOG-CMD-01"
                                    required
                                />
                                <InputError message={form.errors.system_code} />
                            </div>
                            <div className="grid gap-2">
                                <Label>Protocol</Label>
                                <Select
                                    value={form.data.protocol}
                                    onValueChange={(v) =>
                                        form.setData('protocol', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="REST_JSON">
                                            REST JSON
                                        </SelectItem>
                                        <SelectItem value="WEBHOOK">
                                            Webhook
                                        </SelectItem>
                                        <SelectItem value="CSV_BATCH">
                                            CSV Batch
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="int-url">
                                Outbound Webhook URL (Optional)
                            </Label>
                            <Input
                                id="int-url"
                                type="url"
                                value={form.data.endpoint_url}
                                onChange={(e) =>
                                    form.setData('endpoint_url', e.target.value)
                                }
                                placeholder="https://logistics.internal.mil/sync"
                            />
                            <InputError message={form.errors.endpoint_url} />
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
                                Generate Key & Save
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

IntegrationsSettings.layout = {
    breadcrumbs: [
        {
            title: 'System Integrations',
            href: integrationsIndex(),
        },
    ],
};
