import { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import Footer from '@/Components/Layout/Footer';
import Messages from '@/Components/Layout/Messages';
import { navigationFor } from '@/Components/Layout/navigation';
import Sidebar from '@/Components/Layout/Sidebar';
import Topbar from '@/Components/Layout/Topbar';
import useRole from '@/hooks/useRole';
import useTheme from '@/hooks/useTheme';

export default function AuthenticatedLayout({ title, children }) {
    const { props, url } = usePage();
    const { counts, flash, errors } = props;
    const { user, area, label } = useRole();
    const theme = useTheme();
    const [menuOpen, setMenuOpen] = useState(false);
    const navigation = navigationFor(area, url);
    const homeUrl = `/${area ?? ''}`;
    const profileUrl = `/${area ?? 'admin'}/profile`;
    const approvals = counts?.approvals ?? 0;

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
            <Head title={title ? `${title} — Natanem Engineering` : 'Natanem Engineering ERP'} />
            <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:m-2 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm">
                Skip to content
            </a>

            <Sidebar
                navigation={navigation}
                approvals={approvals}
                homeUrl={homeUrl}
                user={user}
                role={label}
                profileUrl={profileUrl}
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
            />

            <div className="min-h-screen flex flex-col lg:pl-64 print:pl-0">
                <Topbar
                    user={user}
                    role={label}
                    homeUrl={homeUrl}
                    profileUrl={profileUrl}
                    title={title}
                    navigation={navigation}
                    approvals={approvals}
                    unread={counts?.unreadNotifications ?? 0}
                    create={navigation.create}
                    theme={theme}
                    onMenu={() => setMenuOpen(true)}
                />
                <main id="content" className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
                    <Messages flash={flash} errors={errors} />
                    {children}
                </main>
                <Footer
                    homeUrl={homeUrl}
                    area={area}
                    role={label}
                    profileUrl={profileUrl}
                    approvals={approvals}
                    unread={counts?.unreadNotifications ?? 0}
                />
            </div>
        </div>
    );
}
