<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use Illuminate\Http\Request;

class MedicineController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->query('per_page', 15);
        $search = $request->query('search', '');
        $classification = $request->query('classification', '');
        $status = $request->query('status', '');

        $query = Medicine::with(['category', 'unit'])
            ->withSum('batches as total_stock', 'stock');

        if (!empty($search)) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                  ->orWhere('sku', 'ilike', "%{$search}%");
            });
        }

        if (!empty($classification)) {
            $query->where('drug_classification', $classification);
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $medicines = $query->orderBy('id', 'desc')->paginate($perPage);
        return response()->json($medicines);
    }

    public function search(Request $request)
    {
        $q = $request->input('q', '');

        if (strlen($q) < 1) {
            return response()->json([]);
        }

        $medicines = Medicine::where('is_active', true)
            ->where(function ($query) use ($q) {
                $query->where('name', 'ilike', "%{$q}%")
                      ->orWhere('sku', 'ilike', "%{$q}%");
            })
            ->withSum('batches as total_stock', 'stock')
            ->with(['batches' => function ($q) {
                // FIFO: earliest expiry first, with stock
                $q->where('stock', '>', 0)->orderBy('expired_at', 'asc');
            }, 'unit:id,abbreviation'])
            ->take(12)
            ->get()
            ->map(function ($m) {
                $activeBatch = $m->batches->first();
                return [
                    'id'           => $m->id,
                    'sku'          => $m->sku,
                    'name'         => $m->name,
                    'unit'         => $m->unit?->abbreviation ?? 'pcs',
                    'packaging_unit' => $m->packaging_unit,
                    'packaging_conversion' => (int) ($m->packaging_conversion ?? 1),
                    'total_stock'  => (int) ($m->total_stock ?? 0),
                    'base_price'   => (float) $m->base_price,
                    'batch_id'     => $activeBatch?->id,
                    'batch_number' => $activeBatch?->batch_number,
                    'expired_at'   => $activeBatch?->expired_at?->format('M Y'),
                ];
            });

        return response()->json($medicines);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'sku' => 'required|string|unique:medicines,sku',
            'name' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'unit_id' => 'required|exists:units,id',
            'base_price' => 'required|numeric|min:0',
            'min_stock' => 'required|integer|min:0',
            'is_active' => 'boolean'
        ]);

        $medicine = Medicine::create($validated);
        return response()->json($medicine->load(['category', 'unit']), 201);
    }

    public function update(Request $request, Medicine $medicine)
    {
        $validated = $request->validate([
            'sku' => 'required|string|unique:medicines,sku,' . $medicine->id,
            'name' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'unit_id' => 'required|exists:units,id',
            'base_price' => 'required|numeric|min:0',
            'min_stock' => 'required|integer|min:0',
            'is_active' => 'boolean'
        ]);

        $medicine->update($validated);
        return response()->json($medicine->load(['category', 'unit']));
    }

    public function destroy(Medicine $medicine)
    {
        $medicine->update(['is_active' => false]);
        return response()->json(['message' => 'Medicine deactivated successfully.']);
    }
}
