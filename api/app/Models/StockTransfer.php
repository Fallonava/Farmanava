<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class StockTransfer extends Model
{
    use LogsActivity;

    protected $fillable = [
        'from_branch_id', 'to_branch_id', 'medicine_id',
        'quantity', 'status', 'notes', 'requested_by', 'approved_by',
        'approved_at', 'received_at',
    ];

    protected $casts = [
        'approved_at'  => 'datetime',
        'received_at'  => 'datetime',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['status', 'quantity'])
            ->logOnlyDirty()
            ->setDescriptionForEvent(fn (string $event) => "Transfer stok {$event}");
    }

    public function fromBranch()  { return $this->belongsTo(Branch::class, 'from_branch_id'); }
    public function toBranch()    { return $this->belongsTo(Branch::class, 'to_branch_id'); }
    public function medicine()    { return $this->belongsTo(Medicine::class); }
    public function requester()   { return $this->belongsTo(User::class, 'requested_by'); }
    public function approver()    { return $this->belongsTo(User::class, 'approved_by'); }
}
