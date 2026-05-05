<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ReportController;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Shift & Schedules
    Route::get('/shifts', [App\Http\Controllers\ScheduleController::class, 'getShifts']);
    Route::post('/shifts', [App\Http\Controllers\ScheduleController::class, 'storeShift']);
    Route::get('/schedules', [App\Http\Controllers\ScheduleController::class, 'index']);
    Route::post('/schedules', [App\Http\Controllers\ScheduleController::class, 'store']);
    Route::delete('/schedules/{schedule}', [App\Http\Controllers\ScheduleController::class, 'destroy']);

    // Attendance
    Route::get('/attendances/today', [App\Http\Controllers\AttendanceController::class, 'getToday']);
    Route::post('/attendances/clock-in', [App\Http\Controllers\AttendanceController::class, 'clockIn']);
    Route::post('/attendances/clock-out', [App\Http\Controllers\AttendanceController::class, 'clockOut']);
    Route::get('/attendances', [App\Http\Controllers\AttendanceController::class, 'index']);

    // Payroll
    Route::get('/payrolls', [App\Http\Controllers\PayrollController::class, 'index']);
    Route::post('/payrolls/generate', [App\Http\Controllers\PayrollController::class, 'generate']);

    // Petty Cash
    Route::get('/petty-cashes', [App\Http\Controllers\PettyCashController::class, 'index']);
    Route::post('/petty-cashes', [App\Http\Controllers\PettyCashController::class, 'store']);

    // Dashboard
    Route::get('/dashboard/stats', [\App\Http\Controllers\DashboardController::class, 'getStats']);

    // Kasir (POS) — accessible by all authenticated users
    Route::get('/medicines/search', [\App\Http\Controllers\MedicineController::class, 'search']);
    Route::post('/transactions', [\App\Http\Controllers\TransactionController::class, 'store']);

    // Management-only routes
    Route::middleware(\App\Http\Middleware\EnsureIsManagement::class)->group(function () {
        // Master Data
        Route::apiResource('medicines', \App\Http\Controllers\MedicineController::class)->except(['show']);
        Route::apiResource('users', \App\Http\Controllers\UserController::class)->except(['show']);

        // Inventory & Batch
        Route::get('/batches', [\App\Http\Controllers\BatchController::class, 'index']);
        Route::post('/batches', [\App\Http\Controllers\BatchController::class, 'store']);

        // Reports
        Route::get('/reports/advanced',     [\App\Http\Controllers\ReportController::class, 'advanced']);
        Route::get('/reports/sales',        [\App\Http\Controllers\ReportController::class, 'sales']);
        Route::get('/reports/low-stock',    [\App\Http\Controllers\ReportController::class, 'lowStock']);
        Route::get('/reports/expiry',       [\App\Http\Controllers\ReportController::class, 'expiry']);
        Route::get('/reports/sipnap',       [\App\Http\Controllers\ReportController::class, 'sipnap']);
        Route::get('/reports/stock-ledger', [\App\Http\Controllers\ReportController::class, 'stockLedger']);

        // Audit Trail
        Route::get('/activity-logs', [\App\Http\Controllers\ActivityLogController::class, 'index']);

        // Branch Management
        Route::get('/hq/stats', [\App\Http\Controllers\BranchController::class, 'hqStats']);
        Route::apiResource('branches', \App\Http\Controllers\BranchController::class)->except(['show']);

        // Stock Transfer (between branches)
        Route::get('/stock-transfers',             [\App\Http\Controllers\StockTransferController::class, 'index']);
        Route::post('/stock-transfers',            [\App\Http\Controllers\StockTransferController::class, 'store']);
        Route::patch('/stock-transfers/{stockTransfer}', [\App\Http\Controllers\StockTransferController::class, 'update']);
        Route::delete('/stock-transfers/{stockTransfer}',[\App\Http\Controllers\StockTransferController::class, 'destroy']);

        // Stock Adjustments
        Route::get('/stock-adjustments',             [\App\Http\Controllers\StockAdjustmentController::class, 'index']);
        Route::post('/stock-adjustments',            [\App\Http\Controllers\StockAdjustmentController::class, 'store']);
        Route::patch('/stock-adjustments/{stockAdjustment}', [\App\Http\Controllers\StockAdjustmentController::class, 'update']);

        // Prescriptions (E-Resep)
        Route::get('/prescriptions',                 [\App\Http\Controllers\PrescriptionController::class, 'index']);
        Route::post('/prescriptions',                [\App\Http\Controllers\PrescriptionController::class, 'store']);
        Route::patch('/prescriptions/{prescription}/status', [\App\Http\Controllers\PrescriptionController::class, 'updateStatus']);

        // ─── Enterprise: Supplier (PBF) ────────────────────────────────────
        Route::apiResource('suppliers', \App\Http\Controllers\SupplierController::class)->except(['show']);
        Route::get('/suppliers/{supplier}', [\App\Http\Controllers\SupplierController::class, 'show']);

        // ─── Enterprise: Pembelian / Faktur ────────────────────────────────
        Route::get('/purchases',                   [\App\Http\Controllers\PurchaseController::class, 'index']);
        Route::post('/purchases',                  [\App\Http\Controllers\PurchaseController::class, 'store']);
        Route::get('/purchases/{purchase}',        [\App\Http\Controllers\PurchaseController::class, 'show']);
        Route::patch('/purchases/{purchase}/paid', [\App\Http\Controllers\PurchaseController::class, 'markPaid']);
        Route::delete('/purchases/{purchase}',     [\App\Http\Controllers\PurchaseController::class, 'destroy']);

        // ─── Enterprise: Retur ─────────────────────────────────────────────
        Route::get('/returns/purchases',           [\App\Http\Controllers\ReturnController::class, 'indexPurchaseReturns']);
        Route::post('/returns/purchases',          [\App\Http\Controllers\ReturnController::class, 'storePurchaseReturn']);
        Route::get('/returns/sales',               [\App\Http\Controllers\ReturnController::class, 'indexSalesReturns']);
        Route::post('/returns/sales',              [\App\Http\Controllers\ReturnController::class, 'storeSalesReturn']);

        // ─── Enterprise: Buku Kas / Finansial ──────────────────────────────
        Route::get('/cash-ledgers',                [\App\Http\Controllers\CashLedgerController::class, 'index']);
        Route::post('/cash-ledgers',               [\App\Http\Controllers\CashLedgerController::class, 'store']);
    });

    // Notifications (all authenticated users)
    Route::get('/notifications',              [\App\Http\Controllers\NotificationController::class, 'index']);
    Route::post('/notifications/mark-read',   [\App\Http\Controllers\NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}', [\App\Http\Controllers\NotificationController::class, 'destroy']);
});

