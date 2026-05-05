<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MedicineBatch extends Model
{
    protected $fillable = ['medicine_id', 'branch_id', 'batch_number', 'purchase_price', 'stock', 'expired_at'];

    protected $casts = [
        'purchase_price' => 'decimal:2',
        'expired_at' => 'date',
    ];

    public function medicine()
    {
        return $this->belongsTo(Medicine::class);
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }
}
