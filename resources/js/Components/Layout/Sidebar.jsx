import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronDown, X } from 'lucide-react';

const entryClass = (active) => (active
    ? 'bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white');

/** The Natanem mark and wordmark, as on the logo. */
export function Brand({ href, className = '' }) {
    return (
        <Link href={href} aria-label="Natanem Engineering — home" className={`flex items-center gap-3 ${className}`}>
            <span className="flex shrink-0 items-center justify-center rounded-md dark:bg-white dark:px-1 dark:py-0.5">
                <img src="/images/natanem-mark.png" alt="" width="46" height="27" className="h-7 w-auto" />
            </span>
            <span className="flex flex-col leading-none">
                <span className="text-[15px] font-bold tracking-[0.22em] text-blue-700 dark:text-blue-200">NATANEM</span>
                <span className="mt-1 text-[10px] font-semibold tracking-[0.32em] text-steel-500 dark:text-slate-400">ENGINEERING</span>
            </span>
        </Link>
    );
}

function Group({ group, onNavigate }) {
    const containsActive = group.items.some((entry) => entry.active);
    const [open, setOpen] = useState(containsActive);
    const Icon = group.icon;

    return (
        <div>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${containsActive
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'}`}
            >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${containsActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-400'}`} aria-hidden />
                <span className="flex-1 text-left">{group.label}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
            </button>
            {open && (
                <ul className="mt-0.5 mb-1.5 space-y-0.5 pl-9">
                    {group.items.map((entry) => (
                        <li key={entry.href}>
                            <Link href={entry.href} onClick={onNavigate} aria-current={entry.active ? 'page' : undefined} className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${entryClass(entry.active)}`}>
                                {entry.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function initials(name) {
    return String(name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

/** Fixed beside the page on desktop; a drawer on smaller screens. */
export default function Sidebar({ navigation, approvals = 0, homeUrl, user, role, profileUrl, open, onClose }) {
    return (
        <>
            {open && <button type="button" aria-label="Close menu" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />}
            <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-transform print:hidden no-print lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-16 shrink-0 items-center justify-between px-5">
                    <Brand href={homeUrl} />
                    <button type="button" onClick={onClose} aria-label="Close menu" className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white lg:hidden"><X className="w-5 h-5" /></button>
                </div>

                <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-3 pt-2 space-y-0.5">
                    {navigation.top.map((entry) => {
                        const Icon = entry.icon;
                        return (
                            <Link key={entry.href} href={entry.href} onClick={onClose} aria-current={entry.active ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${entryClass(entry.active)}`}>
                                <Icon className={`w-4.5 h-4.5 shrink-0 ${entry.active ? '' : 'text-slate-400'}`} aria-hidden />
                                <span className="flex-1">{entry.label}</span>
                                {entry.badge && approvals > 0 && <span className="min-w-6 rounded-full bg-blue-700 px-2 py-0.5 text-center text-xs font-bold text-white">{approvals}</span>}
                            </Link>
                        );
                    })}
                    <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 space-y-0.5">
                        {navigation.groups.map((group) => <Group key={group.label} group={group} onNavigate={onClose} />)}
                    </div>
                </nav>

                {user && (
                    <Link href={profileUrl} onClick={onClose} className="m-3 flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{initials(user.name)}</span>
                        <span className="min-w-0 leading-tight">
                            <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{user.name}</span>
                            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{role}</span>
                        </span>
                    </Link>
                )}
            </aside>
        </>
    );
}
