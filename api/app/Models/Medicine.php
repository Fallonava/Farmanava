<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;


class Medicine extends Model
{
    use LogsActivity;

    protected $fillable = [
        'category_id', 'unit_id', 'sku', 'name', 'base_price', 'min_stock', 'is_active',
        // Enterprise fields
        'drug_classification', 'hna', 'margin_percentage', 'vat_percentage',
        'packaging_unit', 'packaging_conversion',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['name', 'sku', 'base_price', 'hna', 'margin_percentage', 'min_stock', 'is_active'])
            ->logOnlyDirty();
    }

    protected $casts = [
        'base_price'          => 'decimal:2',
        'hna'                 => 'decimal:2',
        'margin_percentage'   => 'decimal:2',
        'vat_percentage'      => 'decimal:2',
        'packaging_conversion'=> 'integer',
        'min_stock'           => 'integer',
        'is_active'           => 'boolean',
    ];

    // ─── Accessors ───────────────────────────────────────────────────────────

    /**
     * Auto-calculate HJA (Harga Jual Apotek):
     * HJA = HNA × (1 + PPN%) × (1 + Margin%)
     * Jika hna tidak diisi, gunakan base_price sebagai fallback.
     */
    public function getCalculatedHjaAttribute(): float
    {
        $hna    = (float) $this->hna;
        $vat    = (float) $this->vat_percentage / 100;
        $margin = (float) $this->margin_percentage / 100;

        if ($hna > 0) {
            return round($hna * (1 + $vat) * (1 + $margin), 2);
        }

        return (float) $this->base_price;
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function unit()
    {
        return $this->belongsTo(Unit::class);
    }

    public function batches()
    {
        return $this->hasMany(MedicineBatch::class);
    }

    public function purchaseItems()
    {
        return $this->hasMany(PurchaseItem::class);
    }
}
