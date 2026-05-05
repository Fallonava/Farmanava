<?php

namespace App\Http\Controllers;

use App\Models\CashLedger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CashLedgerController extends Controller
{
    public function index(Request $request)
    {
        $start = $request->input('start', now()->startOfMonth()->toDateString());
        $end = $request->input('end', now()->toDateString());
        $branchId = $request->user()->isOwner() ? $request->input('branch_id') : $request->user()->branch_id;

        $query = CashLedger::with(['user:id,name', 'branch:id,name'])
            ->whereBetween('created_at', [$start . ' 00:00:00', $end . ' 23:59:59']);

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        $ledgers = $query->orderBy('created_at', 'desc')->get();

        $totalIn = $ledgers->where('type', 'in')->sum('amount');
        $totalOut = $ledgers->where('type', 'out')->sum('amount');
        $netProfit = $totalIn - $totalOut;

        // Breakdown by category
        $breakdown = $ledgers->groupBy('category')->map(function ($group) {
            return [
                'type' => $group->first()->type,
                'total' => $group->sum('amount')
            ];
        });

        return response()->json([
            'ledgers' => $ledgers,
            'summary' => [
                'total_in' => $totalIn,
                'total_out' => $totalOut,
                'net_profit' => $netProfit,
                'breakdown' => $breakdown
            ]
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|in:in,out',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0',
            'description' => 'required|string',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        $branchId = $request->user()->isOwner() ? ($validated['branch_id'] ?? null) : $request->user()->branch_id;

        $ledger = CashLedger::create([
            'branch_id' => $branchId,
            'type' => $validated['type'],
            'category' => $validated['category'],
            'amount' => $validated['amount'],
            'description' => $validated['description'],
            'user_id' => $request->user()->id,
        ]);

        return response()->json($ledger->load(['user', 'branch']), 201);
    }
}
