<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Supplier extends Model
{
    protected $fillable = [
        'name', 'address', 'phone', 'sales_rep', 'term_of_payment_days', 'is_active',
    ];

    protected $casts = [
        'is_active'             => 'boolean',
        'term_of_payment_days'  => 'integer',
    ];

    public function purchases()
    {
        return $this->hasMany(Purchase::class);
    }
}
