import { useCallback, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Bell, ChevronDown, LogOut, Menu, Moon, Plus, Sun, User as UserIcon } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import CalendarToggle from '@/Components/CalendarToggle';
import { handleLogout } from '@/Components/Layout/helpers';
import useDismiss from '@/hooks/useDismiss';

const iconButton = 'relative flex w-9 h-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
const panel = 'absolute right-0 top-full z-50 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 text-sm shadow-lg';
const row = 'flex w-full items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';

function CreateMenu({ entries }) {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);
    const ref = useDismiss(open, close);

    return (
        <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">
                <Plus className="w-4 h-4" aria-hidden /><span className="hidden sm:inline">New</span>
            </button>
            {open && (
                <div role="menu" className={`${panel} w-48`}>
                    {entries.map(([label, href]) => <Link key={href} role="menuitem" href={href} onClick={close} className={row}>{label}</Link>)}
                </div>
            )}
        </div>
    );
}

function UserMenu({ user, role, profileUrl }) {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);
    const ref = useDismiss(open, close);
    const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || 'U';

    return (
        <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Account" className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                <span className="flex w-8 h-8 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-100">{initials}</span>
                <ChevronDown className="hidden sm:block w-4 h-4 text-slate-400" aria-hidden />
            </button>
            {open && (
                <div role="menu" className={`${panel} w-60`}>
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{user?.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">{role}</div>
                    </div>
                    <div className="px-3.5 py-2 md:hidden"><CalendarToggle /></div>
                    <Link role="menuitem" href={profileUrl} onClick={close} className={row}><UserIcon className="w-4 h-4" aria-hidden />My profile</Link>
                    <button type="button" role="menuitem" onClick={handleLogout} className={row}><LogOut className="w-4 h-4" aria-hidden />Sign out</button>
                </div>
            )}
        </div>
    );
}

export default function Topbar({ user, role, profileUrl, unread, create, theme, onMenu }) {
    return (
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 print:hidden no-print">
            <button type="button" onClick={onMenu} aria-label="Open menu" className={`${iconButton} lg:hidden -ml-2`}><Menu className="w-5 h-5" /></button>
            <div className="flex-1 min-w-0 truncate text-sm text-slate-500 dark:text-slate-400">
                <span className="lg:hidden font-semibold text-slate-900 dark:text-white">Natanem ERP</span>
                <span className="hidden lg:inline"><CalendarDate date={new Date()} /></span>
            </div>
            <div className="hidden md:block"><CalendarToggle /></div>
            {create.length > 0 && <CreateMenu entries={create} />}
            <Link href="/notifications" aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`} className={iconButton}>
                <Bell className="w-5 h-5" />
                {unread > 0 && <span className="absolute top-1 right-1 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white">{unread > 99 ? '99+' : unread}</span>}
            </Link>
            <button type="button" onClick={theme.toggle} aria-label={theme.dark ? 'Use light theme' : 'Use dark theme'} className={iconButton}>
                {theme.dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <UserMenu user={user} role={role} profileUrl={profileUrl} />
        </header>
    );
}
