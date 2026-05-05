<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    public function index()
    {
        $branches = Branch::withCount(['users', 'transactions'])->get()->map(function ($branch) {
            return [
                'id'                    => $branch->id,
                'name'                  => $branch->name,
                'address'               => $branch->address,
                'phone'                 => $branch->phone,
                'city'                  => $branch->city,
                'license_number'        => $branch->license_number,
                'is_active'             => $branch->is_active,
                'users_count'           => $branch->users_count,
                'transactions_count'    => $branch->transactions_count,
                'today_revenue'         => $branch->todayRevenue(),
                'today_transactions'    => $branch->todayTransactionCount(),
                'low_stock_count'       => $branch->lowStockCount(),
                'created_at'            => $branch->created_at->format('d M Y'),
            ];
        });

        return response()->json($branches);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'           => 'required|string|max:255',
            'address'        => 'nullable|string',
            'phone'          => 'nullable|string|max:20',
            'city'           => 'nullable|string|max:100',
            'license_number' => 'nullable|string|max:100',
            'is_active'      => 'boolean',
        ]);

        $branch = Branch::create($validated);

        return response()->json($branch, 201);
    }

    public function update(Request $request, Branch $branch)
    {
        $validated = $request->validate([
            'name'           => 'required|string|max:255',
            'address'        => 'nullable|string',
            'phone'          => 'nullable|string|max:20',
            'city'           => 'nullable|string|max:100',
            'license_number' => 'nullable|string|max:100',
            'is_active'      => 'boolean',
        ]);

        $branch->update($validated);

        return response()->json($branch);
    }

    public function destroy(Branch $branch)
    {
        // Soft check: don't delete if has active users/transactions
        if ($branch->users()->count() > 0 || $branch->transactions()->count() > 0) {
            return response()->json([
                'message' => 'Cabang tidak dapat dihapus karena masih memiliki karyawan atau transaksi terkait. Nonaktifkan cabang ini.'
            ], 422);
        }

        $branch->delete();
        return response()->json(['message' => 'Cabang berhasil dihapus.']);
    }

    /**
     * HQ aggregate stats across all branches.
     */
    public function hqStats()
    {
        $branches = Branch::where('is_active', true)->get();

        $totalRevenue = 0;
        $totalTransactions = 0;
        $branchSummaries = [];

        foreach ($branches as $b) {
            $rev = $b->todayRevenue();
            $trx = $b->todayTransactionCount();
            $totalRevenue += $rev;
            $totalTransactions += $trx;

            $branchSummaries[] = [
                'id'                 => $b->id,
                'name'               => $b->name,
                'city'               => $b->city,
                'today_revenue'      => $rev,
                'today_transactions' => $trx,
                'low_stock_count'    => $b->lowStockCount(),
                'is_active'          => $b->is_active,
            ];
        }

        return response()->json([
            'total_branches'           => $branches->count(),
            'total_today_revenue'      => $totalRevenue,
            'total_today_transactions' => $totalTransactions,
            'branches'                 => $branchSummaries,
        ]);
    }
}
