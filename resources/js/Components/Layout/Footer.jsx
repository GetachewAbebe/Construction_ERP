import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';

export default function Footer({ homeUrl = '/', role, profileUrl, approvals = 0 }) {
    const year = new Date().getFullYear();

    return (
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 print:hidden no-print">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                        Natanem Engineering &amp; Construction PLC
                    </span>
                    <span aria-hidden>·</span>
                    <span>&copy; {year}</span>
                    {role && (
                        <>
                            <span aria-hidden>·</span>
                            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden />
                                {role} workspace
                            </span>
                        </>
                    )}
                </div>

                <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link href={homeUrl} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                        Dashboard
                    </Link>
                    <Link href="/approvals" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                        Approvals{approvals > 0 ? ` (${approvals})` : ''}
                    </Link>
                    <Link href="/notifications" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                        Notifications
                    </Link>
                    {profileUrl && (
                        <Link href={profileUrl} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                            My profile
                        </Link>
                    )}
                    <span className="hidden md:inline text-slate-400 dark:text-slate-500 tabular-nums">
                        <CalendarDate date={new Date()} />
                    </span>
                </nav>
            </div>
        </footer>
    );
}

