<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class StockAdjustment extends Model
{
    use LogsActivity;

    protected $fillable = [
        'branch_id', 'medicine_id', 'medicine_batch_id', 'type',
        'quantity_before', 'quantity_change', 'quantity_after',
        'reason', 'notes', 'created_by', 'approved_by', 'status', 'approved_at'
    ];

    protected $casts = [
        'approved_at' => 'datetime',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['type', 'quantity_change', 'reason', 'status'])
            ->logOnlyDirty()
            ->setDescriptionForEvent(fn (string $event) => "Penyesuaian stok {$event}");
    }

    public function branch()   { return $this->belongsTo(Branch::class); }
    public function medicine() { return $this->belongsTo(Medicine::class); }
    public function batch()    { return $this->belongsTo(MedicineBatch::class, 'medicine_batch_id'); }
    public function creator()  { return $this->belongsTo(User::class, 'created_by'); }
    public function approver() { return $this->belongsTo(User::class, 'approved_by'); }
}
