import { useCallback, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    Bell,
    Building2,
    CalendarDays,
    CheckSquare,
    ChevronDown,
    ChevronRight,
    LogOut,
    Menu,
    Moon,
    Plus,
    Sun,
    User as UserIcon,
} from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import CalendarToggle from '@/Components/CalendarToggle';
import { handleLogout } from '@/Components/Layout/helpers';
import useDismiss from '@/hooks/useDismiss';

const iconButton =
    'relative flex w-9 h-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';
const panel =
    'absolute right-0 top-full z-50 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-sm shadow-lg';
const row =
    'flex w-full items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left';

function resolveBreadcrumbs(navigation, title) {
    if (!navigation) {
        return { group: null, page: title || null };
    }

    const activeTop = navigation.top?.find((entry) => entry.active);
    if (activeTop) {
        return { group: null, page: activeTop.label };
    }

    for (const group of navigation.groups ?? []) {
        const activeItem = group.items?.find((entry) => entry.active);
        if (activeItem) {
            return { group: group.label, page: activeItem.label };
        }
    }

    return { group: null, page: title || null };
}

function CreateMenu({ entries }) {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);
    const ref = useDismiss(open, close);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
                <Plus className="w-4 h-4" aria-hidden />
                <span className="hidden sm:inline">New</span>
            </button>
            {open && (
                <div role="menu" className={`${panel} w-52`}>
                    <div className="px-3.5 py-1 text-[11px] font-medium text-slate-400">Quick create</div>
                    {entries.map(([label, href]) => (
                        <Link key={href} role="menuitem" href={href} onClick={close} className={row}>
                            <Plus className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                            <span>{label}</span>
                        </Link>
                    ))}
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
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Account"
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
                <span className="flex w-8 h-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100 shrink-0">
                    {initials}
                </span>
                <span className="hidden xl:flex flex-col items-start leading-tight text-left max-w-[140px]">
                    <span className="text-xs font-medium text-slate-900 dark:text-white truncate w-full">
                        {user?.name}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
                        {role}
                    </span>
                </span>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
            </button>
            {open && (
                <div role="menu" className={`${panel} w-64`}>
                    <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{user?.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{role}</div>
                    </div>
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 md:hidden">
                        <CalendarToggle />
                    </div>
                    <Link role="menuitem" href={profileUrl} onClick={close} className={row}>
                        <UserIcon className="w-4 h-4 text-slate-400" aria-hidden />
                        <span>My profile</span>
                    </Link>
                    <button type="button" role="menuitem" onClick={handleLogout} className={row}>
                        <LogOut className="w-4 h-4 text-slate-400" aria-hidden />
                        <span>Sign out</span>
                    </button>
                </div>
            )}
        </div>
    );
}

export default function Topbar({
    user,
    role,
    homeUrl = '/',
    profileUrl,
    title,
    navigation,
    approvals = 0,
    unread = 0,
    create = [],
    theme,
    onMenu,
}) {
    const crumb = resolveBreadcrumbs(navigation, title);

    return (
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 sm:px-6 print:hidden no-print">
            {/* Left: Mobile drawer trigger + Workspace breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
                <button
                    type="button"
                    onClick={onMenu}
                    aria-label="Open menu"
                    className={`${iconButton} lg:hidden -ml-2`}
                >
                    <Menu className="w-5 h-5" />
                </button>

                <Link
                    href={homeUrl}
                    className="flex lg:hidden items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white truncate"
                >
                    <span className="flex w-7 h-7 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
                        <Building2 className="w-4 h-4" aria-hidden />
                    </span>
                    <span className="truncate">{crumb.page || 'Natanem ERP'}</span>
                </Link>

                <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-1.5 text-xs min-w-0">
                    <Link
                        href={homeUrl}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
                    >
                        {role}
                    </Link>
                    {crumb.group && (
                        <>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                            <span className="text-slate-500 dark:text-slate-400 shrink-0">{crumb.group}</span>
                        </>
                    )}
                    {crumb.page && (
                        <>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                            <span className="font-medium text-slate-900 dark:text-white truncate">
                                {crumb.page}
                            </span>
                        </>
                    )}
                </nav>
            </div>

            {/* Right: Date/Calendar pill, Approvals badge, Quick create, Notifications, Theme & Account */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="hidden md:flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 pl-2.5 pr-1 py-0.5">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                        <CalendarDate date={new Date()} />
                    </span>
                    <CalendarToggle />
                </div>

                {approvals > 0 && (
                    <Link
                        href="/approvals"
                        title="Pending approvals"
                        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                    >
                        <CheckSquare className="w-3.5 h-3.5" aria-hidden />
                        <span className="tabular-nums">{approvals}</span>
                    </Link>
                )}

                {create.length > 0 && <CreateMenu entries={create} />}

                <Link
                    href="/notifications"
                    aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
                    className={iconButton}
                >
                    <Bell className="w-4.5 h-4.5" />
                    {unread > 0 && (
                        <span className="absolute top-1 right-1 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white tabular-nums">
                            {unread > 99 ? '99+' : unread}
                        </span>
                    )}
                </Link>

                <button
                    type="button"
                    onClick={theme.toggle}
                    aria-label={theme.dark ? 'Use light theme' : 'Use dark theme'}
                    className={iconButton}
                >
                    {theme.dark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
                </button>

                <UserMenu user={user} role={role} profileUrl={profileUrl} />
            </div>
        </header>
    );
}
