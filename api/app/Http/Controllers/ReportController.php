<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    /**
     * Laporan penjualan harian atau rentang tanggal.
     * GET /api/reports/sales?start=2026-04-01&end=2026-04-30&branch_id=1
     */
    public function sales(Request $request)
    {
        $start    = $request->input('start', now()->startOfMonth()->toDateString());
        $end      = $request->input('end',   now()->toDateString());
        $user     = $request->user();
        $branchId = $user->isOwner()
            ? $request->input('branch_id')
            : $user->branch_id;

        $transactions = Transaction::with(['items.medicine:id,name,sku', 'branch:id,name'])
            ->whereBetween('created_at', [
                $start . ' 00:00:00',
                $end   . ' 23:59:59',
            ])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn ($t) => [
                'id'             => $t->id,
                'invoice_number' => $t->invoice_number,
                'total_amount'   => (float) $t->total_amount,
                'payment_method' => $t->payment_method,
                'status'         => $t->status,
                'date'           => $t->created_at->format('d M Y H:i'),
                'items_count'    => $t->items->count(),
                'branch'         => $t->branch?->name ?? '—',
            ]);

        // Daily summary chart data
        $dailySummary = Transaction::selectRaw(
                'DATE(created_at) as date, COUNT(*) as total_trx, SUM(total_amount) as total_revenue'
            )
            ->whereBetween('created_at', [$start . ' 00:00:00', $end . ' 23:59:59'])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return response()->json([
            'transactions'  => $transactions,
            'daily_summary' => $dailySummary,
            'totals' => [
                'revenue'     => $transactions->sum('total_amount'),
                'count'       => $transactions->count(),
                'avg_order'   => $transactions->count() > 0
                    ? round($transactions->sum('total_amount') / $transactions->count())
                    : 0,
            ],
        ]);
    }

    /**
     * Laporan stok kritis (di bawah min_stock).
     * GET /api/reports/low-stock
     */
    public function lowStock()
    {
        $medicines = Medicine::with(['unit:id,abbreviation', 'category:id,name'])
            ->withSum('batches as total_stock', 'stock')
            ->where('is_active', true)
            ->havingRaw('COALESCE(SUM(medicine_batches.stock), 0) <= medicines.min_stock')
            ->join('medicine_batches', 'medicines.id', '=', 'medicine_batches.medicine_id', 'left')
            ->groupBy('medicines.id')
            ->select('medicines.*')
            ->get()
            ->map(fn ($m) => [
                'id'          => $m->id,
                'sku'         => $m->sku,
                'name'        => $m->name,
                'category'    => $m->category->name ?? '-',
                'unit'        => $m->unit->abbreviation ?? 'pcs',
                'total_stock' => (int) ($m->total_stock ?? 0),
                'min_stock'   => $m->min_stock,
                'deficit'     => max(0, $m->min_stock - (int) ($m->total_stock ?? 0)),
            ]);

        return response()->json($medicines);
    }

    /**
     * Laporan obat mendekati/sudah kadaluarsa.
     * GET /api/reports/expiry?days=30
     */
    public function expiry(Request $request)
    {
        $days = (int) $request->input('days', 30);

        $batches = MedicineBatch::with('medicine:id,name,sku,category_id')
            ->with('medicine.category:id,name')
            ->where('stock', '>', 0)
            ->where('expired_at', '<=', now()->addDays($days))
            ->orderBy('expired_at', 'asc')
            ->get()
            ->map(fn ($b) => [
                'id'            => $b->id,
                'batch_number'  => $b->batch_number,
                'medicine_name' => $b->medicine->name,
                'medicine_sku'  => $b->medicine->sku,
                'category'      => $b->medicine->category->name ?? '-',
                'stock'         => $b->stock,
                'expired_at'    => $b->expired_at->format('d M Y'),
                'days_left'     => now()->diffInDays($b->expired_at, false),
                'is_expired'    => $b->expired_at->isPast(),
            ]);

        return response()->json($batches);
    }

    /**
     * Laporan Analytics Lanjutan (Tier 2 Enterprise Feature).
     * GET /api/reports/advanced?start=...&end=...&branch_id=...
     */
    public function advanced(Request $request)
    {
        $start    = $request->input('start', now()->startOfMonth()->toDateString());
        $end      = $request->input('end',   now()->toDateString());
        $user     = $request->user();
        $branchId = $user->isOwner() ? $request->input('branch_id') : $user->branch_id;

        // 1. Top 10 Obat Terlaris (Berdasarkan jumlah terjual)
        $topMedicines = DB::table('transaction_items')
            ->join('transactions', 'transactions.id', '=', 'transaction_items.transaction_id')
            ->join('medicines', 'medicines.id', '=', 'transaction_items.medicine_id')
            ->whereBetween('transactions.created_at', [$start . ' 00:00:00', $end . ' 23:59:59'])
            ->where('transactions.status', 'completed')
            ->when($branchId, fn($q) => $q->where('transactions.branch_id', $branchId))
            ->selectRaw('medicines.name, medicines.sku, SUM(transaction_items.qty) as total_sold, SUM(transaction_items.subtotal) as total_revenue')
            ->groupBy('medicines.id', 'medicines.name', 'medicines.sku')
            ->orderByDesc('total_sold')
            ->limit(10)
            ->get();

        // 2. Slow Moving Medicines (Obat dengan stok tapi jarang terjual)
        // Definisi: Punya stok > 0, tapi penjualan < 5 dalam 30 hari terakhir.
        $thirtyDaysAgo = now()->subDays(30)->toDateString();
        $slowMoving = Medicine::withSum(['batches' => fn($q) => $branchId ? $q->where('branch_id', $branchId) : $q], 'stock')
            ->where('is_active', true)
            ->havingRaw('COALESCE(SUM(medicine_batches.stock), 0) > 0')
            ->join('medicine_batches', 'medicines.id', '=', 'medicine_batches.medicine_id', 'left')
            ->leftJoin('transaction_items', function ($join) use ($thirtyDaysAgo, $branchId) {
                $join->on('medicines.id', '=', 'transaction_items.medicine_id');
            })
            ->leftJoin('transactions', function ($join) use ($thirtyDaysAgo, $branchId) {
                $join->on('transactions.id', '=', 'transaction_items.transaction_id')
                     ->where('transactions.status', 'completed')
                     ->where('transactions.created_at', '>=', $thirtyDaysAgo . ' 00:00:00');
                if ($branchId) $join->where('transactions.branch_id', $branchId);
            })
            ->groupBy('medicines.id', 'medicines.name', 'medicines.sku')
            ->selectRaw('medicines.id, medicines.name, medicines.sku, COALESCE(SUM(transaction_items.qty), 0) as recent_sales')
            ->having('recent_sales', '<', 5) // Ambang batas slow moving
            ->orderBy('recent_sales', 'asc')
            ->limit(10)
            ->get()
            ->map(fn($m) => [
                'name' => $m->name,
                'sku'  => $m->sku,
                'stock' => (int) $m->batches_sum_stock,
                'recent_sales' => (int) $m->recent_sales,
            ]);

        // 3. Hour-of-day Heatmap (Jam paling ramai)
        $hourlySales = DB::table('transactions')
            ->whereBetween('created_at', [$start . ' 00:00:00', $end . ' 23:59:59'])
            ->where('status', 'completed')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->selectRaw('EXTRACT(HOUR FROM created_at) as hour, COUNT(*) as total_trx, SUM(total_amount) as total_revenue')
            ->groupBy('hour')
            ->orderBy('hour')
            ->get();

        // 4. Revenue Trend per Cabang (Hanya untuk Owner)
        $branchRevenue = [];
        if ($user->isOwner() && !$branchId) {
            $branchRevenue = DB::table('transactions')
                ->join('branches', 'branches.id', '=', 'transactions.branch_id')
                ->whereBetween('transactions.created_at', [$start . ' 00:00:00', $end . ' 23:59:59'])
                ->where('transactions.status', 'completed')
                ->selectRaw('branches.name as branch_name, SUM(transactions.total_amount) as total_revenue')
                ->groupBy('branches.id', 'branches.name')
                ->orderByDesc('total_revenue')
                ->get();
        }

        return response()->json([
            'top_medicines'  => $topMedicines,
            'slow_moving'    => $slowMoving,
            'hourly_sales'   => $hourlySales,
            'branch_revenue' => $branchRevenue,
        ]);
    }

    /**
     * Laporan SIPNAP (Sistem Informasi Pelaporan Narkotika & Psikotropika)
     * Hanya mencakup Golongan tertentu.
     * GET /api/reports/sipnap?month=2026-05&branch_id=...
     */
    public function sipnap(Request $request)
    {
        $month = $request->input('month', now()->format('Y-m'));
        $branchId = $request->user()->isOwner() ? $request->input('branch_id') : $request->user()->branch_id;

        $targetClassifications = ['Narkotika', 'Psikotropika', 'Prekursor', 'OOT'];

        $medicines = Medicine::with('unit')
            ->whereIn('drug_classification', $targetClassifications)
            ->get();

        $report = [];
        foreach ($medicines as $med) {
            $query = \App\Models\StockLedger::where('medicine_id', $med->id)
                ->where('created_at', 'like', $month . '%');
            if ($branchId) $query->where('branch_id', $branchId);

            $ledgers = $query->orderBy('created_at', 'asc')->get();

            // Calculate starting balance by getting the last ledger BEFORE this month
            $startQuery = \App\Models\StockLedger::where('medicine_id', $med->id)
                ->where('created_at', '<', $month . '-01 00:00:00');
            if ($branchId) $startQuery->where('branch_id', $branchId);
            
            $startBalance = $startQuery->orderBy('created_at', 'desc')->first()?->balance ?? 0;

            $totalIn = $ledgers->where('type', 'in')->sum('qty_change');
            $totalOut = $ledgers->where('type', 'out')->sum('qty_change');
            $endBalance = $startBalance + $totalIn - $totalOut;

            $report[] = [
                'id' => $med->id,
                'sku' => $med->sku,
                'name' => $med->name,
                'classification' => $med->drug_classification,
                'unit' => $med->unit->abbreviation ?? 'pcs',
                'start_balance' => $startBalance,
                'total_in' => $totalIn,
                'total_out' => $totalOut,
                'end_balance' => $endBalance,
            ];
        }

        return response()->json($report);
    }

    /**
     * Kartu Stok (Stock Ledger) per obat
     * GET /api/reports/stock-ledger?medicine_id=1&start=...&end=...&branch_id=...
     */
    public function stockLedger(Request $request)
    {
        $validated = $request->validate([
            'medicine_id' => 'required|exists:medicines,id',
            'start' => 'nullable|date',
            'end' => 'nullable|date',
        ]);

        $medicineId = $validated['medicine_id'];
        $start = $validated['start'] ?? now()->startOfMonth()->toDateString();
        $end = $validated['end'] ?? now()->toDateString();
        $branchId = $request->user()->isOwner() ? $request->input('branch_id') : $request->user()->branch_id;

        $query = \App\Models\StockLedger::with(['user:id,name', 'branch:id,name'])
            ->where('medicine_id', $medicineId)
            ->whereBetween('created_at', [$start . ' 00:00:00', $end . ' 23:59:59']);

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        $ledgers = $query->orderBy('created_at', 'asc')->get();

        // Get starting balance
        $startQuery = \App\Models\StockLedger::where('medicine_id', $medicineId)
            ->where('created_at', '<', $start . ' 00:00:00');
        if ($branchId) $startQuery->where('branch_id', $branchId);
        
        $startBalance = $startQuery->orderBy('created_at', 'desc')->first()?->balance ?? 0;

        return response()->json([
            'medicine' => Medicine::with('unit')->find($medicineId),
            'start_balance' => $startBalance,
            'ledgers' => $ledgers->map(fn($l) => [
                'id' => $l->id,
                'date' => $l->created_at->format('d M Y H:i:s'),
                'type' => $l->type,
                'source_type' => $l->source_type,
                'reference_number' => $l->reference_number,
                'qty_change' => $l->qty_change,
                'balance' => $l->balance,
                'user' => $l->user->name ?? 'System',
                'branch' => $l->branch->name ?? 'All',
            ])
        ]);
    }
}
