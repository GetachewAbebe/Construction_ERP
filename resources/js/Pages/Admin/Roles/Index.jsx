import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { CheckCircle2, ShieldCheck } from 'lucide-react';

const money = (value) => Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });

function RoleCard({ role }) {
    return (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <header className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h2 className="font-bold text-slate-900 dark:text-white">{role.label}</h2>
            </header>

            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {role.responsibilities.map((text) => (
                    <li key={text} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
                        <span>{text}</span>
                    </li>
                ))}
            </ul>

            <div>
                <h3 className="text-xs font-bold text-slate-500 mb-1.5">May approve</h3>
                <ul className="text-sm text-slate-700 dark:text-slate-300 divide-y divide-slate-100 dark:divide-slate-800">
                    {role.approvals.map((approval) => (
                        <li key={approval.label} className="flex justify-between gap-4 py-1.5">
                            <span>{approval.label}</span>
                            <span className="text-slate-500 whitespace-nowrap">
                                {approval.limit === null ? 'any amount' : `up to ETB ${money(approval.limit)}`}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            <div>
                <h3 className="text-xs font-bold text-slate-500 mb-1.5">Users ({role.users.length})</h3>
                <div className="flex flex-wrap gap-1.5">
                    {role.users.map((user) => (
                        <Link
                            key={user.id}
                            href={`/admin/users/${user.id}/edit`}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600"
                        >
                            {user.name}{user.active ? '' : ' (inactive)'}
                        </Link>
                    ))}
                    {role.users.length === 0 && <span className="text-sm text-slate-500">Nobody has this role.</span>}
                </div>
            </div>
        </section>
    );
}

export default function Index({ roles = [], segregationOfDuties = true }) {
    return (
        <AuthenticatedLayout title="Roles">
            <Head title="Roles" />

            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Roles</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        What each role can do. To change someone&apos;s role, open the user.
                        {segregationOfDuties && ' Nobody can approve their own request, administrators included.'}
                    </p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    {roles.map((role) => <RoleCard key={role.name} role={role} />)}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
