<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $users = [
            [
                'name'     => 'Owner Apotek',
                'email'    => 'owner@farmanava.id',
                'password' => 'password',
                'role'     => UserRole::Owner,
            ],
            [
                'name'     => 'PJ Apoteker',
                'email'    => 'pj@farmanava.id',
                'password' => 'password',
                'role'     => UserRole::PjApoteker,
            ],
            [
                'name'     => 'Apoteker Pelaksana',
                'email'    => 'apoteker@farmanava.id',
                'password' => 'password',
                'role'     => UserRole::ApotekerPelaksana,
            ],
        ];

        foreach ($users as $data) {
            User::firstOrCreate(['email' => $data['email']], $data);
        }

        $this->command->info('✅ Akun default Farmanava berhasil dibuat.');
        $this->command->table(
            ['Nama', 'Email', 'Role', 'Password'],
            collect($users)->map(fn ($u) => [
                $u['name'],
                $u['email'],
                $u['role']->label(),
                'password',
            ])->toArray()
        );
    }
}

