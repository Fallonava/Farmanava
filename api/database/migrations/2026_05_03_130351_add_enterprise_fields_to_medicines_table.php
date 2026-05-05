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
        Schema::table('medicines', function (Blueprint $table) {
            $table->string('drug_classification')->default('Bebas')->comment('Bebas, Bebas Terbatas, Keras, Narkotika, Psikotropika, Prekursor, OOT, Alkes');
            $table->decimal('hna', 15, 2)->default(0)->comment('Harga Netto Apotek (Modal)');
            $table->decimal('margin_percentage', 5, 2)->default(20.00)->comment('Margin keuntungan %');
            $table->decimal('vat_percentage', 5, 2)->default(11.00)->comment('PPN %');
            $table->string('packaging_unit')->nullable()->comment('Misal: Box, Dus, Botol');
            $table->integer('packaging_conversion')->default(1)->comment('1 packaging_unit = X unit_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('medicines', function (Blueprint $table) {
            $table->dropColumn([
                'drug_classification',
                'hna',
                'margin_percentage',
                'vat_percentage',
                'packaging_unit',
                'packaging_conversion'
            ]);
        });
    }
};
