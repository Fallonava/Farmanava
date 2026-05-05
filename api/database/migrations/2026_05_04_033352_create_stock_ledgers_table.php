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
        Schema::create('stock_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('medicine_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type'); // 'in' or 'out'
            $table->string('source_type'); // 'purchase', 'sale', 'transfer', 'adjustment'
            $table->string('source_id'); // e.g. transaction_id, purchase_id
            $table->integer('qty_change'); // positive for 'in', positive for 'out'
            $table->integer('balance'); // Running balance after mutation
            $table->string('reference_number')->nullable(); // e.g. Invoice Number
            $table->string('notes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stock_ledgers');
    }
};
