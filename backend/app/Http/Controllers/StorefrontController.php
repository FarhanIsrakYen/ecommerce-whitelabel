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

        $products = $seller->products()
            ->where('active', true)
            ->latest()
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'description' => $product->description,
                'category' => $product->category_slug ?: 'all',
                'category_slug' => $product->category_slug,
                'price' => $product->price,
                'oldPrice' => $product->compare_at_price,
                'compare_at_price' => $product->compare_at_price,
                'stock' => $product->stock,
                'sku' => $product->sku,
                'image' => $product->image_url,
                'image_url' => $product->image_url,
                'rating' => 4.8,
                'discount' => $product->compare_at_price && $product->compare_at_price > $product->price
                    ? round((($product->compare_at_price - $product->price) / $product->compare_at_price) * 100)
                    : 0,
                'images' => array_values(array_filter([$product->image_url])),
            ]);

        return response()->json([
            'store' => [
                'name' => $seller->store_name ?: $seller->name,
                'domain' => $seller->domain,
                'template' => $seller->template,
                'description' => $seller->store_description,
                'logo_url' => $seller->logo_url,
                'banner_url' => $seller->banner_url,
                'categories' => $categories,
                'settings' => $seller->store_settings ?: [],
            ],
            'products' => $products,
        ]);
    }
}
