import { Head, router, useForm } from '@inertiajs/react';
import {
    Pencil,
    Plus,
    Search,
    ShieldCheck,
    Trash2,
    UserCheck,
    UserX,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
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
    destroy as destroyUser,
    index as usersIndex,
    store as storeUser,
    update as updateUser,
} from '@/routes/users';
import type { User } from '@/types';

type ManagedUser = User & {
    services_count: number;
    service_requests_count: number;
    service_feedbacks_count: number;
};

export default function UsersSettings({
    users,
    filters,
    roles,
}: {
    users: ManagedUser[];
    filters: { search: string; role: string };
    roles: string[];
}) {
    const [searchText, setSearchText] = useState(filters.search);
    const [createOpen, setCreateOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);

    const createForm = useForm({
        name: '',
        email: '',
        password: '',
        role: 'client',
        rank: '',
        unit: '',
        phone: '',
        is_active: true,
    });

    const editForm = useForm({
        name: '',
        role: 'client',
        is_active: true,
        rank: '',
        unit: '',
        phone: '',
    });

    const applyFilter = (patch: Partial<typeof filters>) => {
        const next = { ...filters, search: searchText, ...patch };
        router.get(
            usersIndex().url,
            {
                search: next.search || undefined,
                role: next.role !== 'all' ? next.role : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleCreate = (e: FormEvent) => {
        e.preventDefault();
        createForm.post(storeUser().url, {
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset('name', 'email', 'password', 'rank', 'unit', 'phone');
            },
        });
    };

    const openEdit = (u: ManagedUser) => {
        setEditingUser(u);
        editForm.setData({
            name: u.name,
            role: u.role,
            is_active: u.is_active,
            rank: u.rank ?? '',
            unit: u.unit ?? '',
            phone: u.phone ?? '',
        });
    };

    const handleEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;
        editForm.patch(updateUser(editingUser.id).url, {
            preserveScroll: true,
            onSuccess: () => setEditingUser(null),
        });
    };

    const toggleActive = (u: ManagedUser) => {
        router.patch(
            updateUser(u.id).url,
            {
                name: u.name,
                role: u.role,
                is_active: !u.is_active,
                rank: u.rank ?? '',
                unit: u.unit ?? '',
                phone: u.phone ?? '',
            },
            { preserveScroll: true },
        );
    };

    const removeUser = (u: ManagedUser) => {
        if (!window.confirm(`Remove user account ${u.name}?`)) return;
        router.delete(destroyUser(u.id).url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="User Account Management" />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Heading
                        variant="small"
                        title="User & Client Account Management"
                        description="Manage client and administrator accounts, roles, unit assignments, and application access"
                    />
                    <Button size="sm" onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-1.5 size-4" />
                        Add User
                    </Button>
                </div>

                <div className="flex flex-wrap gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search: searchText });
                        }}
                        className="relative flex-1 min-w-56"
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder="Search name, email, unit, rank..."
                            className="pl-8"
                        />
                    </form>
                    <div className="w-40">
                        <Select
                            value={filters.role}
                            onValueChange={(v) => applyFilter({ role: v })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Roles</SelectItem>
                                {roles.map((r) => (
                                    <SelectItem
                                        key={r}
                                        value={r}
                                        className="capitalize"
                                    >
                                        {r}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <Card>
                    <CardContent className="overflow-x-auto p-0">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Account</th>
                                    <th className="px-4 py-3">Unit / Rank</th>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Access</th>
                                    <th className="px-4 py-3">Activity</th>
                                    <th className="px-4 py-3 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {users.map((u) => (
                                    <tr key={u.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold">
                                                {u.name}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {u.email}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>{u.rank || '—'}</div>
                                            <div className="text-muted-foreground">
                                                {u.unit || 'Unassigned'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant={
                                                    u.role === 'admin'
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                                className="gap-1 capitalize"
                                            >
                                                {u.role === 'admin' && (
                                                    <ShieldCheck className="size-3" />
                                                )}
                                                {u.role}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant="outline"
                                                className={
                                                    u.is_active
                                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                        : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                                                }
                                            >
                                                {u.is_active
                                                    ? 'Active'
                                                    : 'Suspended'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {u.services_count} services ·{' '}
                                            {u.service_requests_count} requests
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8"
                                                    onClick={() => openEdit(u)}
                                                    title="Edit user"
                                                >
                                                    <Pencil className="size-3.5" />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8"
                                                    onClick={() =>
                                                        toggleActive(u)
                                                    }
                                                    title={
                                                        u.is_active
                                                            ? 'Suspend access'
                                                            : 'Restore access'
                                                    }
                                                >
                                                    {u.is_active ? (
                                                        <UserX className="size-3.5 text-amber-600" />
                                                    ) : (
                                                        <UserCheck className="size-3.5 text-emerald-600" />
                                                    )}
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8 text-destructive"
                                                    onClick={() =>
                                                        removeUser(u)
                                                    }
                                                    title="Delete user"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>

            {/* Create User Modal */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Create User Account</DialogTitle>
                        <DialogDescription>
                            Provision a new client or administrator account.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="cu-name">Full Name</Label>
                            <Input
                                id="cu-name"
                                value={createForm.data.name}
                                onChange={(e) =>
                                    createForm.setData('name', e.target.value)
                                }
                                required
                            />
                            <InputError message={createForm.errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cu-email">Email</Label>
                            <Input
                                id="cu-email"
                                type="email"
                                value={createForm.data.email}
                                onChange={(e) =>
                                    createForm.setData('email', e.target.value)
                                }
                                required
                            />
                            <InputError message={createForm.errors.email} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cu-pass">Temporary Password</Label>
                            <Input
                                id="cu-pass"
                                type="password"
                                value={createForm.data.password}
                                onChange={(e) =>
                                    createForm.setData(
                                        'password',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                            <InputError message={createForm.errors.password} />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="grid gap-2">
                                <Label>Role</Label>
                                <Select
                                    value={createForm.data.role}
                                    onValueChange={(v) =>
                                        createForm.setData('role', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="client">
                                            Client
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cu-rank">Rank</Label>
                                <Input
                                    id="cu-rank"
                                    value={createForm.data.rank}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'rank',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cu-unit">Unit</Label>
                                <Input
                                    id="cu-unit"
                                    value={createForm.data.unit}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'unit',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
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
                                Create Account
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit User Modal */}
            <Dialog
                open={editingUser !== null}
                onOpenChange={(o) => !o && setEditingUser(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Edit Account — {editingUser?.name}
                        </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleEdit} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="eu-name">Name</Label>
                            <Input
                                id="eu-name"
                                value={editForm.data.name}
                                onChange={(e) =>
                                    editForm.setData('name', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Role</Label>
                                <Select
                                    value={editForm.data.role}
                                    onValueChange={(v) =>
                                        editForm.setData('role', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="client">
                                            Client
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Access Status</Label>
                                <Select
                                    value={
                                        editForm.data.is_active
                                            ? 'active'
                                            : 'suspended'
                                    }
                                    onValueChange={(v) =>
                                        editForm.setData(
                                            'is_active',
                                            v === 'active',
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="suspended">
                                            Suspended
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="eu-rank">Rank</Label>
                                <Input
                                    id="eu-rank"
                                    value={editForm.data.rank}
                                    onChange={(e) =>
                                        editForm.setData('rank', e.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="eu-unit">Unit</Label>
                                <Input
                                    id="eu-unit"
                                    value={editForm.data.unit}
                                    onChange={(e) =>
                                        editForm.setData('unit', e.target.value)
                                    }
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingUser(null)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={editForm.processing}>
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

UsersSettings.layout = {
    breadcrumbs: [
        {
            title: 'User Accounts',
            href: usersIndex(),
        },
    ],
};
