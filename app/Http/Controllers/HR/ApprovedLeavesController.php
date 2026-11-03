<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\EmployeeOnLeave;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApprovedLeavesController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request): Response
    {
        $approved = EmployeeOnLeave::with('employee', 'approver')
            ->latest('approved_at')
            ->paginate(20);

        return Inertia::render('HR/Leaves/Index', [
            'approved' => $approved,
            'view' => 'logs',
        ]);
    }
}
