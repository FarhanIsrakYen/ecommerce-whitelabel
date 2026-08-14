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
        'discount_type',
        'discount_value',
        'sku',
        'stock',
        'image_url',
        'active',
    ];

    protected $casts = [
        'price' => 'float',
        'compare_at_price' => 'float',
        'discount_value' => 'float',
        'stock' => 'integer',
        'active' => 'boolean',
    ];

    public function effectivePrice(?array $globalDiscount = null): float
    {
        return $this->discountedPrice($this->price, $this->discount_type, $this->discount_value, $globalDiscount);
    }

    public function effectiveCompareAtPrice(?array $globalDiscount = null): ?float
    {
        return $this->effectivePrice($globalDiscount) < $this->price ? $this->price : $this->compare_at_price;
    }

    public function effectiveDiscountPercent(?array $globalDiscount = null): int
    {
        $compareAt = $this->effectiveCompareAtPrice($globalDiscount);
        $price = $this->effectivePrice($globalDiscount);

        return $compareAt && $compareAt > $price
            ? (int) round((($compareAt - $price) / $compareAt) * 100)
            : 0;
    }

    private function discountedPrice(float $price, ?string $type, mixed $value, ?array $globalDiscount): float
    {
        $discountType = $type;
        $discountValue = (float) ($value ?? 0);

        if ((!$discountType || $discountType === 'none' || $discountValue <= 0) && $globalDiscount) {
            $discountType = $globalDiscount['type'] ?? null;
            $discountValue = (float) ($globalDiscount['value'] ?? 0);
        }

        if ($discountType === 'percentage') {
            return round(max(0, $price - ($price * min($discountValue, 100) / 100)), 2);
        }

        if ($discountType === 'amount') {
            return round(max(0, $price - $discountValue), 2);
        }

        return round($price, 2);
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }
}
