<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\User;
use App\Enums\UserRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class BranchSeeder extends Seeder
{
    public function run(): void
    {
        // ── 1. Buat default branch (Cabang Utama) ─────────────────────
        $mainBranch = Branch::firstOrCreate(
            ['name' => 'Farmanava Pusat'],
            [
                'address'        => 'Jl. Kesehatan No. 1, Purwokerto',
                'phone'          => '0281-555001',
                'city'           => 'Purwokerto',
                'license_number' => 'SIA/2024/001',
                'is_active'      => true,
            ]
        );

        // ── 2. Buat cabang kedua ───────────────────────────────────────
        $branch2 = Branch::firstOrCreate(
            ['name' => 'Farmanava Cilacap'],
            [
                'address'        => 'Jl. Sehat Sejahtera No. 22, Cilacap',
                'phone'          => '0282-555002',
                'city'           => 'Cilacap',
                'license_number' => 'SIA/2024/002',
                'is_active'      => true,
            ]
        );

        // ── 3. Buat cabang ketiga ──────────────────────────────────────
        $branch3 = Branch::firstOrCreate(
            ['name' => 'Farmanava Banyumas'],
            [
                'address'        => 'Jl. Raya Banyumas No. 45, Banyumas',
                'phone'          => '0281-555003',
                'city'           => 'Banyumas',
                'license_number' => 'SIA/2024/003',
                'is_active'      => true,
            ]
        );

        // ── 4. Assign existing users ke Cabang Utama ──────────────────
        User::whereNull('branch_id')->update(['branch_id' => $mainBranch->id]);

        // ── 5. Buat karyawan untuk Cabang Cilacap ─────────────────────
        User::firstOrCreate(
            ['email' => 'pj.cilacap@farmanava.id'],
            [
                'name'      => 'Ahmad Yusuf',
                'password'  => Hash::make('password'),
                'role'      => UserRole::PjApoteker,
                'branch_id' => $branch2->id,
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'kasir.cilacap@farmanava.id'],
            [
                'name'      => 'Siti Rahayu',
                'password'  => Hash::make('password'),
                'role'      => UserRole::ApotekerPelaksana,
                'branch_id' => $branch2->id,
                'is_active' => true,
            ]
        );

        // ── 6. Buat karyawan untuk Cabang Banyumas ────────────────────
        User::firstOrCreate(
            ['email' => 'pj.banyumas@farmanava.id'],
            [
                'name'      => 'Budi Santoso',
                'password'  => Hash::make('password'),
                'role'      => UserRole::PjApoteker,
                'branch_id' => $branch3->id,
                'is_active' => true,
            ]
        );

        // ── 7. Owner tidak perlu branch_id (null = lintas cabang) ─────
        User::where('role', UserRole::Owner)->update(['branch_id' => null]);

        // ── 8. Assign existing medicine_batches ke Cabang Utama ───────
        \App\Models\MedicineBatch::whereNull('branch_id')->update(['branch_id' => $mainBranch->id]);

        // ── 9. Assign existing transactions ke Cabang Utama ───────────
        \App\Models\Transaction::whereNull('branch_id')->update(['branch_id' => $mainBranch->id]);

        $this->command->info('✅ BranchSeeder selesai: 3 cabang + data existing dipindah ke Cabang Utama.');
    }
}
