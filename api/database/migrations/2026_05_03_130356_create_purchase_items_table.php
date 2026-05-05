<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('purchase_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_id')->constrained()->cascadeOnDelete();
            $table->foreignId('medicine_id')->constrained()->restrictOnDelete();
            $table->string('batch_number')->nullable();
            $table->date('expired_date')->nullable();
            $table->integer('qty_packaged')->default(1)->comment('Jumlah beli dalam satuan kemasan besar');
            $table->decimal('hna_packaged', 15, 2)->default(0)->comment('Harga beli per kemasan besar');
            $table->integer('conversion_factor')->default(1)->comment('Isi kemasan: 1 Box = N tablet');
            $table->decimal('hna_per_unit', 15, 2)->default(0)->comment('HNA per satuan terkecil (dihitung otomatis)');
            $table->integer('qty_received')->default(0)->comment('Total unit terkecil yang masuk stok');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('purchase_items');
    }
};
