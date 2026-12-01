import { useMemo } from 'react';
import { Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    FileSpreadsheet,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';
import GrandTotals from '@/Components/Labor/MusterRollForm/GrandTotals';
import RollDetails from '@/Components/Labor/MusterRollForm/RollDetails';
import WorkerRoster from '@/Components/Labor/MusterRollForm/WorkerRoster';

export default function Create({
    projects = [],
    supervisors = [],
    activeWorkers = [],
    selectedProjectId = null,
    today = '',
}) {
    const { data, setData, post, processing, errors } = useForm({
        project_id: selectedProjectId || (projects[0]?.id ? String(projects[0].id) : ''),
        date: today || new Date().toISOString().split('T')[0],
        title: '',
        supervisor_id: supervisors[0]?.id ? String(supervisors[0].id) : '',
        notes: '',
        status: 'submitted',
        items: [],
    });

    // Populate all project workers in one click
    const handleAddAllWorkers = () => {
        const newItems = activeWorkers.map((worker) => {
            const dailyRate = Number(worker.daily_wage_rate) || 0;
            const otRate = Number(worker.overtime_hourly_rate) || Number((dailyRate / 8 * 1.25).toFixed(2));
            return {
                casual_laborer_id: worker.id,
                worker_code: worker.worker_code,
                full_name: worker.full_name,
                trade: worker.trade,
                attendance_status: 'full_day',
                days_worked: 1.0,
                daily_rate: dailyRate,
                regular_amount: dailyRate,
                overtime_hours: 0,
                overtime_rate: otRate,
                overtime_amount: 0,
                deduction_amount: 0,
                net_amount: dailyRate,
                task_assigned: '',
                remarks: '',
            };
        });

        setData('items', newItems);
    };

    // Add individual worker
    const handleAddWorker = (workerId) => {
        if (!workerId) return;
        const worker = activeWorkers.find((w) => String(w.id) === String(workerId));
        if (!worker) return;

        // Check if already added
        if (data.items.some((item) => String(item.casual_laborer_id) === String(worker.id))) {
            alert(`${worker.full_name} is already added to this daily wage sheet.`);
            return;
        }

        const dailyRate = Number(worker.daily_wage_rate) || 0;
        const otRate = Number(worker.overtime_hourly_rate) || Number((dailyRate / 8 * 1.25).toFixed(2));

        const newItem = {
            casual_laborer_id: worker.id,
            worker_code: worker.worker_code,
            full_name: worker.full_name,
            trade: worker.trade,
            attendance_status: 'full_day',
            days_worked: 1.0,
            daily_rate: dailyRate,
            regular_amount: dailyRate,
            overtime_hours: 0,
            overtime_rate: otRate,
            overtime_amount: 0,
            deduction_amount: 0,
            net_amount: dailyRate,
            task_assigned: '',
            remarks: '',
        };

        setData('items', [...data.items, newItem]);
    };

    // Remove row
    const handleRemoveItem = (index) => {
        const updated = [...data.items];
        updated.splice(index, 1);
        setData('items', updated);
    };

    // Update item field and recalculate row amounts
    const handleItemChange = (index, field, value) => {
        const updated = [...data.items];
        const item = { ...updated[index] };

        item[field] = value;

        // When attendance status toggles, adjust days_worked automatically
        if (field === 'attendance_status') {
            if (value === 'full_day') item.days_worked = 1.0;
            else if (value === 'half_day') item.days_worked = 0.5;
            else if (value === 'absent' || value === 'overtime_only') item.days_worked = 0.0;
        }

        const days = Number(item.days_worked) || 0;
        const rate = Number(item.daily_rate) || 0;
        const otHours = Number(item.overtime_hours) || 0;
        const otRate = Number(item.overtime_rate) || 0;
        const deduction = Number(item.deduction_amount) || 0;

        item.regular_amount = Number((days * rate).toFixed(2));
        item.overtime_amount = Number((otHours * otRate).toFixed(2));
        item.net_amount = Math.max(0, Number((item.regular_amount + item.overtime_amount - deduction).toFixed(2)));

        updated[index] = item;
        setData('items', updated);
    };

    // Quick set all attendance status
    const setAllAttendance = (status) => {
        const updated = data.items.map((item) => {
            let days = 1.0;
            if (status === 'half_day') days = 0.5;
            if (status === 'absent') days = 0.0;

            const rate = Number(item.daily_rate) || 0;
            const regular = Number((days * rate).toFixed(2));
            const ot = Number(item.overtime_amount) || 0;
            const ded = Number(item.deduction_amount) || 0;
            const net = Math.max(0, Number((regular + ot - ded).toFixed(2)));

            return {
                ...item,
                attendance_status: status,
                days_worked: days,
                regular_amount: regular,
                net_amount: net,
            };
        });

        setData('items', updated);
    };

    // Grand Totals Computation
    const totals = useMemo(() => {
        const workersPresent = data.items.filter(
            (it) => Number(it.days_worked) > 0 || Number(it.overtime_hours) > 0
        ).length;
        const totalRegular = data.items.reduce((acc, it) => acc + (Number(it.regular_amount) || 0), 0);
        const totalOt = data.items.reduce((acc, it) => acc + (Number(it.overtime_amount) || 0), 0);
        const totalDeductions = data.items.reduce((acc, it) => acc + (Number(it.deduction_amount) || 0), 0);
        const grandNet = Math.max(0, totalRegular + totalOt - totalDeductions);

        return {
            workersPresent,
            totalRegular,
            totalOt,
            totalDeductions,
            grandNet,
        };
    }, [data.items]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            alert('Please add at least one casual worker to the wage sheet.');
            return;
        }
        post('/labor/muster-rolls');
    };

    return (
        <AuthenticatedLayout title="New Daily Labor Wage Sheet" header="Site Operations">
            <form onSubmit={handleSubmit} className="space-y-6 pb-24">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/labor/muster-rolls"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                                <FileSpreadsheet className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                                Log Daily Labor Wage Sheet
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                Rapid daily attendance check-in, overtime logs, and casual labor wage calculation sheet.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setData('status', 'draft');
                                handleSubmit(new Event('submit'));
                            }}
                            disabled={processing}
                            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
                        >
                            Save Draft
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{processing ? 'Processing...' : 'Submit Wage Sheet'}</span>
                        </button>
                    </div>
                </div>

                {/* Form Fields: Project & Work Details */}
                <RollDetails data={data} errors={errors} projects={projects} setData={setData} supervisors={supervisors} />

                {/* Worker Roster Section */}
                <WorkerRoster
                    activeWorkers={activeWorkers}
                    data={data}
                    errors={errors}
                    handleAddAllWorkers={handleAddAllWorkers}
                    handleAddWorker={handleAddWorker}
                    handleItemChange={handleItemChange}
                    handleRemoveItem={handleRemoveItem}
                    setAllAttendance={setAllAttendance}
                />

                {/* Sticky Grand Totals Bar */}
                <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 shadow-xl">
                    <GrandTotals data={data} processing={processing} totals={totals} />
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
