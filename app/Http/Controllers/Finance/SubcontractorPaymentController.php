<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\PaySubcontractorRequest;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Models\User;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;

class SubcontractorPaymentController extends Controller
{
    public function __construct(private readonly ContractSettlementService $settlement) {}

    public function payCertificate(PaySubcontractorRequest $request, SubcontractorCertificate $certificate): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $payment = $this->settlement->payCertificate($certificate, $request->payload(), $user);

        return back()->with('success', "Payment {$payment->payment_no}: ".number_format((float) $payment->net_paid, 2).' ETB paid ('.number_format((float) $payment->withholding_amount, 2).' withheld).');
    }

    public function releaseRetention(PaySubcontractorRequest $request, Subcontractor $subcontractor): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $payment = $this->settlement->releaseSubcontractorRetention($subcontractor, $request->payload(), $user);

        return back()->with('success', "Retention release {$payment->payment_no}: ".number_format((float) $payment->net_paid, 2).' ETB paid to '.$subcontractor->name.'.');
    }
}
