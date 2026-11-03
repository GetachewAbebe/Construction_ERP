<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreVendorRequest;
use App\Http\Requests\Inventory\UpdateVendorRequest;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class VendorController extends Controller
{
    /**
     * Display the vendor registry.
     */
    public function index(Request $request): InertiaResponse
    {
        $q = $request->input('q');

        $vendors = Vendor::query()
            ->when($q, function ($query) use ($q) {
                $query->where('name', 'ILIKE', "%{$q}%")
                    ->orWhere('code', 'ILIKE', "%{$q}%")
                    ->orWhere('contact_person', 'ILIKE', "%{$q}%")
                    ->orWhere('email', 'ILIKE', "%{$q}%");
            })
            ->latest()
            ->paginate(20);

        return Inertia::render('Inventory/Vendors/Index', compact('vendors', 'q'));
    }

    /**
     * Show form to add a new vendor.
     */
    public function create(): InertiaResponse
    {
        return Inertia::render('Inventory/Vendors/Create');
    }

    /**
     * Store the new vendor record.
     */
    public function store(StoreVendorRequest $request): RedirectResponse
    {
        $vendor = Vendor::create($request->validated());

        return redirect()->route('inventory.vendors.index')
            ->with('success', "Vendor '{$vendor->name}' has been successfully onboarded.");
    }

    /**
     * Show vendor details.
     */
    public function show(Vendor $vendor): InertiaResponse
    {
        return Inertia::render('Inventory/Vendors/Show', compact('vendor'));
    }

    /**
     * Show form to edit vendor metadata.
     */
    public function edit(Vendor $vendor): InertiaResponse
    {
        return Inertia::render('Inventory/Vendors/Edit', compact('vendor'));
    }

    /**
     * Update vendor metadata.
     */
    public function update(UpdateVendorRequest $request, Vendor $vendor): RedirectResponse
    {
        $vendor->update($request->validated());

        return redirect()->route('inventory.vendors.index')
            ->with('success', "Vendor '{$vendor->name}' metadata updated.");
    }

    /**
     * Remove vendor from active registry.
     */
    public function destroy(Vendor $vendor): RedirectResponse
    {
        $name = $vendor->name;
        $vendor->delete();

        return redirect()->route('inventory.vendors.index')
            ->with('success', "Vendor '{$name}' has been removed from registry.");
    }
}
