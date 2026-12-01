import { CheckCircle2, ChevronRight, Edit3, Shield, ShieldCheck, User } from 'lucide-react';

export default function ProfileSidebar({ activeTab, avatarPreview, avatarUrl, initials, setActiveTab, user }) {
    return (
        <div className="lg:col-span-4 space-y-5">
            {/* Profile Summary Card */}
            <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
                <div className="relative p-6 bg-gradient-to-br from-[#070d18] via-[#0c182b] to-[#14294a] text-white flex flex-col items-center text-center">
                    {/* Avatar with status ring */}
                    <div className="relative mb-4">
                        {avatarPreview || avatarUrl ? (
                            <img
                                src={avatarPreview || avatarUrl}
                                alt={user?.name}
                                className="w-24 h-24 rounded-3xl object-cover ring-4 ring-white/10 shadow-2xl"
                            />
                        ) : (
                            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 font-black text-3xl flex items-center justify-center ring-4 ring-white/10 shadow-2xl">
                                {initials}
                            </div>
                        )}
                        <span
                            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-white shadow-md"
                            title="Active Account"
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                    </div>

                    {/* Identity Information */}
                    <h2 className="text-xl font-extrabold text-white tracking-tight">
                        {user?.name || 'System User'}
                    </h2>
                    <p className="text-xs text-blue-200/80 mt-1 font-medium">
                        {user?.position || 'Authorized Personnel'}
                    </p>

                    <div className="flex items-center gap-2 mt-3">
                        <span className="px-3 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[11px] border border-blue-500/30">
                            {user?.role || (user?.roles && user.roles[0]) || 'Administrator'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[11px] border border-emerald-500/30">
                            {user?.status || 'Active'}
                        </span>
                    </div>

                    <div className="w-full mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                        <span className="text-[11px] text-slate-400">Account ID</span>
                        <span className="font-mono text-[11px] font-bold text-white bg-white/10 px-2 py-0.5 rounded-md">
                            #{String(user?.id || 1).padStart(5, '0')}
                        </span>
                    </div>
                </div>

                {/* Navigation Tabs (Vertical List) */}
                <div className="p-3 bg-slate-50/50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className={`w-full text-left flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'overview'
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <User className="w-4 h-4" />
                            <span>Profile Overview</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('edit')}
                        className={`w-full text-left flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'edit'
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <Edit3 className="w-4 h-4" />
                            <span>Edit Profile</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('security')}
                        className={`w-full text-left flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'security'
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="w-4 h-4" />
                            <span>Security &amp; Role</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                </div>
            </div>

            {/* Quick Security Badge Card */}
            <div className="rounded-3xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 text-xs">
                <div className="flex items-center gap-2.5 text-slate-900 dark:text-white font-bold">
                    <Shield className="w-4 h-4 text-amber-500" />
                    <span>Security Clearance</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                    This account holds privileged operational clearance with full system audit capabilities for Natanem Engineering ERP.
                </p>
                <div className="pt-2 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Multi-layer Enterprise Security Enabled</span>
                </div>
            </div>
        </div>
    );
}
