<?php

namespace Database\Seeders;

use App\Models\Medicine;
use App\Models\MedicineBatch;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MedicineSeeder extends Seeder
{
    public function run(): void
    {
        // ── 1. Categories ─────────────────────────────────
        $categories = [
            ['name' => 'Analgesik & Antipiretik', 'description' => 'Pereda nyeri dan demam'],
            ['name' => 'Antibiotik',               'description' => 'Obat infeksi bakteri'],
            ['name' => 'Antasida & GERD',          'description' => 'Obat gangguan lambung'],
            ['name' => 'Antihistamin',             'description' => 'Obat alergi'],
            ['name' => 'Vitamin & Suplemen',       'description' => 'Vitamin dan mineral'],
            ['name' => 'Antidiabetes',             'description' => 'Obat gula darah'],
            ['name' => 'Antihipertensi',           'description' => 'Obat tekanan darah'],
            ['name' => 'Antidiarrhea',             'description' => 'Obat diare & gangguan usus'],
            ['name' => 'Kulit & Topikal',          'description' => 'Obat luar dan kulit'],
            ['name' => 'Mata & THT',               'description' => 'Obat tetes mata dan telinga'],
        ];

        $catIds = [];
        foreach ($categories as $cat) {
            $catIds[$cat['name']] = DB::table('categories')->insertGetId(array_merge($cat, [
                'created_at' => now(), 'updated_at' => now(),
            ]));
        }

        // ── 2. Units ──────────────────────────────────────
        $units = [
            ['name' => 'Tablet',  'abbreviation' => 'tab'],
            ['name' => 'Kapsul',  'abbreviation' => 'kap'],
            ['name' => 'Sirup',   'abbreviation' => 'btl'],
            ['name' => 'Ampul',   'abbreviation' => 'amp'],
            ['name' => 'Tube',    'abbreviation' => 'tube'],
            ['name' => 'Sachet',  'abbreviation' => 'sac'],
            ['name' => 'Strip',   'abbreviation' => 'strip'],
        ];

        $unitIds = [];
        foreach ($units as $unit) {
            $unitIds[$unit['name']] = DB::table('units')->insertGetId(array_merge($unit, [
                'created_at' => now(), 'updated_at' => now(),
            ]));
        }

        // ── 3. Medicines + Batches ─────────────────────────
        $medicines = [
            // Analgesik
            ['sku' => 'MED-001', 'name' => 'Paracetamol 500mg', 'cat' => 'Analgesik & Antipiretik', 'unit' => 'Tablet', 'price' => 750,   'min' => 50,  'stock' => 200, 'exp' => '+14 months'],
            ['sku' => 'MED-002', 'name' => 'Ibuprofen 400mg',   'cat' => 'Analgesik & Antipiretik', 'unit' => 'Tablet', 'price' => 1500,  'min' => 30,  'stock' => 120, 'exp' => '+10 months'],
            ['sku' => 'MED-003', 'name' => 'Asam Mefenamat 500mg', 'cat' => 'Analgesik & Antipiretik', 'unit' => 'Tablet', 'price' => 2000, 'min' => 20, 'stock' => 80, 'exp' => '+8 months'],
            ['sku' => 'MED-004', 'name' => 'Parasetamol Sirup 120mg/5mL', 'cat' => 'Analgesik & Antipiretik', 'unit' => 'Sirup', 'price' => 15000, 'min' => 10, 'stock' => 30, 'exp' => '+6 months'],
            // Antibiotik
            ['sku' => 'MED-005', 'name' => 'Amoxicillin 500mg', 'cat' => 'Antibiotik', 'unit' => 'Kapsul', 'price' => 3500, 'min' => 30, 'stock' => 150, 'exp' => '+12 months'],
            ['sku' => 'MED-006', 'name' => 'Ciprofloxacin 500mg', 'cat' => 'Antibiotik', 'unit' => 'Tablet', 'price' => 5000, 'min' => 20, 'stock' => 60, 'exp' => '+10 months'],
            ['sku' => 'MED-007', 'name' => 'Azithromycin 500mg', 'cat' => 'Antibiotik', 'unit' => 'Tablet', 'price' => 7500, 'min' => 15, 'stock' => 45, 'exp' => '+9 months'],
            // Antasida
            ['sku' => 'MED-008', 'name' => 'Antasida Doen',    'cat' => 'Antasida & GERD', 'unit' => 'Tablet', 'price' => 800,   'min' => 40, 'stock' => 160, 'exp' => '+18 months'],
            ['sku' => 'MED-009', 'name' => 'Omeprazole 20mg',  'cat' => 'Antasida & GERD', 'unit' => 'Kapsul', 'price' => 4000,  'min' => 20, 'stock' => 90,  'exp' => '+11 months'],
            ['sku' => 'MED-010', 'name' => 'Ranitidin 150mg',  'cat' => 'Antasida & GERD', 'unit' => 'Tablet', 'price' => 2000,  'min' => 25, 'stock' => 100, 'exp' => '+13 months'],
            // Antihistamin
            ['sku' => 'MED-011', 'name' => 'Cetirizin 10mg',   'cat' => 'Antihistamin', 'unit' => 'Tablet', 'price' => 3000, 'min' => 20, 'stock' => 70, 'exp' => '+14 months'],
            ['sku' => 'MED-012', 'name' => 'Loratadin 10mg',   'cat' => 'Antihistamin', 'unit' => 'Tablet', 'price' => 2500, 'min' => 20, 'stock' => 85, 'exp' => '+12 months'],
            ['sku' => 'MED-013', 'name' => 'CTM 4mg (Klorfeniramin)', 'cat' => 'Antihistamin', 'unit' => 'Tablet', 'price' => 500, 'min' => 50, 'stock' => 200, 'exp' => '+16 months'],
            // Vitamin
            ['sku' => 'MED-014', 'name' => 'Vitamin C 500mg',  'cat' => 'Vitamin & Suplemen', 'unit' => 'Tablet', 'price' => 1500, 'min' => 50, 'stock' => 300, 'exp' => '+24 months'],
            ['sku' => 'MED-015', 'name' => 'Vitamin B Kompleks', 'cat' => 'Vitamin & Suplemen', 'unit' => 'Tablet', 'price' => 2000, 'min' => 30, 'stock' => 150, 'exp' => '+20 months'],
            ['sku' => 'MED-016', 'name' => 'Zinc 20mg',        'cat' => 'Vitamin & Suplemen', 'unit' => 'Tablet', 'price' => 2500, 'min' => 20, 'stock' => 100, 'exp' => '+18 months'],
            // Antidiabetes
            ['sku' => 'MED-017', 'name' => 'Metformin 500mg',  'cat' => 'Antidiabetes', 'unit' => 'Tablet', 'price' => 1500, 'min' => 30, 'stock' => 120, 'exp' => '+10 months'],
            ['sku' => 'MED-018', 'name' => 'Glibenklamid 5mg', 'cat' => 'Antidiabetes', 'unit' => 'Tablet', 'price' => 2000, 'min' => 20, 'stock' => 60,  'exp' => '+9 months'],
            // Antihipertensi
            ['sku' => 'MED-019', 'name' => 'Amlodipine 5mg',   'cat' => 'Antihipertensi', 'unit' => 'Tablet', 'price' => 3500, 'min' => 20, 'stock' => 80, 'exp' => '+12 months'],
            ['sku' => 'MED-020', 'name' => 'Captopril 25mg',   'cat' => 'Antihipertensi', 'unit' => 'Tablet', 'price' => 2000, 'min' => 20, 'stock' => 90, 'exp' => '+11 months'],
            // Antidiarrhea
            ['sku' => 'MED-021', 'name' => 'Loperamide 2mg',   'cat' => 'Antidiarrhea', 'unit' => 'Tablet', 'price' => 3000, 'min' => 20, 'stock' => 50, 'exp' => '+13 months'],
            ['sku' => 'MED-022', 'name' => 'Oralit Sachet',    'cat' => 'Antidiarrhea', 'unit' => 'Sachet', 'price' => 2500, 'min' => 30, 'stock' => 100, 'exp' => '+18 months'],
            // Kulit
            ['sku' => 'MED-023', 'name' => 'Hidrokortison Krim 1%', 'cat' => 'Kulit & Topikal', 'unit' => 'Tube', 'price' => 12000, 'min' => 10, 'stock' => 25, 'exp' => '+12 months'],
            ['sku' => 'MED-024', 'name' => 'Betahistin Krim',  'cat' => 'Kulit & Topikal', 'unit' => 'Tube',   'price' => 15000, 'min' => 10, 'stock' => 20, 'exp' => '+10 months'],
            // Mata & THT
            ['sku' => 'MED-025', 'name' => 'Tetes Mata Kloramfenikol', 'cat' => 'Mata & THT', 'unit' => 'Sirup', 'price' => 8000, 'min' => 10, 'stock' => 18, 'exp' => '+6 months'],
        ];

        foreach ($medicines as $m) {
            $med = Medicine::firstOrCreate(['sku' => $m['sku']], [
                'name'        => $m['name'],
                'category_id' => $catIds[$m['cat']],
                'unit_id'     => $unitIds[$m['unit']],
                'base_price'  => $m['price'],
                'min_stock'   => $m['min'],
                'is_active'   => true,
            ]);

            // Add batch for each medicine (FIFO-ready: 2 batches per medicine)
            MedicineBatch::firstOrCreate(['batch_number' => $m['sku'] . '-B001'], [
                'medicine_id'    => $med->id,
                'purchase_price' => $m['price'] * 0.7,
                'stock'          => intval($m['stock'] * 0.6),
                'expired_at'     => now()->modify($m['exp']),
            ]);

            MedicineBatch::firstOrCreate(['batch_number' => $m['sku'] . '-B002'], [
                'medicine_id'    => $med->id,
                'purchase_price' => $m['price'] * 0.72,
                'stock'          => intval($m['stock'] * 0.4),
                'expired_at'     => now()->modify($m['exp'])->modify('+6 months'),
            ]);
        }

        $this->command->info('✅ 25 data obat + kategori + satuan + batch FIFO berhasil disuntikkan!');
    }
}
