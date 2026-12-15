import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Calendar,
    ClipboardPlus,
    Eye,
    Image as ImageIcon,
    LayoutGrid,
    List,
    MapPin,
    Pencil,
    Plus,
    Search,
    Shield,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import {
    ServiceStatusBadge,
    ServiceTypeBadge,
} from '@/components/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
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
import { store as storeRequest } from '@/routes/requests';
import {
    destroy as destroyService,
    index as servicesIndex,
    show as servicesShow,
    store as storeService,
    update as updateService,
} from '@/routes/services';
import type { Service, ServiceStatus, ServiceType } from '@/types';

type ServicesIndexProps = {
    isAdmin: boolean;
    services: Service[];
    filters: {
        search: string;
        type: string;
        status: string;
        location: string;
        scope: string;
    };
    options: {
        types: ServiceType[];
        statuses: ServiceStatus[];
        locations: string[];
    };
};

export default function ServicesIndex({
    isAdmin,
    services,
    filters,
    options,
}: ServicesIndexProps) {
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [searchText, setSearchText] = useState(filters.search);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [deletingService, setDeletingService] = useState<Service | null>(
        null,
    );
    const [requestingService, setRequestingService] = useState<Service | null>(
        null,
    );

    const createForm = useForm<{
        name: string;
        type: string;
        status: string;
        location: string;
        serial_number: string;
        description: string;
        picture: File | null;
    }>({
        name: '',
        type: options.types[0] ?? 'Vehicle',
        status: 'Active',
        location: '',
        serial_number: '',
        description: '',
        picture: null,
    });

    const editForm = useForm<{
        _method: 'patch';
        name: string;
        type: string;
        status: string;
        location: string;
        serial_number: string;
        description: string;
        status_notes: string;
        picture: File | null;
        remove_picture: boolean;
    }>({
        _method: 'patch',
        name: '',
        type: 'Vehicle',
        status: 'Active',
        location: '',
        serial_number: '',
        description: '',
        status_notes: '',
        picture: null,
        remove_picture: false,
    });

    const requestForm = useForm<{
        service_id: number | '';
        purpose: string;
        priority: string;
        requested_start_at: string;
        requested_end_at: string;
        documentation_notes: string;
    }>({
        service_id: '',
        purpose: '',
        priority: 'normal',
        requested_start_at: '',
        requested_end_at: '',
        documentation_notes: '',
    });

    const applyFilter = (patch: Partial<ServicesIndexProps['filters']>) => {
        const next = {
            ...filters,
            search: searchText,
            ...patch,
        };

        router.get(
            servicesIndex().url,
            {
                search: next.search || undefined,
                type: next.type !== 'all' ? next.type : undefined,
                status: next.status !== 'all' ? next.status : undefined,
                location: next.location !== 'all' ? next.location : undefined,
                scope: next.scope !== 'all' ? next.scope : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilter({ search: searchText });
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        createForm.post(storeService().url, {
            forceFormData: true,
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (service: Service) => {
        setEditingService(service);
        editForm.setData({
            _method: 'patch',
            name: service.name,
            type: service.type,
            status: service.status,
            location: service.location,
            serial_number: service.serial_number ?? '',
            description: service.description ?? '',
            status_notes: '',
            picture: null,
            remove_picture: false,
        });
    };

    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingService) return;

        editForm.post(updateService(editingService.id).url, {
            forceFormData: true,
            onSuccess: () => {
                setEditingService(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteConfirm = () => {
        if (!deletingService) return;
        router.delete(destroyService(deletingService.id).url, {
            onSuccess: () => setDeletingService(null),
        });
    };

    const openRequestModal = (service: Service) => {
        const start = new Date(Date.now() + 3600 * 1000)
            .toISOString()
            .slice(0, 16);
        const end = new Date(Date.now() + 5 * 3600 * 1000)
            .toISOString()
            .slice(0, 16);
        setRequestingService(service);
        requestForm.setData({
            service_id: service.id,
            purpose: '',
            priority: 'normal',
            requested_start_at: start,
            requested_end_at: end,
            documentation_notes: '',
        });
    };

    const handleRequestSubmit = (e: FormEvent) => {
        e.preventDefault();
        requestForm.post(storeRequest().url, {
            onSuccess: () => {
                setRequestingService(null);
                requestForm.reset();
            },
        });
    };

    return (
        <>
            <Head title="Services" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {isAdmin
                                ? 'Military Services & Equipment'
                                : 'Services & Equipment'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? 'Monitor, filter, categorize, and manage vehicles, equipment, facilities, personnel, and weapons.'
                                : 'Browse available services and equipment, and submit requests for approval.'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-md border p-0.5">
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    viewMode === 'grid' ? 'secondary' : 'ghost'
                                }
                                onClick={() => setViewMode('grid')}
                                className="h-7 px-2"
                                aria-label="Grid view"
                            >
                                <LayoutGrid className="size-4" />
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    viewMode === 'table' ? 'secondary' : 'ghost'
                                }
                                onClick={() => setViewMode('table')}
                                className="h-7 px-2"
                                aria-label="Table view"
                            >
                                <List className="size-4" />
                            </Button>
                        </div>
                        {isAdmin && (
                            <Button onClick={() => setIsCreateOpen(true)}>
                                <Plus className="mr-1.5 size-4" />
                                Add Service
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="grid gap-3 md:grid-cols-12">
                            <form
                                onSubmit={handleSearchSubmit}
                                className="relative md:col-span-4"
                            >
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchText}
                                    onChange={(e) =>
                                        setSearchText(e.target.value)
                                    }
                                    placeholder="Search name, code, serial, location..."
                                    className="pl-8"
                                />
                            </form>

                            <div className="md:col-span-2">
                                <Select
                                    value={filters.type}
                                    onValueChange={(value) =>
                                        applyFilter({ type: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Types" />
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

                            <div className="md:col-span-2">
                                <Select
                                    value={filters.status}
                                    onValueChange={(value) =>
                                        applyFilter({ status: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Statuses" />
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

                            <div className="md:col-span-2">
                                <Select
                                    value={filters.location}
                                    onValueChange={(value) =>
                                        applyFilter({ location: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Locations" />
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

                            {isAdmin && (
                                <div className="md:col-span-2">
                                    <Select
                                        value={filters.scope}
                                        onValueChange={(value) =>
                                            applyFilter({ scope: value })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                All Services
                                            </SelectItem>
                                            <SelectItem value="mine">
                                                My Services
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Results */}
                {services.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                            <Shield className="mb-3 size-10 text-muted-foreground/50" />
                            <h3 className="text-base font-semibold">
                                No matching services found
                            </h3>
                            <p className="mt-1 max-w-md text-sm text-muted-foreground">
                                {isAdmin
                                    ? 'Adjust your search or category filters, or add a new military service or equipment item.'
                                    : 'Adjust your search or category filters to find available services.'}
                            </p>
                            {isAdmin && (
                                <Button
                                    className="mt-4"
                                    onClick={() => setIsCreateOpen(true)}
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Add Service
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : viewMode === 'grid' ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {services.map((service) => (
                            <Card
                                key={service.id}
                                className="flex flex-col overflow-hidden"
                            >
                                <div className="relative aspect-[16/9] w-full bg-muted">
                                    {service.picture_url ? (
                                        <img
                                            src={service.picture_url}
                                            alt={service.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground/60">
                                            <ImageIcon className="size-8" />
                                            <span className="text-xs">
                                                No Picture Uploaded
                                            </span>
                                        </div>
                                    )}
                                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                                        <Badge className="bg-background/90 font-mono text-[11px] text-foreground backdrop-blur">
                                            {service.code}
                                        </Badge>
                                        <ServiceTypeBadge type={service.type} />
                                    </div>
                                    <div className="absolute top-2.5 right-2.5">
                                        <ServiceStatusBadge
                                            status={service.status}
                                            className="bg-background/90 backdrop-blur"
                                        />
                                    </div>
                                </div>

                                <CardHeader className="pb-2">
                                    <CardTitle className="line-clamp-1 text-base">
                                        <Link
                                            href={servicesShow(service.id)}
                                            className="hover:underline"
                                        >
                                            {service.name}
                                        </Link>
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-1 text-xs">
                                        <MapPin className="size-3.5 shrink-0" />
                                        <span className="truncate">
                                            {service.location}
                                        </span>
                                    </CardDescription>
                                </CardHeader>

                                <CardContent className="flex-1 space-y-2 text-xs">
                                    <p className="line-clamp-2 text-muted-foreground">
                                        {service.description ||
                                            'No description provided.'}
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 border-t pt-2 text-[11px] text-muted-foreground">
                                        <div>
                                            <span className="block font-medium text-foreground">
                                                Date Added
                                            </span>
                                            {new Date(
                                                service.created_at,
                                            ).toLocaleDateString()}
                                        </div>
                                        <div>
                                            <span className="block font-medium text-foreground">
                                                Last Updated
                                            </span>
                                            {new Date(
                                                service.updated_at,
                                            ).toLocaleDateString()}
                                        </div>
                                    </div>
                                </CardContent>

                                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 pt-3">
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                        >
                                            <Link
                                                href={servicesShow(service.id)}
                                            >
                                                <Eye className="mr-1 size-3.5" />
                                                Details
                                            </Link>
                                        </Button>
                                        {service.status !== 'Decommissioned' &&
                                            service.status !== 'Lost' && (
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() =>
                                                        openRequestModal(
                                                            service,
                                                        )
                                                    }
                                                >
                                                    <ClipboardPlus className="mr-1 size-3.5" />
                                                    Request
                                                </Button>
                                            )}
                                    </div>

                                    {service.can_manage && (
                                        <div className="flex items-center gap-1">
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="size-8"
                                                onClick={() =>
                                                    openEditModal(service)
                                                }
                                                aria-label={`Edit ${service.name}`}
                                            >
                                                <Pencil className="size-3.5" />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="size-8 text-destructive hover:text-destructive"
                                                onClick={() =>
                                                    setDeletingService(service)
                                                }
                                                aria-label={`Delete ${service.name}`}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card>
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/40 text-xs text-muted-foreground uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Service</th>
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Location</th>
                                        <th className="px-4 py-3">
                                            Date Added
                                        </th>
                                        <th className="px-4 py-3">
                                            Last Updated
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {services.map((service) => (
                                        <tr
                                            key={service.id}
                                            className="hover:bg-muted/30"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    {service.picture_url ? (
                                                        <img
                                                            src={
                                                                service.picture_url
                                                            }
                                                            alt={service.name}
                                                            className="size-10 rounded object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex size-10 items-center justify-center rounded bg-muted">
                                                            <ImageIcon className="size-4 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <Link
                                                            href={servicesShow(
                                                                service.id,
                                                            )}
                                                            className="font-medium hover:underline"
                                                        >
                                                            {service.name}
                                                        </Link>
                                                        <div className="font-mono text-xs text-muted-foreground">
                                                            {service.code}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <ServiceTypeBadge
                                                    type={service.type}
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <ServiceStatusBadge
                                                    status={service.status}
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {service.location}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {new Date(
                                                    service.created_at,
                                                ).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {new Date(
                                                    service.updated_at,
                                                ).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={servicesShow(
                                                                service.id,
                                                            )}
                                                        >
                                                            View
                                                        </Link>
                                                    </Button>
                                                    {service.status !==
                                                        'Decommissioned' &&
                                                        service.status !==
                                                            'Lost' && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    openRequestModal(
                                                                        service,
                                                                    )
                                                                }
                                                            >
                                                                Request
                                                            </Button>
                                                        )}
                                                    {service.can_manage && (
                                                        <>
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                className="size-8"
                                                                onClick={() =>
                                                                    openEditModal(
                                                                        service,
                                                                    )
                                                                }
                                                            >
                                                                <Pencil className="size-3.5" />
                                                            </Button>
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                className="size-8 text-destructive"
                                                                onClick={() =>
                                                                    setDeletingService(
                                                                        service,
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Add Service Modal */}
            <Dialog
                open={isAdmin && isCreateOpen}
                onOpenChange={setIsCreateOpen}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            Add Military Service / Equipment
                        </DialogTitle>
                        <DialogDescription>
                            Register a vehicle, equipment item, facility,
                            personnel unit, or weapon for monitoring.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create-name">Name</Label>
                            <Input
                                id="create-name"
                                value={createForm.data.name}
                                onChange={(e) =>
                                    createForm.setData('name', e.target.value)
                                }
                                placeholder="e.g. HMMWV M1151, Firing Range Bravo"
                                required
                            />
                            <InputError message={createForm.errors.name} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <Select
                                    value={createForm.data.type}
                                    onValueChange={(v) =>
                                        createForm.setData('type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.types.map((t) => (
                                            <SelectItem key={t} value={t}>
                                                {t}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={createForm.errors.type} />
                            </div>

                            <div className="grid gap-2">
                                <Label>Status</Label>
                                <Select
                                    value={createForm.data.status}
                                    onValueChange={(v) =>
                                        createForm.setData('status', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.statuses.map((s) => (
                                            <SelectItem key={s} value={s}>
                                                {s}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError
                                    message={createForm.errors.status}
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="create-location">
                                    Location
                                </Label>
                                <Input
                                    id="create-location"
                                    value={createForm.data.location}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'location',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g. Motor Pool Alpha"
                                    required
                                />
                                <InputError
                                    message={createForm.errors.location}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="create-serial">
                                    Serial / Hull Number
                                </Label>
                                <Input
                                    id="create-serial"
                                    value={createForm.data.serial_number}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'serial_number',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Optional"
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create-description">
                                Description
                            </Label>
                            <textarea
                                id="create-description"
                                rows={3}
                                value={createForm.data.description}
                                onChange={(e) =>
                                    createForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                                placeholder="Detailed specifications, operational capability, or identification notes..."
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            />
                            <InputError
                                message={createForm.errors.description}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create-picture">Picture</Label>
                            <Input
                                id="create-picture"
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                    createForm.setData(
                                        'picture',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                            <InputError message={createForm.errors.picture} />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                Save Service
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Service Modal */}
            <Dialog
                open={isAdmin && editingService !== null}
                onOpenChange={(open) => !open && setEditingService(null)}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Edit Service</DialogTitle>
                        <DialogDescription>
                            Update metadata, picture, location, or status for{' '}
                            {editingService?.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleEditSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-name">Name</Label>
                            <Input
                                id="edit-name"
                                value={editForm.data.name}
                                onChange={(e) =>
                                    editForm.setData('name', e.target.value)
                                }
                                required
                            />
                            <InputError message={editForm.errors.name} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <Select
                                    value={editForm.data.type}
                                    onValueChange={(v) =>
                                        editForm.setData('type', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.types.map((t) => (
                                            <SelectItem key={t} value={t}>
                                                {t}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Status</Label>
                                <Select
                                    value={editForm.data.status}
                                    onValueChange={(v) =>
                                        editForm.setData('status', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.statuses.map((s) => (
                                            <SelectItem key={s} value={s}>
                                                {s}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-location">Location</Label>
                                <Input
                                    id="edit-location"
                                    value={editForm.data.location}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'location',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-serial">
                                    Serial Number
                                </Label>
                                <Input
                                    id="edit-serial"
                                    value={editForm.data.serial_number}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'serial_number',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-description">
                                Description
                            </Label>
                            <textarea
                                id="edit-description"
                                rows={3}
                                value={editForm.data.description}
                                onChange={(e) =>
                                    editForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-status-notes">
                                Status Change / Update Notes
                            </Label>
                            <Input
                                id="edit-status-notes"
                                value={editForm.data.status_notes}
                                onChange={(e) =>
                                    editForm.setData(
                                        'status_notes',
                                        e.target.value,
                                    )
                                }
                                placeholder="Optional reason for status change"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-picture">
                                Replace Picture
                            </Label>
                            <Input
                                id="edit-picture"
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                    editForm.setData(
                                        'picture',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingService(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={editForm.processing}
                            >
                                Update Service
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <Dialog
                open={isAdmin && deletingService !== null}
                onOpenChange={(open) => !open && setDeletingService(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Remove Service</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to remove{' '}
                            <strong>{deletingService?.name}</strong> (
                            {deletingService?.code}) from monitoring? This also
                            removes its logs and schedules.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeletingService(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                        >
                            Remove Service
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Quick Service Request Modal */}
            <Dialog
                open={requestingService !== null}
                onOpenChange={(open) => !open && setRequestingService(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Request {requestingService?.name}
                        </DialogTitle>
                        <DialogDescription>
                            Submit a service/borrow request and receive an
                            instant confirmation notification.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRequestSubmit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="req-purpose">
                                Mission / Purpose
                            </Label>
                            <Input
                                id="req-purpose"
                                value={requestForm.data.purpose}
                                onChange={(e) =>
                                    requestForm.setData(
                                        'purpose',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. Convoy escort / Qualification firing"
                                required
                            />
                            <InputError message={requestForm.errors.purpose} />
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
                                <Label htmlFor="req-start">
                                    <Calendar className="mr-1 inline size-3" />
                                    Start
                                </Label>
                                <Input
                                    id="req-start"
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
                                <Label htmlFor="req-end">Expected Return</Label>
                                <Input
                                    id="req-end"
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
                        <div className="grid gap-2">
                            <Label htmlFor="req-notes">
                                Documentation / Operational Notes
                            </Label>
                            <textarea
                                id="req-notes"
                                rows={2}
                                value={requestForm.data.documentation_notes}
                                onChange={(e) =>
                                    requestForm.setData(
                                        'documentation_notes',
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
                                onClick={() => setRequestingService(null)}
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
        </>
    );
}

ServicesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Services',
            href: servicesIndex(),
        },
    ],
};
