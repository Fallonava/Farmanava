<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use Illuminate\Http\Request;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function getStats(Request $request)
    {
        $today = Carbon::today();
        $user  = $request->user();

        // Determine scope: Owner can filter by ?branch_id or see all; others see their branch
        $branchId = null;
        if ($user->isOwner()) {
            $branchId = $request->input('branch_id'); // null = all branches (HQ mode)
        } else {
            $branchId = $user->branch_id;
        }

        $scopeQuery = function ($query) use ($branchId) {
            if ($branchId) {
                $query->where('branch_id', $branchId);
            }
        };

        // Total Penjualan Hari Ini
        $totalPenjualan = Transaction::whereDate('created_at', $today)
            ->where('status', 'completed')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('total_amount');

        // Total Transaksi Hari Ini
        $totalTransaksi = Transaction::whereDate('created_at', $today)
            ->where('status', 'completed')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->count();

        // Stok Menipis (per branch or global)
        $medicinesQuery = Medicine::withSum([
            'batches as total_stock' => function ($q) use ($branchId) {
                if ($branchId) $q->where('branch_id', $branchId);
            }
        ], 'stock');

        $stokMenipis = $medicinesQuery->get()->filter(function ($medicine) {
            return ($medicine->total_stock ?? 0) <= $medicine->min_stock;
        })->count();

        // Obat Expired (dalam 30 hari)
        $obatExpired = MedicineBatch::where('expired_at', '<=', Carbon::now()->addDays(30))
            ->where('stock', '>', 0)
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->count();

        // ─── NEW FINANCIAL KPIs ───────────────────────────────────────────
        $cashInTotal = \App\Models\CashLedger::where('type', 'in')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('amount');
        $cashOutTotal = \App\Models\CashLedger::where('type', 'out')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('amount');
        $currentCash = $cashInTotal - $cashOutTotal;

        $todayCashIn = \App\Models\CashLedger::where('type', 'in')
            ->whereDate('created_at', $today)
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('amount');
        $todayCashOut = \App\Models\CashLedger::where('type', 'out')
            ->whereDate('created_at', $today)
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('amount');
        $todayProfit = $todayCashIn - $todayCashOut;

        // ─── FAST MOVING MEDICINES (TODAY) ─────────────────────────────────
        $topMedicines = \Illuminate\Support\Facades\DB::table('transaction_items')
            ->join('transactions', 'transaction_items.transaction_id', '=', 'transactions.id')
            ->join('medicines', 'transaction_items.medicine_id', '=', 'medicines.id')
            ->whereDate('transactions.created_at', $today)
            ->where('transactions.status', 'completed')
            ->when($branchId, fn($q) => $q->where('transactions.branch_id', $branchId))
            ->select('medicines.name', 'medicines.sku', \Illuminate\Support\Facades\DB::raw('SUM(transaction_items.qty) as total_qty'), \Illuminate\Support\Facades\DB::raw('SUM(transaction_items.subtotal) as total_revenue'))
            ->groupBy('medicines.id', 'medicines.name', 'medicines.sku')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get();

        // Chart Data (Pendapatan 7 Hari Terakhir)
        $chartData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dailyTotal = Transaction::whereDate('created_at', $date)
                ->where('status', 'completed')
                ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
                ->sum('total_amount');

            $chartData[] = [
                'name'  => $date->locale('id')->isoFormat('ddd'),
                'total' => (float) $dailyTotal
            ];
        }

        // Recent Transactions
        $recentTransactions = Transaction::with(['user', 'branch:id,name'])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function ($trx) {
                return [
                    'id'          => $trx->invoice_number,
                    'desc'        => 'Kasir: ' . ($trx->user->name ?? 'Kasir'),
                    'branch'      => $trx->branch?->name ?? '—',
                    'time'        => $trx->created_at->diffForHumans(),
                    'amt'         => 'Rp ' . number_format($trx->total_amount, 0, ',', '.')
                ];
            });

        return response()->json([
            'stats' => [
                'total_penjualan' => 'Rp ' . number_format($totalPenjualan, 0, ',', '.'),
                'total_transaksi' => $totalTransaksi . ' Struk',
                'stok_menipis'    => $stokMenipis . ' Item',
                'obat_expired'    => $obatExpired . ' Batch',
                'current_cash'    => 'Rp ' . number_format($currentCash, 0, ',', '.'),
                'today_profit'    => 'Rp ' . number_format($todayProfit, 0, ',', '.'),
                'is_profit_positive' => $todayProfit >= 0,
            ],
            'top_medicines'       => $topMedicines,
            'chart_data'          => $chartData,
            'recent_transactions' => $recentTransactions,
            'current_branch_id'   => $branchId,
            'is_hq_mode'          => $user->isOwner() && ! $branchId,
        ]);
    }
}

