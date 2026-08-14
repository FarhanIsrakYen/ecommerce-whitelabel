<?php

namespace App\Http\Controllers;

use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use App\Models\Product;

class StorefrontController extends Controller
{
    public function show(string $domain, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerByDomain($domain);

        $categories = collect($seller->categories ?: [])->map(fn (array $category) => [
            'name' => $category['name'] ?? '',
            'slug' => $category['slug'] ?? str($category['name'] ?? 'category')->slug()->toString(),
            'asset_type' => $category['asset_type'] ?? 'icon',
            'image_url' => $category['image_url'] ?? null,
            'icon' => $category['icon'] ?? 'bi-tags',
        ])->values();

        $settings = $seller->store_settings ?: [];
        $globalDiscount = $settings['product_discount'] ?? null;
        $products = $seller->products()
            ->where('active', true)
            ->latest()
            ->get()
            ->map(function (Product $product) use ($globalDiscount) {
                $price = $product->effectivePrice($globalDiscount);
                $compareAtPrice = $product->effectiveCompareAtPrice($globalDiscount);

                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'slug' => $product->slug,
                    'description' => $product->description,
                    'category' => $product->category_slug ?: 'all',
                    'category_slug' => $product->category_slug,
                    'price' => $price,
                    'oldPrice' => $compareAtPrice,
                    'old_price' => $compareAtPrice,
                    'compare_at_price' => $compareAtPrice,
                    'base_price' => $product->price,
                    'discount_type' => $product->discount_type,
                    'discount_value' => $product->discount_value,
                    'stock' => $product->stock,
                    'sku' => $product->sku,
                    'image' => $product->image_url,
                    'image_url' => $product->image_url,
                    'rating' => 4.8,
                    'created_at' => $product->created_at,
                    'discount' => $product->effectiveDiscountPercent($globalDiscount),
                    'images' => array_values(array_filter([$product->image_url])),
                ];
            });

        return response()->json([
            'store' => [
                'name' => $seller->store_name ?: $seller->name,
                'domain' => $seller->domain,
                'template' => $seller->template,
                'description' => $seller->store_description,
                'logo_url' => $seller->logo_url,
                'banner_url' => $seller->banner_url,
                'categories' => $categories,
                'settings' => $settings,
            ],
            'products' => $products,
        ]);
    }
}
