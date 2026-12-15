import { Head, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInitials } from '@/hooks/use-initials';
import { edit, update as updateProfile } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const getInitials = useInitials();
    const form = useForm<{
        _method: 'patch';
        name: string;
        email: string;
        rank: string;
        unit: string;
        phone: string;
        avatar: File | null;
    }>({
        _method: 'patch',
        name: auth.user.name,
        email: auth.user.email,
        rank: auth.user.rank ?? '',
        unit: auth.user.unit ?? '',
        phone: auth.user.phone ?? '',
        avatar: null,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(updateProfile().url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('avatar'),
        });
    };

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Update your profile information and picture"
                />

                <form onSubmit={submit} className="space-y-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <Avatar className="size-16">
                            <AvatarImage
                                src={auth.user.avatar ?? undefined}
                                alt={auth.user.name}
                            />
                            <AvatarFallback>
                                {getInitials(auth.user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid min-w-0 flex-1 gap-2">
                            <Label htmlFor="avatar">Profile picture</Label>
                            <Input
                                id="avatar"
                                name="avatar"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(event) =>
                                    form.setData(
                                        'avatar',
                                        event.target.files?.[0] ?? null,
                                    )
                                }
                            />
                            <p className="text-xs text-muted-foreground">
                                JPEG, PNG, or WebP; maximum 2 MB.
                            </p>
                            <InputError message={form.errors.avatar} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="name">Name</Label>

                        <Input
                            id="name"
                            className="mt-1 block w-full"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            name="name"
                            required
                            autoComplete="name"
                            placeholder="Full name"
                        />

                        <InputError
                            className="mt-2"
                            message={form.errors.name}
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Email address</Label>

                        <Input
                            id="email"
                            type="email"
                            className="mt-1 block w-full"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                            name="email"
                            required
                            autoComplete="username"
                            placeholder="Email address"
                        />

                        <InputError
                            className="mt-2"
                            message={form.errors.email}
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="rank">Rank</Label>
                            <Input
                                id="rank"
                                name="rank"
                                value={form.data.rank}
                                onChange={(event) =>
                                    form.setData('rank', event.target.value)
                                }
                                placeholder="e.g. CPT, SGT"
                            />
                            <InputError message={form.errors.rank} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="unit">Unit / Command</Label>
                            <Input
                                id="unit"
                                name="unit"
                                value={form.data.unit}
                                onChange={(event) =>
                                    form.setData('unit', event.target.value)
                                }
                                placeholder="e.g. 1st Armored Div"
                            />
                            <InputError message={form.errors.unit} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="phone">Contact Phone</Label>
                            <Input
                                id="phone"
                                name="phone"
                                value={form.data.phone}
                                onChange={(event) =>
                                    form.setData('phone', event.target.value)
                                }
                                placeholder="+1 555-0100"
                            />
                            <InputError message={form.errors.phone} />
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <Button
                            disabled={form.processing}
                            data-test="update-profile-button"
                        >
                            Save
                        </Button>
                    </div>
                </form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
