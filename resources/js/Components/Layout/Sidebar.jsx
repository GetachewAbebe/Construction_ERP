import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Building2, ChevronDown, X } from 'lucide-react';

const entryClass = (active) => (active
    ? 'bg-blue-700 text-white font-semibold'
    : 'text-slate-300 hover:bg-slate-800 hover:text-white');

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
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-slate-800 hover:text-white ${containsActive ? 'text-white font-semibold' : 'text-slate-300'}`}
            >
                <Icon className="w-4.5 h-4.5 shrink-0 text-slate-400" aria-hidden />
                <span className="flex-1 text-left">{group.label}</span>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
            </button>
            {open && (
                <ul className="mt-0.5 mb-1 space-y-0.5 pl-9">
                    {group.items.map((entry) => (
                        <li key={entry.href}>
                            <Link href={entry.href} onClick={onNavigate} aria-current={entry.active ? 'page' : undefined} className={`block rounded-lg px-3 py-1.5 text-sm ${entryClass(entry.active)}`}>
                                {entry.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/** Fixed beside the page on desktop; a drawer on smaller screens. */
export default function Sidebar({ navigation, approvals = 0, homeUrl, role, open, onClose }) {
    return (
        <>
            {open && <button type="button" aria-label="Close menu" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />}
            <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 dark:bg-slate-950 dark:border-r dark:border-slate-800 transition-transform print:hidden no-print lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-14 items-center justify-between px-4 border-b border-slate-800 shrink-0">
                    <Link href={homeUrl} className="flex items-center gap-2.5 text-white font-bold">
                        <span className="flex w-8 h-8 items-center justify-center rounded-lg bg-blue-700"><Building2 className="w-4.5 h-4.5" aria-hidden /></span>
                        <span className="leading-tight">
                            <span className="block text-sm font-semibold tracking-tight">Natanem ERP</span>
                            <span className="block text-[10px] font-normal text-slate-400">Engineering &amp; Construction</span>
                        </span>
                    </Link>
                    <button type="button" onClick={onClose} aria-label="Close menu" className="p-1 text-slate-400 hover:text-white lg:hidden"><X className="w-5 h-5" /></button>
                </div>

                <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
                    {navigation.top.map((entry) => {
                        const Icon = entry.icon;
                        return (
                            <Link key={entry.href} href={entry.href} onClick={onClose} aria-current={entry.active ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${entryClass(entry.active)}`}>
                                <Icon className={`w-4.5 h-4.5 shrink-0 ${entry.active ? '' : 'text-slate-400'}`} aria-hidden />
                                <span className="flex-1">{entry.label}</span>
                                {entry.badge && approvals > 0 && <span className="rounded-full bg-amber-400 px-2 text-xs font-bold text-slate-900">{approvals}</span>}
                            </Link>
                        );
                    })}
                    <div className="pt-2 mt-2 border-t border-slate-800 space-y-0.5">
                        {navigation.groups.map((group) => <Group key={group.label} group={group} onNavigate={onClose} />)}
                    </div>
                </nav>

                {role && (
                    <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
                        <span className="inline-flex items-center gap-2 truncate">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden />
                            <span className="truncate">{role}</span>
                        </span>
                    </div>
                )}
            </aside>
        </>
    );
}
