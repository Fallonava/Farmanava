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
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('doctor_name')->nullable()->after('payment_method');
            $table->string('patient_name')->nullable()->after('doctor_name');
            $table->string('prescription_number')->nullable()->after('patient_name');
            $table->decimal('discount_amount', 12, 2)->default(0)->after('prescription_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn(['doctor_name', 'patient_name', 'prescription_number', 'discount_amount']);
        });
    }
};
