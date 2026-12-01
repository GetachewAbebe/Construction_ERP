<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Approvals\ApprovalQueue;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApprovalController extends Controller
{
    public function index(Request $request, ApprovalQueue $queue): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('Approvals/Index', ['approvals' => $queue->for($user)]);
    }
}
