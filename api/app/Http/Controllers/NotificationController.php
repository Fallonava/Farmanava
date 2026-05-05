<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\MedicineBatch;
use App\Models\Medicine;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // Generate auto-alerts if needed (polling-based approach)
        $this->generateAlerts($user);

        $query = Notification::latest();

        if ($user->role === 'owner') {
            // Owners see all: own notifs + branch-wide + global
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhereNull('user_id');
            });
        } else {
            // Staff sees their own + their branch notifs
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere(function ($q2) use ($user) {
                      $q2->whereNull('user_id')
                         ->where('branch_id', $user->branch_id);
                  });
            });
        }

        $notifications = $query->limit(30)->get();
        $unreadCount   = $query->where('is_read', false)->count();

        return response()->json([
            'notifications' => $notifications,
            'unread_count'  => $unreadCount,
        ]);
    }

    public function markRead(Request $request)
    {
        $user = $request->user();

        Notification::where(function ($q) use ($user) {
            $q->where('user_id', $user->id)
              ->orWhere(function ($q2) use ($user) {
                  $q2->whereNull('user_id')->where('branch_id', $user->branch_id);
              });
        })->update(['is_read' => true]);

        return response()->json(['message' => 'Semua notifikasi ditandai terbaca.']);
    }

    public function destroy(Notification $notification)
    {
        $notification->delete();
        return response()->json(['message' => 'Notifikasi dihapus.']);
    }

    // ── Auto-alert generation (called on each poll) ──────────────────────────
    private function generateAlerts($user): void
    {
        $branches = $user->role === 'owner'
            ? \App\Models\Branch::where('is_active', true)->get()
            : \App\Models\Branch::where('id', $user->branch_id)->get();

        foreach ($branches as $branch) {
            $this->checkLowStock($branch);
            $this->checkExpiry($branch);
        }
    }

    private function checkLowStock($branch): void
    {
        $medicines = Medicine::whereHas('batches', fn ($q) => $q->where('branch_id', $branch->id))
            ->with(['batches' => fn ($q) => $q->where('branch_id', $branch->id)])
            ->get()
            ->filter(fn ($m) => $m->batches->sum('stock') <= $m->min_stock);

        foreach ($medicines as $med) {
            $existing = Notification::where('branch_id', $branch->id)
                ->where('type', 'low_stock')
                ->where('data->medicine_id', $med->id)
                ->where('is_read', false)
                ->whereDate('created_at', today())
                ->exists();

            if (!$existing) {
                Notification::createForBranch(
                    $branch->id,
                    'low_stock',
                    "⚠️ Stok Menipis: {$med->name}",
                    "Stok {$med->name} di {$branch->city} tinggal " .
                    $med->batches->sum('stock') . " unit (min: {$med->min_stock}).",
                    'warning',
                    ['medicine_id' => $med->id, 'branch_id' => $branch->id]
                );
            }
        }
    }

    private function checkExpiry($branch): void
    {
        $expiring = MedicineBatch::with('medicine:id,name')
            ->where('branch_id', $branch->id)
            ->where('stock', '>', 0)
            ->whereBetween('expired_at', [now(), now()->addDays(30)])
            ->get();

        foreach ($expiring as $batch) {
            $existing = Notification::where('branch_id', $branch->id)
                ->where('type', 'expiry_warning')
                ->where('data->batch_id', $batch->id)
                ->where('is_read', false)
                ->whereDate('created_at', today())
                ->exists();

            if (!$existing) {
                $days = now()->diffInDays($batch->expired_at);
                Notification::createForBranch(
                    $branch->id,
                    'expiry_warning',
                    "🔴 Obat Mendekati Expired: {$batch->medicine?->name}",
                    "Batch {$batch->batch_number} akan expired dalam {$days} hari " .
                    "({$batch->expired_at->format('d M Y')}).",
                    $days <= 7 ? 'critical' : 'warning',
                    ['batch_id' => $batch->id, 'branch_id' => $branch->id]
                );
            }
        }
    }
}
