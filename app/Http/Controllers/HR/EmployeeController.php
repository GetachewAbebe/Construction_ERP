<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Http\Requests\HR\StoreEmployeeRequest;
use App\Http\Requests\HR\UpdateEmployeeRequest;
use App\Models\Department;
use App\Models\Employee;
use App\Models\LeaveRequest;
use App\Models\Position;
use App\Services\HumanResourceService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class EmployeeController extends Controller
{
    public function __construct(
        private readonly HumanResourceService $hrService,
    ) {}

    public function index(Request $request): InertiaResponse
    {
        $employees = $this->hrService->getEmployees($request->only(['q', 'status']));

        return Inertia::render('HR/Employees/Index', [
            'employees' => $employees,
            'q' => $request->q ?? '',
            'status' => $request->status ?? '',
        ]);
    }

    public function create(): InertiaResponse
    {
        $departments = Department::orderBy('name')->get();
        $positions = Position::orderBy('title')->get();

        return Inertia::render('HR/Employees/Create', compact('departments', 'positions'));
    }

    public function store(StoreEmployeeRequest $request): RedirectResponse
    {
        $this->hrService->storeEmployee($request->validated() + ['profile_picture' => $request->file('profile_picture')]);

        return redirect()->route('hr.employees.index')
            ->with('success', 'Professional identity successfully onboarded and archived.');
    }

    public function show(Employee $employee): InertiaResponse
    {
        $employee->load([
            'department_rel',
            'position_rel',
            'user',
            'attendances' => function ($query): void {
                $query->latest('clock_in')->take(10);
            },
        ]);

        $recentLeaves = LeaveRequest::where('employee_id', $employee->id)
            ->latest('start_date')
            ->take(5)
            ->get();

        return Inertia::render('HR/Employees/Show', [
            'employee' => $employee,
            'recentLeaves' => $recentLeaves,
        ]);
    }

    public function edit(Employee $employee): InertiaResponse
    {
        $employee->load(['department_rel', 'position_rel']);
        $departments = Department::orderBy('name')->get();
        $positions = Position::orderBy('title')->get();

        return Inertia::render('HR/Employees/Edit', compact('employee', 'departments', 'positions'));
    }

    public function update(UpdateEmployeeRequest $request, Employee $employee): RedirectResponse
    {
        $this->hrService->updateEmployee($employee, $request->validated() + ['profile_picture' => $request->file('profile_picture')]);

        return redirect()->route('hr.employees.index')
            ->with('success', 'Professional record updated successfully.');
    }

    public function destroy(Employee $employee): RedirectResponse
    {
        $this->hrService->deleteEmployee($employee);

        return redirect()->route('hr.employees.index')
            ->with('success', 'Employee record archived.');
    }

    // ==========================================
    // DEPARTMENT MANAGEMENT
    // ==========================================

    public function indexDepartments(): View
    {
        $departments = Department::orderBy('name')->paginate(20);

        return view('hr.departments.create', compact('departments'));
    }

    public function storeDepartment(Request $request): RedirectResponse
    {
        $request->validate(['name' => 'required|string|max:255|unique:departments,name']);

        $this->hrService->getOrCreateDepartment((string) $request->name);

        return redirect()->route('hr.departments.index')->with('success', 'Department added to organizational structure.');
    }

    public function destroyDepartment(Department $department): RedirectResponse
    {
        $department->delete();

        return redirect()->route('hr.departments.index')->with('success', 'Department removed from structure.');
    }

    // ==========================================
    // POSITION MANAGEMENT
    // ==========================================

    public function indexPositions(): View
    {
        $positions = Position::orderBy('title')->paginate(20);

        return view('hr.positions.create', compact('positions'));
    }

    public function storePosition(Request $request): RedirectResponse
    {
        $request->validate(['title' => 'required|string|max:255|unique:positions,title']);

        $this->hrService->getOrCreatePosition((string) $request->title);

        return redirect()->route('hr.positions.index')->with('success', 'Position designation established.');
    }

    public function destroyPosition(Position $position): RedirectResponse
    {
        $position->delete();

        return redirect()->route('hr.positions.index')->with('success', 'Position designation retired.');
    }
}
