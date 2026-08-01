<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SellerDeviceToken extends Model
{
    protected $fillable = [
        'seller_id',
        'token',
        'platform',
        'device_name',
        'last_used_at',
        'disabled_at',
    ];

    protected $casts = [
        'last_used_at' => 'datetime',
        'disabled_at' => 'datetime',
    ];

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }
}
