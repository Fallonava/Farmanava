<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PurchaseItem extends Model
{
    protected $fillable = [
        'purchase_id', 'medicine_id',
        'batch_number', 'expired_date',
        'qty_packaged', 'hna_packaged', 'conversion_factor',
        'hna_per_unit', 'qty_received',
    ];

    protected $casts = [
        'expired_date'      => 'date',
        'qty_packaged'      => 'integer',
        'hna_packaged'      => 'decimal:2',
        'conversion_factor' => 'integer',
        'hna_per_unit'      => 'decimal:2',
        'qty_received'      => 'integer',
    ];

    public function purchase()
    {
        return $this->belongsTo(Purchase::class);
    }

    public function medicine()
    {
        return $this->belongsTo(Medicine::class)->with(['unit', 'category']);
    }
}
