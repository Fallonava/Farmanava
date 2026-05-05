<?php

namespace App\Http\Controllers;

use App\Models\PurchaseReturn;
use App\Models\PurchaseReturnItem;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\MedicineBatch;
use App\Models\StockLedger;
use App\Models\CashLedger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReturnController extends Controller
{
    // --- Purchase Returns (Retur ke PBF) ---
    public function indexPurchaseReturns(Request $request)
    {
        $query = PurchaseReturn::with(['user', 'branch'])->orderByDesc('created_at');
        if ($request->user()->branch_id) $query->where('branch_id', $request->user()->branch_id);
        return $query->paginate(20);
    }

    public function storePurchaseReturn(Request $request)
    {
        $validated = $request->validate([
            'purchase_id' => 'required|exists:purchases,id',
            'reason' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.purchase_item_id' => 'required|exists:purchase_items,id',
            'items.*.medicine_id' => 'required|exists:medicines,id',
            'items.*.qty_returned' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();
        try {
            $branchId = $request->user()->branch_id;
            
            $totalAmount = 0;
            foreach ($validated['items'] as $item) {
                $totalAmount += $item['qty_returned'] * $item['unit_price'];
            }

            $returnNumber = 'PR-' . now()->format('Ymd') . '-' . rand(1000, 9999);

            $purchaseReturn = PurchaseReturn::create([
                'purchase_id' => $validated['purchase_id'],
                'branch_id' => $branchId,
                'return_date' => now()->toDateString(),
                'return_number' => $returnNumber,
                'total_amount' => $totalAmount,
                'status' => 'completed',
                'reason' => $validated['reason'],
                'user_id' => $request->user()->id,
            ]);

            foreach ($validated['items'] as $item) {
                $subtotal = $item['qty_returned'] * $item['unit_price'];
                
                PurchaseReturnItem::create([
                    'purchase_return_id' => $purchaseReturn->id,
                    'purchase_item_id' => $item['purchase_item_id'],
                    'medicine_id' => $item['medicine_id'],
                    'qty_returned' => $item['qty_returned'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $subtotal,
                ]);

                // Deduct stock (since we are returning to supplier)
                // Just deduct from the latest batch or a specific batch. For simplicity, find any batch with stock.
                $batch = MedicineBatch::where('medicine_id', $item['medicine_id'])
                    ->where('stock', '>=', $item['qty_returned'])
                    ->first();
                
                if ($batch) {
                    $batch->decrement('stock', $item['qty_returned']);
                }

                $balance = MedicineBatch::where('medicine_id', $item['medicine_id'])->sum('stock');
                
                StockLedger::create([
                    'medicine_id' => $item['medicine_id'],
                    'branch_id' => $branchId,
                    'type' => 'out', // Stok berkurang karena dikembalikan ke PBF
                    'source_type' => 'purchase_return',
                    'source_id' => $purchaseReturn->id,
                    'qty_change' => $item['qty_returned'],
                    'balance' => $balance,
                    'reference_number' => $returnNumber,
                    'user_id' => $request->user()->id,
                ]);
            }

            // Uang kembali dari PBF masuk ke Kas
            CashLedger::create([
                'branch_id' => $branchId,
                'type' => 'in',
                'category' => 'refund',
                'amount' => $totalAmount,
                'description' => "Pengembalian dana Retur Pembelian - " . $returnNumber,
                'reference_type' => PurchaseReturn::class,
                'reference_id' => $purchaseReturn->id,
                'user_id' => $request->user()->id,
            ]);

            DB::commit();
            return response()->json($purchaseReturn, 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Gagal memproses retur pembelian: ' . $e->getMessage()], 500);
        }
    }

    // --- Sales Returns (Retur dari Pelanggan) ---
    public function indexSalesReturns(Request $request)
    {
        $query = SalesReturn::with(['user', 'branch'])->orderByDesc('created_at');
        if ($request->user()->branch_id) $query->where('branch_id', $request->user()->branch_id);
        return $query->paginate(20);
    }

    public function storeSalesReturn(Request $request)
    {
        $validated = $request->validate([
            'transaction_id' => 'required|exists:transactions,id',
            'reason' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.transaction_item_id' => 'required|exists:transaction_items,id',
            'items.*.medicine_id' => 'required|exists:medicines,id',
            'items.*.qty_returned' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.condition' => 'required|in:good,damaged',
        ]);

        DB::beginTransaction();
        try {
            $branchId = $request->user()->branch_id;
            
            $totalAmount = 0;
            foreach ($validated['items'] as $item) {
                $totalAmount += $item['qty_returned'] * $item['unit_price'];
            }

            $returnNumber = 'SR-' . now()->format('Ymd') . '-' . rand(1000, 9999);

            $salesReturn = SalesReturn::create([
                'transaction_id' => $validated['transaction_id'],
                'branch_id' => $branchId,
                'return_date' => now()->toDateString(),
                'return_number' => $returnNumber,
                'total_amount' => $totalAmount,
                'status' => 'completed',
                'reason' => $validated['reason'],
                'user_id' => $request->user()->id,
            ]);

            foreach ($validated['items'] as $item) {
                $subtotal = $item['qty_returned'] * $item['unit_price'];
                
                SalesReturnItem::create([
                    'sales_return_id' => $salesReturn->id,
                    'transaction_item_id' => $item['transaction_item_id'],
                    'medicine_id' => $item['medicine_id'],
                    'qty_returned' => $item['qty_returned'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $subtotal,
                    'condition' => $item['condition'],
                ]);

                // Add stock back if condition is good
                if ($item['condition'] === 'good') {
                    // Add to latest active batch
                    $batch = MedicineBatch::where('medicine_id', $item['medicine_id'])
                        ->orderBy('expired_at', 'desc')
                        ->first();
                    
                    if ($batch) {
                        $batch->increment('stock', $item['qty_returned']);
                    }

                    $balance = MedicineBatch::where('medicine_id', $item['medicine_id'])->sum('stock');
                    
                    StockLedger::create([
                        'medicine_id' => $item['medicine_id'],
                        'branch_id' => $branchId,
                        'type' => 'in', // Stok kembali
                        'source_type' => 'sales_return',
                        'source_id' => $salesReturn->id,
                        'qty_change' => $item['qty_returned'],
                        'balance' => $balance,
                        'reference_number' => $returnNumber,
                        'user_id' => $request->user()->id,
                    ]);
                }
            }

            // Refund uang ke pelanggan memotong Kas
            CashLedger::create([
                'branch_id' => $branchId,
                'type' => 'out',
                'category' => 'refund',
                'amount' => $totalAmount,
                'description' => "Refund Retur Penjualan Kasir - " . $returnNumber,
                'reference_type' => SalesReturn::class,
                'reference_id' => $salesReturn->id,
                'user_id' => $request->user()->id,
            ]);

            DB::commit();
            return response()->json($salesReturn, 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Gagal memproses retur penjualan: ' . $e->getMessage()], 500);
        }
    }
}
