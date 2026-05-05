<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    protected $fillable = [
        'user_id', 'branch_id', 'type', 'title',
        'message', 'data', 'is_read', 'severity',
    ];

    protected $casts = [
        'data'    => 'array',
        'is_read' => 'boolean',
    ];

    public function user()   { return $this->belongsTo(User::class); }
    public function branch() { return $this->belongsTo(Branch::class); }

    // ── Helpers ────────────────────────────────────────────────────────────
    public static function createForBranch(
        int $branchId,
        string $type,
        string $title,
        string $message,
        string $severity = 'info',
        array  $data = []
    ): void {
        static::create([
            'branch_id' => $branchId,
            'user_id'   => null,          // branch-wide notification
            'type'      => $type,
            'title'     => $title,
            'message'   => $message,
            'severity'  => $severity,
            'data'      => $data,
        ]);
    }

    public static function createForOwners(
        string $type,
        string $title,
        string $message,
        string $severity = 'info',
        array  $data = []
    ): void {
        $owners = User::where('role', 'owner')->pluck('id');
        foreach ($owners as $ownerId) {
            static::create([
                'user_id'  => $ownerId,
                'type'     => $type,
                'title'    => $title,
                'message'  => $message,
                'severity' => $severity,
                'data'     => $data,
            ]);
        }
    }
}
