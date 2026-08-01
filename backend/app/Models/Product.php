<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    protected $fillable = [
        'seller_id',
        'name',
        'slug',
        'description',
        'category_slug',
        'price',
        'compare_at_price',
        'sku',
        'stock',
        'image_url',
        'active',
    ];

    protected $casts = [
        'price' => 'float',
        'compare_at_price' => 'float',
        'stock' => 'integer',
        'active' => 'boolean',
    ];

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }
}
