import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <AppLogoIcon className="size-10 shrink-0 object-contain" />
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate leading-tight font-semibold">
                    {name || 'IMAF Services Tracker'}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                    IMAF Services Tracker v1.0.0
                </span>
            </div>
        </>
    );
}
