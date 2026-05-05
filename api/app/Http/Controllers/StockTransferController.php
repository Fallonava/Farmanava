<?php

namespace App\Http\Controllers;

use App\Models\StockTransfer;
use App\Models\MedicineBatch;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StockTransferController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $query = StockTransfer::with([
            'fromBranch:id,name,city',
            'toBranch:id,name,city',
            'medicine:id,name,sku',
            'requester:id,name',
            'approver:id,name',
        ])->latest();

        // Non-owners only see transfers involving their branch
        if ($user->role !== 'owner') {
            $query->where(function ($q) use ($user) {
                $q->where('from_branch_id', $user->branch_id)
                  ->orWhere('to_branch_id', $user->branch_id);
            });
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        return response()->json($query->paginate(30)->items());
    }

    public function store(Request $request)
    {
        $request->validate([
            'from_branch_id' => 'required|exists:branches,id',
            'to_branch_id'   => 'required|exists:branches,id|different:from_branch_id',
            'medicine_id'    => 'required|exists:medicines,id',
            'quantity'       => 'required|integer|min:1',
            'notes'          => 'nullable|string|max:500',
        ]);

        $user = $request->user();

        // Check source stock availability
        $availableStock = MedicineBatch::where('branch_id', $request->from_branch_id)
            ->where('medicine_id', $request->medicine_id)
            ->sum('stock');

        if ($availableStock < $request->quantity) {
            return response()->json([
                'message' => "Stok tidak cukup. Tersedia: {$availableStock} unit."
            ], 422);
        }

        $transfer = StockTransfer::create([
            'from_branch_id' => $request->from_branch_id,
            'to_branch_id'   => $request->to_branch_id,
            'medicine_id'    => $request->medicine_id,
            'quantity'       => $request->quantity,
            'notes'          => $request->notes,
            'requested_by'   => $user->id,
            'status'         => 'pending',
        ]);

        // Notify owners
        Notification::createForOwners(
            'transfer_request',
            '📦 Permintaan Transfer Stok',
            "{$user->name} mengajukan transfer {$request->quantity} unit ke cabang tujuan.",
            'info',
            ['transfer_id' => $transfer->id]
        );

        return response()->json($transfer->load([
            'fromBranch:id,name', 'toBranch:id,name', 'medicine:id,name,sku'
        ]), 201);
    }

    public function update(Request $request, StockTransfer $stockTransfer)
    {
        $request->validate([
            'action' => ['required', Rule::in(['approve', 'reject', 'receive'])],
            'notes'  => 'nullable|string|max:500',
        ]);

        $user = $request->user();

        return DB::transaction(function () use ($request, $stockTransfer, $user) {
            match ($request->action) {
                'approve' => $this->handleApprove($stockTransfer, $user),
                'reject'  => $this->handleReject($stockTransfer, $request->notes),
                'receive' => $this->handleReceive($stockTransfer, $user),
            };

            return response()->json($stockTransfer->fresh([
                'fromBranch:id,name', 'toBranch:id,name', 'medicine:id,name,sku',
                'requester:id,name', 'approver:id,name',
            ]));
        });
    }

    private function handleApprove(StockTransfer $transfer, $user): void
    {
        if ($transfer->status !== 'pending') abort(422, 'Hanya transfer pending yang bisa disetujui.');

        // Deduct stock from source branch (FIFO)
        $remaining = $transfer->quantity;
        $batches = MedicineBatch::where('branch_id', $transfer->from_branch_id)
            ->where('medicine_id', $transfer->medicine_id)
            ->where('stock', '>', 0)
            ->orderBy('expired_at')
            ->get();

        foreach ($batches as $batch) {
            if ($remaining <= 0) break;
            $deduct = min($batch->stock, $remaining);
            $batch->decrement('stock', $deduct);
            $remaining -= $deduct;
        }

        if ($remaining > 0) abort(422, 'Stok tidak cukup untuk disetujui.');

        $transfer->update([
            'status'      => 'in_transit',
            'approved_by' => $user->id,
            'approved_at' => now(),
        ]);
    }

    private function handleReject(StockTransfer $transfer, ?string $notes): void
    {
        if ($transfer->status !== 'pending') abort(422, 'Hanya transfer pending yang bisa ditolak.');
        $transfer->update(['status' => 'rejected', 'notes' => $notes]);
    }

    private function handleReceive(StockTransfer $transfer, $user): void
    {
        if ($transfer->status !== 'in_transit') abort(422, 'Transfer belum dalam status in_transit.');

        // Add stock to destination branch as a new batch
        MedicineBatch::create([
            'branch_id'      => $transfer->to_branch_id,
            'medicine_id'    => $transfer->medicine_id,
            'batch_number'   => 'TRF-' . str_pad($transfer->id, 5, '0', STR_PAD_LEFT),
            'stock'          => $transfer->quantity,
            'purchase_price' => 0,
            'expired_at'     => now()->addYears(2), // inherit or set default
        ]);

        $transfer->update([
            'status'      => 'received',
            'received_at' => now(),
        ]);

        Notification::createForBranch(
            $transfer->to_branch_id,
            'transfer_received',
            '✅ Transfer Stok Diterima',
            "Transfer {$transfer->quantity} unit berhasil diterima.",
            'info',
            ['transfer_id' => $transfer->id]
        );
    }

    public function destroy(StockTransfer $stockTransfer)
    {
        if ($stockTransfer->status !== 'pending') {
            return response()->json(['message' => 'Hanya transfer pending yang bisa dibatalkan.'], 422);
        }
        $stockTransfer->delete();
        return response()->json(['message' => 'Transfer dibatalkan.']);
    }
}
