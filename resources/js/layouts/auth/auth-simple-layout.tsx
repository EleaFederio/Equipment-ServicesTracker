import { Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { mode, portal } = usePage<{
        mode?: 'login' | 'signup';
        portal?: 'client' | 'command';
    }>().props;
    const isCommandPortal = portal === 'command';
    const isSignup = mode === 'signup' && !isCommandPortal;
    const heading =
        isCommandPortal && title?.toLowerCase().includes('sign in')
            ? 'Command portal access'
            : title;
    const subheading =
        isCommandPortal && title?.toLowerCase().includes('sign in')
            ? 'Sign in with an authorized administrator account.'
            : description;

    return (
        <div
            className={`relative min-h-svh overflow-hidden px-4 py-8 sm:px-6 lg:px-8 ${
                isCommandPortal
                    ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white'
                    : isSignup
                      ? 'bg-gradient-to-br from-amber-50 via-white to-orange-100 text-slate-950'
                      : 'bg-gradient-to-br from-sky-50 via-white to-emerald-100 text-slate-950'
            }`}
        >
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-28 -right-24 size-96 rounded-full blur-3xl ${
                    isCommandPortal
                        ? 'bg-emerald-400/10'
                        : isSignup
                          ? 'bg-orange-300/40'
                          : 'bg-cyan-300/40'
                }`}
            />
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-40 -left-24 size-[28rem] rounded-full blur-3xl ${
                    isCommandPortal
                        ? 'bg-blue-500/10'
                        : isSignup
                          ? 'bg-amber-300/30'
                          : 'bg-emerald-300/30'
                }`}
            />

            <main className="relative mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
                <section className="mx-auto w-full max-w-xl">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-3 font-semibold"
                    >
                        <AppLogoIcon className="size-14 shrink-0 object-contain" />
                        <span className="text-base tracking-tight">
                            IMAF Services Tracker
                        </span>
                    </Link>

                    <div className="mt-9 space-y-5 sm:mt-14">
                        <div
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold tracking-[0.16em] ${
                                isCommandPortal
                                    ? 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200'
                                    : isSignup
                                      ? 'border-amber-800/10 bg-white/70 text-amber-800'
                                      : 'border-emerald-800/10 bg-white/70 text-emerald-800'
                            }`}
                        >
                            <span
                                className={`size-2 rounded-full ${
                                    isCommandPortal
                                        ? 'bg-emerald-300'
                                        : isSignup
                                          ? 'bg-amber-600'
                                          : 'bg-emerald-600'
                                }`}
                            />
                            {isCommandPortal
                                ? 'COMMAND PORTAL'
                                : 'CLIENT PORTAL'}
                        </div>

                        <div className="space-y-4">
                            <h2
                                className={`max-w-lg text-3xl leading-tight font-semibold tracking-tight sm:text-4xl ${
                                    isCommandPortal
                                        ? 'text-white'
                                        : 'text-slate-950'
                                }`}
                            >
                                {isCommandPortal
                                    ? 'Operational readiness, in one command view.'
                                    : isSignup
                                      ? 'Get started with the client portal.'
                                      : 'Service access and updates, made simple.'}
                            </h2>
                            <p
                                className={`max-w-lg text-base leading-7 ${
                                    isCommandPortal
                                        ? 'text-slate-300'
                                        : 'text-slate-600'
                                }`}
                            >
                                {isCommandPortal
                                    ? 'A secure workspace for command staff to oversee readiness, coordinate activity, and respond to service changes.'
                                    : isSignup
                                      ? 'Create a client account to request services, follow progress, and share feedback with your operations team.'
                                      : 'Sign in to request services, follow progress, and share feedback with your operations team.'}
                            </p>
                        </div>

                        <div
                            className={`hidden max-w-md rounded-2xl border p-4 text-sm leading-6 sm:block ${
                                isCommandPortal
                                    ? 'border-white/10 bg-white/5 text-slate-300'
                                    : 'border-emerald-900/10 bg-white/60 text-slate-600'
                            }`}
                        >
                            {isCommandPortal
                                ? 'Administrator access is restricted to authorized command accounts.'
                                : isSignup
                                  ? 'Client accounts provide access to service requests and updates.'
                                  : 'New to the client portal? Create an account to get started.'}
                        </div>
                    </div>
                </section>

                <section className="mx-auto w-full max-w-md">
                    <div
                        className={`overflow-hidden rounded-3xl border bg-white shadow-2xl shadow-slate-950/10 ${
                            isCommandPortal
                                ? 'border-white/20'
                                : isSignup
                                  ? 'border-amber-100'
                                  : 'border-white/80'
                        }`}
                    >
                        <div
                            className={`h-1.5 ${
                                isCommandPortal
                                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                                    : isSignup
                                      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                      : 'bg-gradient-to-r from-sky-500 to-emerald-500'
                            }`}
                        />
                        <div className="px-6 py-7 sm:px-9 sm:py-9">
                            <div className="mb-7 space-y-2">
                                <p
                                    className={`text-xs font-semibold tracking-[0.16em] ${
                                        isCommandPortal
                                            ? 'text-emerald-700'
                                            : isSignup
                                              ? 'text-amber-700'
                                              : 'text-sky-700'
                                    }`}
                                >
                                    {isCommandPortal
                                        ? 'COMMAND ACCESS'
                                        : 'CLIENT ACCESS'}
                                </p>
                                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                                    {heading}
                                </h1>
                                <p className="text-sm leading-6 text-slate-600">
                                    {subheading}
                                </p>
                            </div>
                            {children}
                        </div>
                    </div>
                    <p
                        className={`mt-5 text-center text-xs ${
                            isCommandPortal
                                ? 'text-slate-400'
                                : 'text-slate-500'
                        }`}
                    >
                        Secure access · IMAF Services Tracker
                    </p>
                </section>
            </main>
        </div>
    );
}
