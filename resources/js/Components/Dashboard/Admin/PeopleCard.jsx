import Card from '@/Components/ui/Card';

function Count({ label, value }) {
    return (
        <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-xl font-semibold text-slate-900 dark:text-white">{value}</dd>
        </div>
    );
}

export default function PeopleCard({ people }) {
    const largest = Math.max(1, ...people.departments.map((d) => d.count));
    const notRecorded = Math.max(0, people.active - people.onTime - people.late - people.onLeave);

    return (
        <Card className="h-full" title="People today" description={`${people.active} active employees`} link={{ href: '/hr/attendance', label: 'Attendance' }}>
            <dl className="grid grid-cols-4 gap-3">
                <Count label="On time" value={people.onTime} />
                <Count label="Late" value={people.late} />
                <Count label="On leave" value={people.onLeave} />
                <Count label="Not recorded" value={notRecorded} />
            </dl>

            {people.departments.length > 0 && (
                <>
                    <h3 className="mt-5 mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Employees by department</h3>
                    <ul className="space-y-2">
                        {people.departments.map((department) => (
                            <li key={department.name} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm">
                                <span className="truncate text-slate-700 dark:text-slate-200">{department.name}</span>
                                <span className="h-3">
                                    <span className="block h-3 rounded-r" style={{ width: `${(department.count / largest) * 100}%`, background: 'var(--chart-1)' }} />
                                </span>
                                <span className="text-right tabular-nums text-slate-900 dark:text-white">{department.count}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Card>
    );
}
