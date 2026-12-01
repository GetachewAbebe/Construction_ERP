import { CheckCircle2, KeyRound, Lock, Shield, ShieldCheck } from 'lucide-react';

export default function SecurityPanel({ editData, handleSaveProfile, processing, responsibilities, setEditData, user }) {
    return (
        <div className="space-y-6">
            {/* Spatie Access Privileges Card */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            Role
                        </h3>
                        <p className="text-[11px] text-slate-400">Granted enterprise capabilities &amp; modules access</p>
                    </div>
                </div>

                <div className="pt-5 space-y-4">
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                            Assigned Enterprise Roles
                        </span>
                        <div className="flex flex-wrap gap-2">
                            {(user?.roles && user.roles.length > 0 ? user.roles : [user?.role || 'Administrator']).map((r) => (
                                <span
                                    key={r}
                                    className="px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-xs border border-blue-200 dark:border-blue-900/60 flex items-center gap-1.5"
                                >
                                    <Shield className="w-3.5 h-3.5 text-blue-500" />
                                    <span>{r}</span>
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-3">
                            What your role covers
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {responsibilities.map((perm, idx) => (
                                <div
                                    key={idx}
                                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200"
                                >
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                    <span className="font-semibold">{perm}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Password Reset Card */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                        <KeyRound className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            Update Passcode / Password
                        </h3>
                        <p className="text-[11px] text-slate-400">Ensure strong credentials with at least 8 characters</p>
                    </div>
                </div>

                <form onSubmit={handleSaveProfile} className="pt-5 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                                New Password
                            </label>
                            <input
                                type="password"
                                value={editData.password}
                                onChange={(e) => setEditData('password', e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                value={editData.password_confirmation}
                                onChange={(e) => setEditData('password_confirmation', e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={processing || !editData.password}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all disabled:opacity-40 cursor-pointer"
                        >
                            <Lock className="w-4 h-4" />
                            <span>Update Password</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
