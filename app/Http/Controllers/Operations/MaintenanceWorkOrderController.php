<?php

declare(strict_types=1);

namespace App\Http\Controllers\Operations;

use App\Enums\WorkOrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Operations\CompleteWorkOrderRequest;
use App\Http\Requests\Operations\StoreWorkOrderRequest;
use App\Models\Equipment;
use App\Models\EquipmentMaintenanceSchedule;
use App\Models\InventoryItem;
use App\Models\MaintenanceWorkOrder;
use App\Models\Project;
use App\Models\User;
use App\Services\Maintenance\WorkOrderService;
use App\Services\QrCodeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class MaintenanceWorkOrderController extends Controller
{
    public function __construct(private readonly WorkOrderService $workOrders) {}

    public function index(Request $request): Response
    {
        $query = MaintenanceWorkOrder::query()
            ->with([
                'equipment:id,name,plate_number,type,operating_hours,next_service_hours,status',
                'project:id,name',
                'assignedMechanic:id,first_name,middle_name,last_name,email',
                'expense:id,reference_no,amount',
            ]);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('work_order_no', 'ILIKE', "%{$search}%")
                    ->orWhere('title', 'ILIKE', "%{$search}%")
                    ->orWhereHas('equipment', function ($eq) use ($search) {
                        $eq->where('name', 'ILIKE', "%{$search}%")
                            ->orWhere('plate_number', 'ILIKE', "%{$search}%");
                    });
            });
        }

        if ($equipmentId = $request->input('equipment_id')) {
            $query->where('equipment_id', $equipmentId);
        }

        if ($projectId = $request->input('project_id')) {
            $query->where('project_id', $projectId);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($orderType = $request->input('order_type')) {
            $query->where('order_type', $orderType);
        }

        if ($priority = $request->input('priority')) {
            $query->where('priority', $priority);
        }

        $workOrders = $query->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'active_breakdowns' => MaintenanceWorkOrder::where('order_type', MaintenanceWorkOrder::TYPE_BREAKDOWN)
                ->whereIn('status', [WorkOrderStatus::Pending, WorkOrderStatus::InProgress])
                ->count(),
            'pending_orders' => MaintenanceWorkOrder::where('status', WorkOrderStatus::Pending)->count(),
            'total_completed' => MaintenanceWorkOrder::where('status', WorkOrderStatus::Completed)->count(),
            'total_maintenance_costs' => (float) MaintenanceWorkOrder::where('status', WorkOrderStatus::Completed)->sum('total_cost'),
            'total_downtime_hours' => (float) MaintenanceWorkOrder::sum('downtime_hours'),
            'service_due_machines' => Equipment::whereNotNull('next_service_hours')
                ->whereRaw('operating_hours >= (next_service_hours - 25)')
                ->count(),
        ];

        return Inertia::render('Operations/Maintenance/Index', [
            'workOrders' => $workOrders,
            'equipmentList' => Equipment::select('id', 'name', 'plate_number', 'type', 'status', 'operating_hours', 'next_service_hours')->orderBy('name')->get(),
            'projects' => Project::select('id', 'name')->orderBy('name')->get(),
            'stats' => $stats,
            'filters' => $request->only(['search', 'equipment_id', 'project_id', 'status', 'order_type', 'priority']),
        ]);
    }

    public function create(Request $request): Response
    {
        $selectedEquipmentId = $request->input('equipment_id') ? (int) $request->input('equipment_id') : null;

        $equipmentList = Equipment::select('id', 'name', 'plate_number', 'type', 'status', 'operating_hours', 'next_service_hours', 'project_id')
            ->orderBy('name')
            ->get();

        $projects = Project::select('id', 'name', 'location')->orderBy('name')->get();
        $mechanics = User::all()->map(fn ($u) => [
            'id' => $u->id,
            'name' => $u->name ?: trim("{$u->first_name} {$u->last_name}"),
        ])->sortBy('name')->values();

        // Warehouse inventory spare parts & lubricants
        $stockParts = InventoryItem::query()
            ->select('id', 'item_no', 'name', 'quantity', 'unit_of_measurement')
            ->where('quantity', '>', 0)
            ->orderBy('name')
            ->get();

        $schedules = EquipmentMaintenanceSchedule::where('is_active', true)->get();

        return Inertia::render('Operations/Maintenance/Create', [
            'equipmentList' => $equipmentList,
            'projects' => $projects,
            'mechanics' => $mechanics,
            'stockParts' => $stockParts,
            'schedules' => $schedules,
            'selectedEquipmentId' => $selectedEquipmentId,
        ]);
    }

    public function store(StoreWorkOrderRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $workOrder = $this->workOrders->open($request->payload(), $user);

        return redirect()->route('operations.maintenance.show', $workOrder->id)
            ->with('success', "Work Order {$workOrder->work_order_no} opened successfully for {$workOrder->equipment->name}.");
    }

    public function show(MaintenanceWorkOrder $workOrder): Response
    {
        $workOrder->load([
            'equipment:id,name,plate_number,type,operating_hours,next_service_hours,status,fuel_type,purchase_date',
            'project:id,name,location',
            'assignedMechanic:id,first_name,middle_name,last_name,email',
            'creator:id,first_name,middle_name,last_name,email',
            'completer:id,first_name,middle_name,last_name,email',
            'expense:id,reference_no,amount,category,status',
            'parts.inventoryItem:id,item_no,name,quantity',
        ]);

        return Inertia::render('Operations/Maintenance/Show', [
            'workOrder' => $workOrder,
            'canComplete' => $workOrder->status->isOpen() && Gate::allows('complete', $workOrder),
        ]);
    }

    public function complete(CompleteWorkOrderRequest $request, MaintenanceWorkOrder $workOrder): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->workOrders->complete($workOrder, $request->payload(), $user);

        return redirect()->back()
            ->with('success', "Work Order {$workOrder->work_order_no} closed! Machine restored to operational status, inventory deducted, and project expense posted.");
    }

    public function destroy(MaintenanceWorkOrder $workOrder): RedirectResponse
    {
        if ($workOrder->status === WorkOrderStatus::Completed) {
            return redirect()->back()->with('error', 'Cannot delete a completed maintenance work order with closed inventory and financial records.');
        }

        $workOrder->delete();

        return redirect()->route('operations.maintenance.index')
            ->with('success', "Work order {$workOrder->work_order_no} removed.");
    }

    public function print(MaintenanceWorkOrder $workOrder, QrCodeService $qr): View
    {
        $workOrder->load([
            'equipment',
            'project',
            'assignedMechanic',
            'creator',
            'completer',
            'parts.inventoryItem',
        ]);

        $verificationUrl = QrCodeService::verificationUrl('verify.maintenance-order', $workOrder->work_order_no);
        $qrCodeSvg = $qr->svg($verificationUrl, 120, '#0f172a');

        return view('prints.maintenance-work-order', [
            'workOrder' => $workOrder,
            'qrCodeSvg' => $qrCodeSvg,
            'verificationUrl' => $verificationUrl,
        ]);
    }
}
