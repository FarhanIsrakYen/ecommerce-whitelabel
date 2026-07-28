<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'name',
        'email',
        'plan_id',
        'method',
        'transaction_id',
        'proof_cloudflare_id',
        'proof_url',
        'status',
        'admin_message',
    ];
}
