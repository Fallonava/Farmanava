<?php

namespace App\Http\Controllers;

use App\Models\Supplier;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index()
    {
        return Supplier::orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'                  => 'required|string|max:255',
            'address'               => 'nullable|string',
            'phone'                 => 'nullable|string|max:50',
            'sales_rep'             => 'nullable|string|max:255',
            'term_of_payment_days'  => 'nullable|integer|min:0',
            'is_active'             => 'boolean',
        ]);

        $supplier = Supplier::create($validated);
        return response()->json($supplier, 201);
    }

    public function show(Supplier $supplier)
    {
        return $supplier->load('purchases');
    }

    public function update(Request $request, Supplier $supplier)
    {
        $validated = $request->validate([
            'name'                  => 'sometimes|required|string|max:255',
            'address'               => 'nullable|string',
            'phone'                 => 'nullable|string|max:50',
            'sales_rep'             => 'nullable|string|max:255',
            'term_of_payment_days'  => 'nullable|integer|min:0',
            'is_active'             => 'boolean',
        ]);

        $supplier->update($validated);
        return response()->json($supplier);
    }

    public function destroy(Supplier $supplier)
    {
        $supplier->delete();
        return response()->json(['message' => 'Supplier dihapus.']);
    }
}
