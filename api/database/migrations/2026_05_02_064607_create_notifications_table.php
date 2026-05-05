<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
            $table->string('type'); // low_stock, expiry_warning, transfer_request, daily_summary
            $table->string('title');
            $table->text('message');
            $table->json('data')->nullable(); // extra payload (medicine_id, etc)
            $table->boolean('is_read')->default(false);
            $table->enum('severity', ['info', 'warning', 'critical'])->default('info');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
