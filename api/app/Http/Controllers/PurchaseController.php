<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with(['supplier', 'user', 'branch'])
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }
        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        return $query->paginate(20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'supplier_id'           => 'required|exists:suppliers,id',
            'branch_id'             => 'nullable|exists:branches,id',
            'invoice_number'        => 'required|string|unique:purchases,invoice_number',
            'invoice_date'          => 'required|date',
            'due_date'              => 'nullable|date|after_or_equal:invoice_date',
            'discount_amount'       => 'nullable|numeric|min:0',
            'items'                 => 'required|array|min:1',
            'items.*.medicine_id'   => 'required|exists:medicines,id',
            'items.*.batch_number'  => 'nullable|string|max:100',
            'items.*.expired_date'  => 'nullable|date',
            'items.*.qty_packaged'  => 'required|integer|min:1',
            'items.*.hna_packaged'  => 'required|numeric|min:0',
            'items.*.conversion_factor' => 'required|integer|min:1',
        ]);

        DB::beginTransaction();
        try {
            $subtotal = 0;

            // Compute subtotal from items
            foreach ($validated['items'] as $item) {
                $subtotal += $item['qty_packaged'] * $item['hna_packaged'];
            }

            $discountAmount = $validated['discount_amount'] ?? 0;
            $subtotalAfterDiscount = $subtotal - $discountAmount;
            // PPN 11% applied after discount
            $vatAmount  = round($subtotalAfterDiscount * 0.11, 2);
            $grandTotal = $subtotalAfterDiscount + $vatAmount;

            $userId = auth()->id();
            $branchId = $validated['branch_id'] ?? auth()->user()->branch_id ?? null;
            if (!$branchId) {
                // Try to get from current auth user
                $branchId = optional(auth()->user())->branch_id;
            }

            $purchase = Purchase::create([
                'supplier_id'       => $validated['supplier_id'],
                'branch_id'         => $branchId,
                'user_id'           => $userId,
                'invoice_number'    => $validated['invoice_number'],
                'invoice_date'      => $validated['invoice_date'],
                'due_date'          => $validated['due_date'] ?? null,
                'subtotal'          => $subtotal,
                'discount_amount'   => $discountAmount,
                'vat_amount'        => $vatAmount,
                'grand_total'       => $grandTotal,
                'status'            => 'pending',
            ]);

            foreach ($validated['items'] as $itemData) {
                $qtyReceived = $itemData['qty_packaged'] * $itemData['conversion_factor'];
                $hnaPerUnit  = round($itemData['hna_packaged'] / $itemData['conversion_factor'], 4);

                PurchaseItem::create([
                    'purchase_id'       => $purchase->id,
                    'medicine_id'       => $itemData['medicine_id'],
                    'batch_number'      => $itemData['batch_number'] ?? null,
                    'expired_date'      => $itemData['expired_date'] ?? null,
                    'qty_packaged'      => $itemData['qty_packaged'],
                    'hna_packaged'      => $itemData['hna_packaged'],
                    'conversion_factor' => $itemData['conversion_factor'],
                    'hna_per_unit'      => $hnaPerUnit,
                    'qty_received'      => $qtyReceived,
                ]);

                // Create medicine batch (stok masuk)
                MedicineBatch::create([
                    'medicine_id'    => $itemData['medicine_id'],
                    'branch_id'      => $branchId,
                    'batch_number'   => $itemData['batch_number'] ?? 'PO-' . $purchase->id,
                    'expired_at'     => $itemData['expired_date'] ?? null,
                    'stock'          => $qtyReceived,
                    'purchase_price' => $hnaPerUnit,
                ]);

                // Update HNA on medicine master (moving average jika stok sudah ada)
                $medicine = Medicine::find($itemData['medicine_id']);
                if ($medicine && $hnaPerUnit > 0) {
                    $medicine->hna = $hnaPerUnit;
                    // Recalculate base_price using dynamic formula
                    $medicine->base_price = round(
                        $hnaPerUnit * (1 + ($medicine->vat_percentage / 100)) * (1 + ($medicine->margin_percentage / 100)),
                        2
                    );
                    $medicine->save();
                }

                $balance = MedicineBatch::where('medicine_id', $itemData['medicine_id'])->sum('stock');
                \App\Models\StockLedger::create([
                    'medicine_id'      => $itemData['medicine_id'],
                    'branch_id'        => $branchId,
                    'type'             => 'in',
                    'source_type'      => 'purchase',
                    'source_id'        => $purchase->id,
                    'qty_change'       => $qtyReceived,
                    'balance'          => $balance,
                    'reference_number' => $validated['invoice_number'],
                    'user_id'          => $userId,
                ]);
            }

            DB::commit();
            return response()->json($purchase->load(['supplier', 'items.medicine']), 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Gagal menyimpan faktur: ' . $e->getMessage()], 500);
        }
    }

    public function show(Purchase $purchase)
    {
        return $purchase->load(['supplier', 'branch', 'user', 'items.medicine.unit']);
    }

    /**
     * Tandai faktur sebagai Lunas
     */
    public function markPaid(Purchase $purchase)
    {
        if ($purchase->status === 'paid') {
            return response()->json(['message' => 'Faktur sudah lunas sebelumnya.'], 400);
        }

        $purchase->update(['status' => 'paid']);

        \App\Models\CashLedger::create([
            'branch_id' => $purchase->branch_id,
            'type' => 'out',
            'category' => 'purchase',
            'amount' => $purchase->grand_total,
            'description' => "Pembayaran Faktur Kulakan - " . $purchase->invoice_number,
            'reference_type' => Purchase::class,
            'reference_id' => $purchase->id,
            'user_id' => auth()->id(),
        ]);

        return response()->json(['message' => 'Faktur ditandai lunas.', 'purchase' => $purchase]);
    }

    public function destroy(Purchase $purchase)
    {
        // Hanya boleh hapus jika masih pending
        if ($purchase->status !== 'pending') {
            return response()->json(['message' => 'Faktur yang sudah lunas tidak bisa dihapus.'], 422);
        }
        $purchase->delete();
        return response()->json(['message' => 'Faktur dihapus.']);
    }
}
