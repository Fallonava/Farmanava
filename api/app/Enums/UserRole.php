<?php

namespace App\Enums;

enum UserRole: string
{
    case Owner = 'owner';
    case PjApoteker = 'pj_apoteker';
    case ApotekerPelaksana = 'apoteker_pelaksana';

    /**
     * Label ramah pengguna untuk ditampilkan di UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Owner => 'Owner',
            self::PjApoteker => 'PJ Apoteker',
            self::ApotekerPelaksana => 'Apoteker Pelaksana',
        };
    }

    /**
     * Cek apakah role memiliki akses manajemen (Owner atau PJ Apoteker).
     */
    public function isManagement(): bool
    {
        return in_array($this, [self::Owner, self::PjApoteker]);
    }
}
