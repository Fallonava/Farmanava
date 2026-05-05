<?php

namespace App\Http\Controllers;

use App\Models\MedicineBatch;
use App\Models\Notification;
use App\Models\StockAdjustment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockAdjustmentController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $query = StockAdjustment::with([
            'branch:id,name,city',
            'medicine:id,name,sku',
            'batch:id,batch_number,expired_at',
            'creator:id,name',
            'approver:id,name',
        ])->latest();

        if ($user->role !== 'owner') {
            $query->where('branch_id', $user->branch_id);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        return response()->json($query->paginate(30)->items());
    }

    public function store(Request $request)
    {
        $request->validate([
            'medicine_batch_id' => 'required|exists:medicine_batches,id',
            'type'              => 'required|in:add,subtract,set',
            'quantity'          => 'required|integer|min:0',
            'reason'            => 'required|in:damaged,expired,lost,found,correction,return_supplier,other',
            'notes'             => 'nullable|string|max:500',
        ]);

        $user = $request->user();
        $batch = MedicineBatch::findOrFail($request->medicine_batch_id);

        if ($user->role !== 'owner' && $batch->branch_id !== $user->branch_id) {
            abort(403, 'Unauthorized access to this batch.');
        }

        $qtyBefore = $batch->stock;
        $qtyChange = 0;
        $qtyAfter = 0;

        if ($request->type === 'add') {
            $qtyChange = $request->quantity;
            $qtyAfter = $qtyBefore + $qtyChange;
        } elseif ($request->type === 'subtract') {
            $qtyChange = -$request->quantity;
            $qtyAfter = max(0, $qtyBefore + $qtyChange); // cannot go below 0
            $qtyChange = $qtyAfter - $qtyBefore; // re-adjust change
        } elseif ($request->type === 'set') {
            $qtyAfter = $request->quantity;
            $qtyChange = $qtyAfter - $qtyBefore;
        }

        if ($qtyChange === 0) {
            return response()->json(['message' => 'Tidak ada perubahan stok.'], 422);
        }

        // Logic approval: if owner, auto-approve. If staff and subtract/loss, pending owner.
        // Let's simplify: if owner -> approved. If staff -> pending.
        $status = $user->role === 'owner' ? 'approved' : 'pending';

        return DB::transaction(function () use ($request, $user, $batch, $qtyBefore, $qtyChange, $qtyAfter, $status) {
            $adj = StockAdjustment::create([
                'branch_id'         => $batch->branch_id,
                'medicine_id'       => $batch->medicine_id,
                'medicine_batch_id' => $batch->id,
                'type'              => $request->type,
                'quantity_before'   => $qtyBefore,
                'quantity_change'   => $qtyChange,
                'quantity_after'    => $qtyAfter,
                'reason'            => $request->reason,
                'notes'             => $request->notes,
                'created_by'        => $user->id,
                'status'            => $status,
                'approved_by'       => $status === 'approved' ? $user->id : null,
                'approved_at'       => $status === 'approved' ? now() : null,
            ]);

            if ($status === 'approved') {
                $batch->update(['stock' => $qtyAfter]);
            } else {
                // Notify owners about pending adjustment
                Notification::createForOwners(
                    'stock_adjustment_request',
                    '⚖️ Permintaan Penyesuaian Stok',
                    "{$user->name} mengajukan penyesuaian stok ({$qtyChange}) dengan alasan: {$request->reason}.",
                    'warning',
                    ['adjustment_id' => $adj->id]
                );
            }

            return response()->json($adj->load(['medicine', 'batch', 'creator']), 201);
        });
    }

    public function update(Request $request, StockAdjustment $stockAdjustment)
    {
        $user = $request->user();
        if ($user->role !== 'owner') abort(403, 'Unauthorized.');

        $request->validate([
            'action' => 'required|in:approve,reject',
            'notes'  => 'nullable|string|max:500',
        ]);

        if ($stockAdjustment->status !== 'pending') {
            abort(422, 'Hanya status pending yang bisa diproses.');
        }

        return DB::transaction(function () use ($request, $stockAdjustment, $user) {
            if ($request->action === 'approve') {
                $batch = MedicineBatch::find($stockAdjustment->medicine_batch_id);
                if ($batch) {
                    $newStock = max(0, $batch->stock + $stockAdjustment->quantity_change);
                    $batch->update(['stock' => $newStock]);
                }

                $stockAdjustment->update([
                    'status'      => 'approved',
                    'approved_by' => $user->id,
                    'approved_at' => now(),
                    'notes'       => $request->notes ? $stockAdjustment->notes . " | Note Owner: " . $request->notes : $stockAdjustment->notes,
                ]);

                Notification::createForBranch(
                    $stockAdjustment->branch_id,
                    'stock_adjustment_approved',
                    '✅ Penyesuaian Stok Disetujui',
                    "Permintaan penyesuaian stok untuk obat {$stockAdjustment->medicine?->name} telah disetujui.",
                    'info',
                    ['adjustment_id' => $stockAdjustment->id]
                );
            } else {
                $stockAdjustment->update([
                    'status' => 'rejected',
                    'notes'  => $request->notes ? $stockAdjustment->notes . " | Reject Reason: " . $request->notes : $stockAdjustment->notes,
                ]);
            }

            return response()->json($stockAdjustment->fresh(['medicine', 'batch', 'creator', 'approver']));
        });
    }
}
