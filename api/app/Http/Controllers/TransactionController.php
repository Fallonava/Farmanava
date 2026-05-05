<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\MedicineBatch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class TransactionController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'items'                  => 'required|array|min:1',
            'items.*.medicine_id'    => 'required|exists:medicines,id',
            'items.*.medicine_batch_id' => 'nullable|exists:medicine_batches,id',
            'items.*.qty'            => 'required|integer|min:1',
            'items.*.unit_price'     => 'required|numeric|min:0',
            'payment_method'         => 'required|in:cash,qris,debit,kredit',
            'doctor_name'            => 'nullable|string|max:255',
            'patient_name'           => 'nullable|string|max:255',
            'prescription_number'    => 'nullable|string|max:255',
            'discount_amount'        => 'nullable|numeric|min:0',
            'prescription_id'        => 'nullable|exists:prescriptions,id',
        ]);

        return DB::transaction(function () use ($request) {
            $invoiceNumber = 'TRX-' . now()->format('Ymd') . '-' . str_pad(
                Transaction::whereDate('created_at', today())->count() + 1,
                4, '0', STR_PAD_LEFT
            );

            $subTotalAmount = 0;
            $itemsPayload = [];

            foreach ($request->items as $item) {
                // Deduct stock FIFO
                $batchId = $item['medicine_batch_id'] ?? null;

                if ($batchId) {
                    $batch = MedicineBatch::lockForUpdate()->findOrFail($batchId);
                } else {
                    // Auto-pick earliest expiry batch with enough stock
                    $batch = MedicineBatch::where('medicine_id', $item['medicine_id'])
                        ->where('stock', '>', 0)
                        ->orderBy('expired_at', 'asc')
                        ->lockForUpdate()
                        ->firstOrFail();
                }

                if ($batch->stock < $item['qty']) {
                    return response()->json([
                        'message' => "Stok tidak cukup untuk batch {$batch->batch_number}."
                    ], 422);
                }

                $batch->decrement('stock', $item['qty']);

                $subtotal = $item['qty'] * $item['unit_price'];
                $subTotalAmount += $subtotal;

                $itemsPayload[] = [
                    'medicine_id'       => $item['medicine_id'],
                    'medicine_batch_id' => $batch->id,
                    'qty'               => $item['qty'],
                    'unit_price'        => $item['unit_price'],
                    'subtotal'          => $subtotal,
                ];
            }

            $discountAmount = $request->input('discount_amount', 0);
            $totalAmount = max(0, $subTotalAmount - $discountAmount);

            $transaction = Transaction::create([
                'invoice_number'      => $invoiceNumber,
                'user_id'             => $request->user()->id,
                'branch_id'           => $request->user()->branch_id, // auto-tag from user's branch
                'total_amount'        => $totalAmount,
                'payment_method'      => $request->payment_method,
                'status'              => 'completed',
                'doctor_name'         => $request->doctor_name,
                'patient_name'        => $request->patient_name,
                'prescription_number' => $request->prescription_number,
                'discount_amount'     => $discountAmount,
            ]);

            foreach ($itemsPayload as &$p) {
                $p['transaction_id'] = $transaction->id;
                $p['created_at']     = now();
                $p['updated_at']     = now();
            }

            TransactionItem::insert($itemsPayload);

            $ledgerPayload = [];
            foreach ($itemsPayload as $p) {
                $balance = MedicineBatch::where('medicine_id', $p['medicine_id'])->sum('stock');
                $ledgerPayload[] = [
                    'medicine_id'      => $p['medicine_id'],
                    'branch_id'        => $request->user()->branch_id,
                    'type'             => 'out',
                    'source_type'      => 'sale',
                    'source_id'        => $transaction->id,
                    'qty_change'       => $p['qty'],
                    'balance'          => $balance,
                    'reference_number' => $invoiceNumber,
                    'user_id'          => $request->user()->id,
                    'created_at'       => now(),
                    'updated_at'       => now(),
                ];
            }
            \App\Models\StockLedger::insert($ledgerPayload);

            \App\Models\CashLedger::create([
                'branch_id' => $request->user()->branch_id,
                'type' => 'in',
                'category' => 'sales',
                'amount' => $totalAmount,
                'description' => "Penjualan Kasir - " . $invoiceNumber,
                'reference_type' => Transaction::class,
                'reference_id' => $transaction->id,
                'user_id' => $request->user()->id,
            ]);

            // Update prescription if provided
            if ($request->filled('prescription_id')) {
                \App\Models\Prescription::where('id', $request->prescription_id)
                    ->update([
                        'status'         => 'completed',
                        'transaction_id' => $transaction->id,
                    ]);
            }

            // Fetch the items with medicine details to return to the frontend
            $transactionWithItems = Transaction::with('items.medicine')->find($transaction->id);

            return response()->json([
                'message'        => 'Transaksi berhasil disimpan.',
                'invoice_number' => $transaction->invoice_number,
                'total_amount'   => $transaction->total_amount,
                'discount_amount'=> $transaction->discount_amount,
                'payment_method' => $transaction->payment_method,
                'cash_given'     => $request->input('cash_given'),
                'change_amount'  => $request->input('change_amount'),
                'items'          => $transactionWithItems->items->map(function ($item) {
                    return [
                        'qty' => $item->qty,
                        'unit_price' => $item->unit_price,
                        'medicine' => [
                            'name' => $item->medicine->name
                        ]
                    ];
                })
            ], 201);
        });
    }
}
