<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use App\Models\MedicineBatch;
use Illuminate\Http\Request;

class BatchController extends Controller
{
    /**
     * Riwayat penerimaan batch — Owner melihat semua, PJ/Kasir melihat cabang sendiri.
     */
    public function index(Request $request)
    {
        $perPage = $request->query('per_page', 15);
        $search = $request->query('search', '');

        $query = MedicineBatch::with('medicine:id,name,sku');

        $user = $request->user();
        if (! $user->isOwner()) {
            $query->where('branch_id', $user->branch_id);
        }

        if (!empty($search)) {
            $query->whereHas('medicine', function($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                  ->orWhere('sku', 'ilike', "%{$search}%");
            })->orWhere('batch_number', 'ilike', "%{$search}%");
        }

        $batches = $query->orderBy('created_at', 'desc')->paginate($perPage);

        // Transform collection inside pagination
        $batches->getCollection()->transform(fn ($b) => [
            'id'             => $b->id,
            'batch_number'   => $b->batch_number,
            'medicine_id'    => $b->medicine_id,
            'medicine_name'  => $b->medicine->name,
            'medicine_sku'   => $b->medicine->sku,
            'purchase_price' => (float) $b->purchase_price,
            'stock'          => $b->stock,
            'expired_at'     => $b->expired_at?->format('Y-m-d'),
            'received_at'    => $b->created_at->format('d M Y'),
            'branch_id'      => $b->branch_id,
        ]);

        return response()->json($batches);
    }

    /**
     * Catat penerimaan batch baru. Branch_id otomatis dari user yang login.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'medicine_id'    => 'required|exists:medicines,id',
            'batch_number'   => 'required|string|unique:medicine_batches,batch_number',
            'purchase_price' => 'required|numeric|min:0',
            'stock'          => 'required|integer|min:1',
            'expired_at'     => 'required|date|after:today',
        ]);

        $validated['branch_id'] = $request->user()->branch_id;

        $batch = MedicineBatch::create($validated);

        return response()->json(
            $batch->load('medicine:id,name,sku'),
            201
        );
    }
}

