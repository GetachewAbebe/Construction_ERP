import { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Edit3,
    CheckCircle2,
    ArrowLeft
} from 'lucide-react';
import useRole from '@/hooks/useRole';
import ProfilePanels from '@/Components/Profile/ProfilePanels';
import ProfileSidebar from '@/Components/Profile/ProfileSidebar';

export default function Show({ user = {}, status }) {
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'edit' | 'security'
    const [copied, setCopied] = useState(false);

    const initials = user?.name
        ? user.name.split(' ').filter(Boolean).map(p => p[0]).join('').slice(0, 2).toUpperCase()
        : 'U';

    const avatarUrl = user?.employee?.profile_picture_url || user?.profile_picture_url;

    // Form for In-Place Editing
    const { data: editData, setData: setEditData, post, processing, errors, reset } = useForm({
        _method: 'PUT',
        name: user?.name || '',
        email: user?.email || '',
        phone_number: user?.phone_number || '',
        profile_picture: null,
        password: '',
        password_confirmation: '',
    });

    const [avatarPreview, setAvatarPreview] = useState(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setEditData('profile_picture', file);
            setAvatarPreview(URL.createObjectURL(file));
        }
    };

    // Profile pages show the signed-in user's own profile.
    const { isHr, isInventory, isFinance } = useRole();

    const dashboardUrl = (() => {
        if (isHr) return '/hr';
        if (isInventory) return '/inventory';
        if (isFinance) return '/finance';
        return '/admin';
    })();

    const profileUpdateUrl = (() => {
        if (isHr) return '/hr/profile/update';
        if (isInventory) return '/inventory/profile/update';
        if (isFinance) return '/finance/profile/update';
        return '/admin/profile/update';
    })();

    const handleSaveProfile = (e) => {
        e.preventDefault();
        post(profileUpdateUrl, {
            preserveScroll: true,
            onSuccess: () => {
                reset('password', 'password_confirmation');
                setActiveTab('overview');
            },
        });
    };

    const handleCopyEmail = () => {
        if (user?.email) {
            navigator.clipboard.writeText(user.email);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const responsibilities = user?.responsibilities ?? [];

    return (
        <AuthenticatedLayout title="Executive User Profile">
            <div className="space-y-6 max-w-7xl mx-auto">
                {/* TOP BREADCRUMB & BACK LINK */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs">
                        <Link
                            href={dashboardUrl}
                            className="inline-flex items-center gap-1.5 font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Dashboard</span>
                        </Link>
                        <span className="text-slate-300 dark:text-slate-700">/</span>
                        <span className="text-slate-500 dark:text-slate-400">Account Identity</span>
                        <span className="text-slate-300 dark:text-slate-700">/</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400">Profile Overview</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setActiveTab('edit')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-xs shadow-sm transition-all cursor-pointer ${
                                activeTab === 'edit'
                                    ? 'bg-blue-600 text-white shadow-blue-600/30 ring-2 ring-blue-500/50'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Profile</span>
                        </button>
                    </div>
                </div>

                {/* STATUS ALERT */}
                {status && (
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-3 shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{status}</span>
                    </div>
                )}

                {/* MAIN SPLIT GRID */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: IDENTITY CARD & TAB SELECTOR (4 COLS) */}
                    <ProfileSidebar
                        activeTab={activeTab}
                        avatarPreview={avatarPreview}
                        avatarUrl={avatarUrl}
                        initials={initials}
                        setActiveTab={setActiveTab}
                        user={user}
                    />

                    {/* RIGHT COLUMN: TABBED PANELS (8 COLS) */}
                    <ProfilePanels
                        activeTab={activeTab}
                        avatarPreview={avatarPreview}
                        avatarUrl={avatarUrl}
                        copied={copied}
                        editData={editData}
                        errors={errors}
                        handleCopyEmail={handleCopyEmail}
                        handleFileChange={handleFileChange}
                        handleSaveProfile={handleSaveProfile}
                        initials={initials}
                        processing={processing}
                        responsibilities={responsibilities}
                        setActiveTab={setActiveTab}
                        setEditData={setEditData}
                        user={user}
                    />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
