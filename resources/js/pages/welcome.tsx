import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Bell,
    CalendarDays,
    ClipboardCheck,
    ShieldCheck,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { dashboard, login, register } from '@/routes';

export default function Welcome() {
    const { auth } = usePage<{ auth: { user: unknown } }>().props;

    return (
        <>
            <Head title="IMAF Services Tracker" />
            <div className="min-h-screen bg-slate-950 text-slate-100">
                <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
                    <div className="flex items-center gap-3">
                        <AppLogoIcon className="size-14 shrink-0 object-contain" />
                        <div>
                            <div className="text-base font-bold tracking-tight">
                                IMAF Services Tracker
                            </div>
                            <div className="text-xs text-slate-400">
                                Military Services & Equipment Command v1.0.0
                            </div>
                        </div>
                    </div>

                    <nav className="flex items-center gap-3">
                        {auth?.user ? (
                            <Button
                                asChild
                                className="bg-emerald-600 hover:bg-emerald-500"
                            >
                                <Link href={dashboard()}>
                                    Open Command Dashboard
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button
                                    variant="ghost"
                                    asChild
                                    className="text-slate-200 hover:bg-slate-800 hover:text-white"
                                >
                                    <Link href={login()}>Log in</Link>
                                </Button>
                                <Button
                                    asChild
                                    className="bg-emerald-600 hover:bg-emerald-500"
                                >
                                    <Link href={register()}>
                                        Create Account
                                    </Link>
                                </Button>
                            </>
                        )}
                    </nav>
                </header>

                <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
                    <div className="grid items-center gap-12 lg:grid-cols-12">
                        <div className="space-y-6 lg:col-span-7">
                            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                                <Activity className="size-3.5" />
                                Real-Time Military Service & Readiness Tracking
                            </div>

                            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                                Unified Monitoring for Military Services, Assets
                                & Dispatch
                            </h1>

                            <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                                Track vehicles, equipment, facilities,
                                personnel, and weapons across every operational
                                status. Schedule dispatches and maintenance,
                                manage client service requests in real time, and
                                export compliance reports to CSV or PDF.
                            </p>

                            <div className="flex flex-wrap gap-3 pt-2">
                                {auth?.user ? (
                                    <Button
                                        size="lg"
                                        asChild
                                        className="bg-emerald-600 hover:bg-emerald-500"
                                    >
                                        <Link href={dashboard()}>
                                            Go to Dashboard
                                        </Link>
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            size="lg"
                                            asChild
                                            className="bg-emerald-600 hover:bg-emerald-500"
                                        >
                                            <Link href={login()}>
                                                Sign In to Command Portal
                                            </Link>
                                        </Button>
                                        <Button
                                            size="lg"
                                            variant="outline"
                                            asChild
                                            className="border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"
                                        >
                                            <Link href={register()}>
                                                Client Registration
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
                            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                                <ShieldCheck className="mb-3 size-6 text-emerald-400" />
                                <h2 className="font-semibold text-white">
                                    Asset & Service Registry
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                    Vehicles, equipment, firing ranges,
                                    personnel, and weapons with pictures,
                                    locations, and 7 status states.
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                                <Bell className="mb-3 size-6 text-amber-400" />
                                <h2 className="font-semibold text-white">
                                    Live Status Alerts
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                    Instant notifications for status changes,
                                    damage reports, maintenance events, and
                                    external telemetry syncs.
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                                <CalendarDays className="mb-3 size-6 text-sky-400" />
                                <h2 className="font-semibold text-white">
                                    Dispatch & Maintenance Calendar
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                    Monitor availability, schedule dispatches
                                    and maintenance windows, and track exact
                                    return timestamps.
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                                <ClipboardCheck className="mb-3 size-6 text-teal-400" />
                                <h2 className="font-semibold text-white">
                                    Client Requests & Reports
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                    Request services, track progress live,
                                    report issues, and export operational
                                    metrics to CSV or PDF.
                                </p>
                            </div>
                        </div>
                    </div>

                    <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                            <BarChart3 className="size-4 text-emerald-500" />
                            <span>
                                IMAF Services Tracker v1.0.0 — Monitoring System
                                to Track Military Services and Equipment
                            </span>
                        </div>
                        <div>Author: Eleazar Federio</div>
                    </footer>
                </main>
            </div>
        </>
    );
}
