<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Department;
use App\Models\Employee;
use App\Models\Position;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class HumanResourceService
{
    public function __construct(private readonly PrivateFiles $files) {}

    /**
     * Get employees with filtering and pagination.
     *
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, Employee>
     */
    public function getEmployees(array $filters = [], int $perPage = 20): LengthAwarePaginator
    {
        $query = Employee::with(['department_rel', 'position_rel']);

        if (! empty($filters['q'])) {
            $search = $filters['q'];
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'ilike', "%{$search}%")
                    ->orWhere('last_name', 'ilike', "%{$search}%")
                    ->orWhere('email', 'ilike', "%{$search}%")
                    ->orWhereHas('department_rel', function ($dq) use ($search) {
                        $dq->where('name', 'ilike', "%{$search}%");
                    })
                    ->orWhereHas('position_rel', function ($pq) use ($search) {
                        $pq->where('title', 'ilike', "%{$search}%");
                    });
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query->orderBy('last_name')
            ->orderBy('first_name')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Store a new employee.
     *
     * @param  array<string, mixed>  $data
     */
    public function storeEmployee(array $data): Employee
    {
        return DB::transaction(function () use ($data) {
            $data = $this->processEmployeeData($data);

            // Handle Profile Picture
            if (! empty($data['profile_picture']) && $data['profile_picture'] instanceof UploadedFile) {
                $data['profile_picture'] = $this->files->store($data['profile_picture'], 'employees');
            }

            // Sync Department & Position
            if (! empty($data['department_name'])) {
                $data['department_id'] = $this->getOrCreateDepartment((string) $data['department_name'])->id;
            }

            if (! empty($data['position_title'])) {
                $data['position_id'] = $this->getOrCreatePosition((string) $data['position_title'])->id;
            }

            return Employee::create($data);
        });
    }

    /**
     * Update an existing employee.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateEmployee(Employee $employee, array $data): Employee
    {
        return DB::transaction(function () use ($employee, $data) {
            $data = $this->processEmployeeData($data);

            // Handle Profile Picture
            if (! empty($data['profile_picture']) && $data['profile_picture'] instanceof UploadedFile) {
                $this->files->delete($employee->profile_picture);
                $data['profile_picture'] = $this->files->store($data['profile_picture'], 'employees');
            }

            // Sync Department & Position
            if (array_key_exists('department_name', $data)) {
                $data['department_id'] = ! empty($data['department_name'])
                    ? $this->getOrCreateDepartment((string) $data['department_name'])->id
                    : null;
            }

            if (array_key_exists('position_title', $data)) {
                $data['position_id'] = ! empty($data['position_title'])
                    ? $this->getOrCreatePosition((string) $data['position_title'])->id
                    : null;
            }

            $employee->update($data);

            return $employee;
        });
    }

    /**
     * Archive an employee.
     */
    public function deleteEmployee(Employee $employee): bool
    {
        return (bool) $employee->delete();
    }

    /**
     * Standardize employee data (Capitalization, etc.)
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function processEmployeeData(array $data): array
    {
        if (! empty($data['first_name'])) {
            $data['first_name'] = ucwords(strtolower($data['first_name']));
        }
        if (! empty($data['last_name'])) {
            $data['last_name'] = ucwords(strtolower($data['last_name']));
        }

        return $data;
    }

    /**
     * Department helper.
     */
    public function getOrCreateDepartment(string $name): Department
    {
        return Department::firstOrCreate([
            'name' => ucwords(strtolower($name)),
        ]);
    }

    /**
     * Position helper.
     */
    public function getOrCreatePosition(string $title): Position
    {
        return Position::firstOrCreate([
            'title' => ucwords(strtolower($title)),
        ]);
    }
}
