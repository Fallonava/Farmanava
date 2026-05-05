<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class Prescription extends Model
{
    use LogsActivity;

    protected $fillable = [
        'branch_id',
        'prescription_number',
        'patient_name',
        'patient_phone',
        'doctor_name',
        'image_path',
        'status',
        'notes',
        'transaction_id',
        'created_by'
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['status', 'patient_name', 'doctor_name'])
            ->logOnlyDirty()
            ->setDescriptionForEvent(fn (string $event) => "Resep {$event}");
    }

    public function branch() { return $this->belongsTo(Branch::class); }
    public function transaction() { return $this->belongsTo(Transaction::class); }
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }
}
