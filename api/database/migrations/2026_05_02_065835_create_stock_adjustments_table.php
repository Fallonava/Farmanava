<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('medicine_id')->constrained('medicines')->cascadeOnDelete();
            $table->foreignId('medicine_batch_id')->nullable()->constrained('medicine_batches')->nullOnDelete();
            $table->enum('type', ['add', 'subtract', 'set'])->default('add');
            $table->integer('quantity_before');
            $table->integer('quantity_change');  // positive = add, negative = subtract
            $table->integer('quantity_after');
            $table->enum('reason', [
                'damaged',        // Rusak / tidak layak jual
                'expired',        // Sudah kadaluarsa (fisik, bukan sistem)
                'lost',           // Hilang / selisih
                'found',          // Ditemukan / lebih dari catatan
                'correction',     // Koreksi data
                'return_supplier',// Retur ke supplier
                'other',
            ]);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->foreignId('approved_by')->nullable()->constrained('users');
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('approved');
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustments');
    }
};
