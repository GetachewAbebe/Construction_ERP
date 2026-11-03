<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\LeaveRequest;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class TrashController extends Controller
{
    /**
     * Whitelist of models permitted for restoration from the vault.
     */
    private const ALLOWED_MODELS = [
        User::class,
        Employee::class,
        Expense::class,
        InventoryItem::class,
        InventoryLoan::class,
        Project::class,
        LeaveRequest::class,
    ];

    public function index(): InertiaResponse
    {
        $trashedItems = collect();

        // Collect trashed items from core models
        $models = [
            'User' => User::onlyTrashed()->get(),
            'Employee' => Employee::onlyTrashed()->get(),
            'Expense' => Expense::onlyTrashed()->get(),
            'InventoryItem' => InventoryItem::onlyTrashed()->get(),
            'InventoryLoan' => InventoryLoan::onlyTrashed()->get(),
            'Project' => Project::onlyTrashed()->get(),
            'LeaveRequest' => LeaveRequest::onlyTrashed()->get(),
        ];

        foreach ($models as $type => $collection) {
            foreach ($collection as $item) {
                $trashedItems->push([
                    'id' => $item->id,
                    'type' => $type,
                    'name' => $item->name ?? $item->email ?? $item->id,
                    'deleted_at' => $item->deleted_at ?? null,
                    'model' => get_class($item),
                ]);
            }
        }

        $trashedItems = $trashedItems->sortByDesc('deleted_at');

        return Inertia::render('Admin/Trash/Index', [
            'trashedItems' => $trashedItems->values(),
        ]);
    }

    public function restore(Request $request): RedirectResponse
    {
        $request->validate([
            'model' => ['required', 'string'],
            'id' => ['required', 'integer'],
        ]);

        $modelClass = (string) $request->input('model');
        $id = (int) $request->input('id');

        if (! in_array($modelClass, self::ALLOWED_MODELS, true) || ! class_exists($modelClass)) {
            return redirect()->back()->with('error', 'Security Alert: Unauthorized or invalid model type for restoration.');
        }

        $item = $modelClass::withTrashed()->find($id);
        if ($item) {
            $item->restore();
            $resourceType = class_basename($modelClass);

            return redirect()->back()->with('success', "Asset restoration complete: {$resourceType} #{$id} has been successfully recovered from the vault.");
        }

        return redirect()->back()->with('error', 'Critical Error: Unable to execute restoration protocol. The specified resource may no longer exist in the vault.');
    }
}
