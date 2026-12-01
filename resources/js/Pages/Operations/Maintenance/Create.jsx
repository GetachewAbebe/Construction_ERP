import { Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Wrench,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';
import CostSection from '@/Components/Operations/Maintenance/CostSection';
import DetailsSection from '@/Components/Operations/Maintenance/DetailsSection';
import EquipmentSection from '@/Components/Operations/Maintenance/EquipmentSection';
import PartsSection from '@/Components/Operations/Maintenance/PartsSection';

export default function Create({
    equipmentList = [],
    projects = [],
    mechanics = [],
    stockParts = [],
    schedules = [],
    selectedEquipmentId = null,
}) {
    const initialEquipment = selectedEquipmentId
        ? equipmentList.find((e) => e.id === Number(selectedEquipmentId))
        : equipmentList[0];

    const { data, setData, post, processing, errors } = useForm({
        equipment_id: initialEquipment ? String(initialEquipment.id) : '',
        project_id: initialEquipment?.project_id ? String(initialEquipment.project_id) : '',
        order_type: 'preventive',
        priority: 'routine',
        title: '',
        operating_hours: initialEquipment ? String(initialEquipment.operating_hours || 0) : '0',
        fault_description: '',
        assigned_mechanic_id: mechanics[0]?.id ? String(mechanics[0].id) : '',
        start_date: new Date().toISOString().split('T')[0],
        labor_cost: '',
        external_cost: '',
        notes: '',
        parts: [],
    });

    // Handle equipment selection change
    const handleEquipmentChange = (id) => {
        const machine = equipmentList.find((e) => String(e.id) === String(id));
        setData((prev) => ({
            ...prev,
            equipment_id: id,
            project_id: machine?.project_id ? String(machine.project_id) : prev.project_id,
            operating_hours: machine ? String(machine.operating_hours || 0) : prev.operating_hours,
        }));
    };

    // Apply quick schedule package
    const handleApplySchedule = (schedule) => {
        setData((prev) => ({
            ...prev,
            order_type: 'preventive',
            title: schedule.name,
            fault_description: schedule.description || '',
        }));
    };

    // Add spare part row
    const handleAddPart = () => {
        setData('parts', [
            ...data.parts,
            {
                inventory_item_id: '',
                part_name: '',
                part_number: '',
                quantity: 1,
                unit_of_measurement: 'pcs',
                unit_price: 0,
                total_price: 0,
            },
        ]);
    };

    // Remove spare part row
    const handleRemovePart = (index) => {
        const updated = [...data.parts];
        updated.splice(index, 1);
        setData('parts', updated);
    };

    // Update part field
    const handlePartChange = (index, field, value) => {
        const updated = [...data.parts];
        const part = { ...updated[index] };

        if (field === 'inventory_item_id') {
            const stock = stockParts.find((s) => String(s.id) === String(value));
            part.inventory_item_id = value;
            if (stock) {
                part.part_name = stock.name;
                part.part_number = stock.item_no;
                part.unit_of_measurement = stock.unit_of_measurement || 'pcs';
            }
        } else {
            part[field] = value;
        }

        const qty = Number(part.quantity) || 0;
        const price = Number(part.unit_price) || 0;
        part.total_price = Number((qty * price).toFixed(2));

        updated[index] = part;
        setData('parts', updated);
    };

    // Totals
    const partsTotal = data.parts.reduce((sum, p) => sum + (Number(p.total_price) || 0), 0);
    const laborTotal = Number(data.labor_cost) || 0;
    const externalTotal = Number(data.external_cost) || 0;
    const grandTotal = partsTotal + laborTotal + externalTotal;

    const selectedMachine = equipmentList.find((e) => String(e.id) === String(data.equipment_id));

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/equipment/maintenance');
    };

    return (
        <AuthenticatedLayout title="Open Maintenance Work Order" header="Fleet Management">
            <form onSubmit={handleSubmit} className="space-y-6 pb-20">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/equipment/maintenance"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                                <Wrench className="w-7 h-7 text-amber-500" />
                                Issue Maintenance Work Order
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                Log machinery breakdown repairs, scheduled 250h/500h services, and spare parts issues.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/equipment/maintenance"
                            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-all cursor-pointer"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{processing ? 'Opening Work Order...' : 'Open Work Order'}</span>
                        </button>
                    </div>
                </div>

                {/* Section 1: Equipment & Service Scope */}
                <EquipmentSection
                    data={data}
                    equipmentList={equipmentList}
                    errors={errors}
                    handleApplySchedule={handleApplySchedule}
                    handleEquipmentChange={handleEquipmentChange}
                    schedules={schedules}
                    selectedMachine={selectedMachine}
                    setData={setData}
                />

                {/* Section 2: Details & Problem Statement */}
                <DetailsSection data={data} errors={errors} mechanics={mechanics} projects={projects} setData={setData} />

                {/* Section 3: Spare Parts & Lubricants Consumed */}
                <PartsSection
                    data={data}
                    handleAddPart={handleAddPart}
                    handlePartChange={handlePartChange}
                    handleRemovePart={handleRemovePart}
                    stockParts={stockParts}
                />

                {/* Section 4: Cost Breakdown & Estimates */}
                <CostSection
                    data={data}
                    externalTotal={externalTotal}
                    grandTotal={grandTotal}
                    laborTotal={laborTotal}
                    partsTotal={partsTotal}
                    setData={setData}
                />

                {/* Submit Action Bar */}
                <div className="flex justify-end gap-3 pt-2">
                    <Link
                        href="/equipment/maintenance"
                        className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-all"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 transition-all cursor-pointer disabled:opacity-50"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{processing ? 'Submitting...' : 'Issue Maintenance Work Order'}</span>
                    </button>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
