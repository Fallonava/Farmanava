<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class Branch extends Model
{
    use LogsActivity;

    protected $fillable = ['name', 'address', 'phone', 'city', 'license_number', 'is_active'];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logOnly(['name', 'city', 'is_active'])->logOnlyDirty();
    }

    public function users()
    {
        return $this->hasMany(User::class);
    }

    public function batches()
    {
        return $this->hasMany(MedicineBatch::class);
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }

    // KPI helpers
    public function todayRevenue(): float
    {
        return (float) $this->transactions()
            ->whereDate('created_at', today())
            ->where('status', 'completed')
            ->sum('total_amount');
    }

    public function todayTransactionCount(): int
    {
        return $this->transactions()
            ->whereDate('created_at', today())
            ->where('status', 'completed')
            ->count();
    }

    public function lowStockCount(): int
    {
        return \App\Models\Medicine::whereHas('batches', function ($q) {
            $q->where('branch_id', $this->id);
        })->get()->filter(function ($m) {
            $stock = $m->batches()->where('branch_id', $this->id)->sum('stock');
            return $stock <= $m->min_stock;
        })->count();
    }
}
