import { Building2, Calendar, Check, Copy, Phone, User, UserCheck } from 'lucide-react';
import { Link } from '@inertiajs/react';

export default function OverviewPanel({ copied, handleCopyEmail, setActiveTab, user }) {
    return (
        <div className="space-y-6">
            {/* Personal Credentials Card */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                            <User className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                                Personal Credentials
                            </h3>
                            <p className="text-[11px] text-slate-400">Direct contact &amp; identity specifications</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setActiveTab('edit')}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                        <span>Modify</span>
                        <span>→</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Official Full Name</span>
                        <span className="text-slate-900 dark:text-white font-bold text-sm mt-1 block">{user?.name}</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Corporate Email Address</span>
                        <div className="flex items-center justify-between gap-2 mt-1">
                            <span className="text-slate-900 dark:text-white font-bold text-xs truncate">{user?.email}</span>
                            <button
                                type="button"
                                onClick={handleCopyEmail}
                                title="Copy email"
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                            >
                                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Phone Contact</span>
                        <span className="text-slate-900 dark:text-white font-bold text-sm mt-1 block flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user?.phone_number || 'Not provided'}</span>
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Record Established</span>
                        <span className="text-slate-900 dark:text-white font-bold text-sm mt-1 block flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user?.created_at || 'Active System Record'}</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Organizational Details Card */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            Organization &amp; Deployment
                        </h3>
                        <p className="text-[11px] text-slate-400">Department assignment and operational designation</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Department</span>
                        <span className="text-slate-900 dark:text-white font-bold text-sm mt-1 block">
                            {user?.department || 'Executive Operations'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Designated Position</span>
                        <span className="text-slate-900 dark:text-white font-bold text-sm mt-1 block">
                            {user?.position || 'Enterprise System User'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Corporate Entity</span>
                        <span className="text-slate-900 dark:text-white font-bold text-xs mt-1 block">
                            Natanem Engineering PLC
                        </span>
                    </div>
                </div>

                {/* Linked HR Employee Banner if available */}
                {user?.employee && (
                    <div className="mt-5 p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                            <UserCheck className="w-4 h-4 text-blue-600" />
                            <div>
                                <span className="font-bold text-slate-900 dark:text-white block">
                                    Synchronized with HR Personnel Roster
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Linked Employee ID #{user.employee.id} • Hired: {user.employee.hire_date || 'Active'}
                                </span>
                            </div>
                        </div>
                        <Link
                            href={`/hr/employees/${user.employee.id}/edit`}
                            className="font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 text-xs"
                        >
                            View HR Record →
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
