<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Plan extends Model
{
    protected $fillable = ['slug', 'name', 'bdt', 'usd', 'description', 'features', 'featured', 'product_limit'];
    protected $casts = [
        'features' => 'array',
        'featured' => 'boolean',
        'product_limit' => 'integer',
    ];
}
