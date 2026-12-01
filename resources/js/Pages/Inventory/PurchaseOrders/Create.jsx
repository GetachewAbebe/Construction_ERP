import { Link, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    ShoppingCart,
    ArrowLeft,
    Save,
    AlertTriangle,
} from 'lucide-react';
import OrderDetails from '@/Components/Inventory/PurchaseOrderForm/OrderDetails';
import OrderLines from '@/Components/Inventory/PurchaseOrderForm/OrderLines';

export default function Create({
    costCodes = [],
    vendors = [],
    projects = [],
    inventoryItems = [],
    approvedRequisitions = [],
    sourceRequisition = null,
    suggestedPoNo = '',
}) {
    const initialItems = sourceRequisition?.items?.length
        ? sourceRequisition.items.map((it) => ({
            inventory_item_id: it.inventory_item_id || '',
            item_name: it.item_name,
            unit_of_measurement: it.unit_of_measurement || 'pcs',
            quantity: parseFloat(it.quantity_approved || it.quantity_requested) || 1,
            unit_price: parseFloat(it.estimated_unit_price) || 0,
        }))
        : [
            {
                inventory_item_id: '',
                item_name: '',
                unit_of_measurement: 'pcs',
                quantity: 1,
                unit_price: 0,
            },
        ];

    const { data, setData, post, processing, errors } = useForm({
        purchase_requisition_id: sourceRequisition?.id || '',
        project_id: sourceRequisition?.project_id || '',
        project_cost_code_id: '',
        vendor_id: '',
        order_date: new Date().toISOString().split('T')[0],
        delivery_due_date: '',
        delivery_site: sourceRequisition?.project ? sourceRequisition.project.location : '',
        payment_terms: '',
        tax_rate: 15,
        notes: '',
        items: initialItems,
    });

    const handleRequisitionChange = (prId) => {
        if (!prId) {
            router.get('/inventory/purchase-orders/create');
            return;
        }
        router.get('/inventory/purchase-orders/create', { pr_id: prId }, {
            preserveState: false,
        });
    };

    const handleVendorChange = (venId) => {
        setData('vendor_id', venId);
        const selected = vendors.find((v) => String(v.id) === String(venId));
        if (selected && selected.payment_terms && !data.payment_terms) {
            setData((prev) => ({ ...prev, vendor_id: venId, payment_terms: selected.payment_terms }));
        }
    };

    const addItem = () => {
        setData('items', [
            ...data.items,
            {
                inventory_item_id: '',
                item_name: '',
                unit_of_measurement: 'pcs',
                quantity: 1,
                unit_price: 0,
            },
        ]);
    };

    const removeItem = (index) => {
        if (data.items.length <= 1) return;
        const next = data.items.filter((_, i) => i !== index);
        setData('items', next);
    };

    const updateItem = (index, field, value) => {
        const next = [...data.items];
        next[index][field] = value;

        if (field === 'inventory_item_id' && value) {
            const found = inventoryItems.find((inv) => String(inv.id) === String(value));
            if (found) {
                next[index].item_name = found.name;
                next[index].unit_of_measurement = found.unit_of_measurement || 'pcs';
            }
        }

        setData('items', next);
    };

    // Calculate financials
    const subtotal = data.items.reduce((sum, it) => {
        const qty = parseFloat(it.quantity) || 0;
        const price = parseFloat(it.unit_price) || 0;
        return sum + qty * price;
    }, 0);

    const taxRate = parseFloat(data.tax_rate) || 0;
    const taxAmount = subtotal * (taxRate / 100);
    const grandTotal = subtotal + taxAmount;

    const submit = (e) => {
        e.preventDefault();
        post('/inventory/purchase-orders');
    };

    return (
        <AuthenticatedLayout title="Issue Purchase Order" header="Material Procurement">
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                            <ShoppingCart className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                            Issue Purchase Order (PO)
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Auto-numbered as <strong className="text-indigo-600 dark:text-indigo-400">{suggestedPoNo}</strong> • Official Supply Contract
                        </p>
                    </div>

                    <Link
                        href="/inventory/purchase-orders"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                    </Link>
                </div>

                {Object.keys(errors).length > 0 && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800/50 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                            <span className="block font-bold">Please correct the errors before issuing:</span>
                            <ul className="list-disc list-inside text-[11px] font-normal text-rose-700 dark:text-rose-300/90 mt-1 space-y-0.5">
                                {Object.values(errors).map((err, i) => (
                                    <li key={i}>{err}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                <form onSubmit={submit} className="space-y-6">
                    {/* Source Requisition Conversion Card */}
                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <label className="block text-xs font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">
                                    Convert From Approved Requisition (Optional)
                                </label>
                                <p className="text-xs text-indigo-700/80 dark:text-indigo-400">
                                    Auto-loads approved quantities and project details directly from site requests.
                                </p>
                            </div>

                            <select
                                value={data.purchase_requisition_id}
                                onChange={(e) => handleRequisitionChange(e.target.value)}
                                className="px-3 py-1.5 text-xs rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="">-- Direct PO (No Linked PR) --</option>
                                {approvedRequisitions.map((pr) => (
                                    <option key={pr.id} value={pr.id}>
                                        {pr.requisition_no} - {pr.project?.name || 'General Store'} ({pr.required_date})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Order Details Card */}
                    <OrderDetails
                        costCodes={costCodes}
                        data={data}
                        errors={errors}
                        handleVendorChange={handleVendorChange}
                        projects={projects}
                        setData={setData}
                        vendors={vendors}
                    />

                    {/* Order Line Items */}
                    <OrderLines
                        addItem={addItem}
                        data={data}
                        grandTotal={grandTotal}
                        inventoryItems={inventoryItems}
                        removeItem={removeItem}
                        setData={setData}
                        subtotal={subtotal}
                        taxAmount={taxAmount}
                        updateItem={updateItem}
                    />

                    {/* Notes */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                            Special Instructions / Quality Specifications
                        </label>
                        <textarea
                            rows={3}
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder="e.g. Delivery must be between 8:00 AM - 5:00 PM. Quality test certificates must be handed to Site Storekeeper."
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-2">
                        <Link
                            href="/inventory/purchase-orders"
                            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <Save className="w-4 h-4" />
                            <span>{processing ? 'Issuing PO...' : 'Issue Purchase Order'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
