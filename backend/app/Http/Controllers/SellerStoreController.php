<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\CloudflareImagesService;
use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SellerStoreController extends Controller
{
    public function dashboard(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $plan = $context->activePlan($seller);

        return response()->json([
            'seller' => $seller,
            'plan' => $plan,
            'limits' => [
                'productLimit' => $plan?->product_limit,
                'productsUsed' => $seller->products()->count(),
            ],
            'stats' => [
                'products' => $seller->products()->count(),
                'activeProducts' => $seller->products()->where('active', true)->count(),
                'orders' => $seller->orders()->count(),
                'pendingOrders' => $seller->orders()->where('status', 'pending_confirmation')->count(),
                'customers' => $seller->customers()->count(),
                'unreadNotifications' => $seller->notifications()->whereNull('read_at')->count(),
            ],
            'recentOrders' => $seller->orders()->with(['customer', 'items'])->latest()->limit(10)->get(),
            'payments' => Payment::query()->where('email', $seller->email)->latest()->get(),
        ]);
    }

    public function updateSettings(Request $request, SellerContextService $context, CloudflareImagesService $cloudflare): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $data = $request->validate([
            'domain' => ['required', 'string', 'max:80', 'alpha_dash', Rule::unique('users', 'domain')->ignore($seller->id)],
            'template' => ['required', Rule::in(['ecom1', 'ecom2'])],
            'store_name' => ['nullable', 'string', 'max:160'],
            'store_description' => ['nullable', 'string', 'max:2000'],
            'logo_url' => ['nullable', 'string'],
            'banner_url' => ['nullable', 'string'],
            'logoImageData' => ['nullable', 'string'],
            'logoImageName' => ['nullable', 'string', 'max:180'],
            'bannerImageData' => ['nullable', 'string'],
            'bannerImageName' => ['nullable', 'string', 'max:180'],
            'categories' => ['nullable', 'array'],
            'categories.*.name' => ['required_with:categories', 'string', 'max:80'],
            'categories.*.slug' => ['nullable', 'string', 'max:100', 'alpha_dash'],
            'categories.*.asset_type' => ['required_with:categories', Rule::in(['image', 'icon'])],
            'categories.*.image_url' => ['nullable', 'string'],
            'categories.*.icon' => ['nullable', 'string', 'max:80'],
            'categories.*.imageData' => ['nullable', 'string'],
            'categories.*.imageName' => ['nullable', 'string', 'max:180'],
        ]);

        $logoUrl = $data['logo_url'] ?? $seller->logo_url;
        if (!empty($data['logoImageData'])) {
            $logoUrl = $cloudflare->uploadDataUrl($data['logoImageData'], $data['logoImageName'] ?? 'store-logo.png')['url'];
        }

        $bannerUrl = $data['banner_url'] ?? $seller->banner_url;
        if (!empty($data['bannerImageData'])) {
            $bannerUrl = $cloudflare->uploadDataUrl($data['bannerImageData'], $data['bannerImageName'] ?? 'store-banner.png')['url'];
        }

        $categories = collect($data['categories'] ?? [])->map(function (array $category) use ($cloudflare) {
            $assetType = $category['asset_type'] ?? 'image';
            $imageUrl = $category['image_url'] ?? null;

            if ($assetType === 'image' && !empty($category['imageData'])) {
                $imageUrl = $cloudflare->uploadDataUrl($category['imageData'], $category['imageName'] ?? 'category.png')['url'];
            }

            return [
                'name' => $category['name'],
                'slug' => $category['slug'] ?? str($category['name'])->slug()->toString(),
                'asset_type' => $assetType,
                'image_url' => $assetType === 'image' ? $imageUrl : null,
                'icon' => $assetType === 'icon' ? ($category['icon'] ?? 'bi-tags') : null,
            ];
        })->values()->all();

        $seller->update([
            'domain' => $context->normalizeDomain($data['domain']),
            'template' => $data['template'],
            'store_name' => $data['store_name'] ?? null,
            'store_description' => $data['store_description'] ?? null,
            'logo_url' => $logoUrl,
            'banner_url' => $bannerUrl,
            'categories' => $categories,
        ]);

        return response()->json($seller->fresh());
    }

    public function contentSettings(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json($seller->store_settings ?: []);
    }

    public function updateContentSettings(Request $request, SellerContextService $context, CloudflareImagesService $cloudflare): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $data = $request->validate([
            'settings' => ['required', 'array'],
        ]);

        $settings = $data['settings'];
        $settings['sliders'] = collect($settings['sliders'] ?? [])->map(function (array $slide) use ($cloudflare) {
            $imageUrl = $slide['image_url'] ?? null;

            if (!empty($slide['imageData'])) {
                $imageUrl = $cloudflare->uploadDataUrl($slide['imageData'], $slide['imageName'] ?? 'slider.png')['url'];
            }

            return [
                'kicker' => $slide['kicker'] ?? '',
                'headline' => $slide['headline'] ?? '',
                'description' => $slide['description'] ?? '',
                'button_text' => $slide['button_text'] ?? 'Shop now',
                'button_url' => $slide['button_url'] ?? 'shop.html',
                'image_url' => $imageUrl,
            ];
        })->values()->all();

        $settings['hero'] = [
            'kicker' => $settings['hero']['kicker'] ?? '',
            'headline' => $settings['hero']['headline'] ?? '',
            'description' => $settings['hero']['description'] ?? '',
            'button_text' => $settings['hero']['button_text'] ?? 'Shop now',
            'button_url' => $settings['hero']['button_url'] ?? 'shop.html',
        ];

        $seller->update(['store_settings' => $settings]);

        return response()->json($seller->store_settings ?: []);
    }

    public function products(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json($seller->products()
            ->when($request->query('active') !== null, fn ($query) => $query->where('active', filter_var($request->query('active'), FILTER_VALIDATE_BOOLEAN)))
            ->latest()
            ->get());
    }

    public function createProduct(Request $request, SellerContextService $context, CloudflareImagesService $cloudflare): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $limit = $context->productLimit($seller);

        if ($limit !== null && $seller->products()->count() >= $limit) {
            return response()->json(['message' => "Your current plan allows up to {$limit} products."], 422);
        }

        $data = $this->validateProduct($request, $seller->id, null, $cloudflare);
        $product = $seller->products()->create($data);

        return response()->json($product, 201);
    }

    public function updateProduct(Request $request, Product $product, SellerContextService $context, CloudflareImagesService $cloudflare): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($product->seller_id === $seller->id, 404);

        $product->update($this->validateProduct($request, $seller->id, $product->id, $cloudflare));

        return response()->json($product->fresh());
    }

    public function deleteProduct(Request $request, Product $product, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($product->seller_id === $seller->id, 404);

        $product->delete();

        return response()->json(['message' => 'Product deleted.']);
    }

    private function validateProduct(Request $request, int $sellerId, ?int $productId = null, ?CloudflareImagesService $cloudflare = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:180', 'alpha_dash', Rule::unique('products', 'slug')->where('seller_id', $sellerId)->ignore($productId)],
            'description' => ['nullable', 'string'],
            'category_slug' => ['nullable', 'string', 'max:100', 'alpha_dash'],
            'price' => ['required', 'numeric', 'min:0'],
            'compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'discount_type' => ['nullable', Rule::in(['none', 'percentage', 'amount'])],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'sku' => ['nullable', 'string', 'max:120'],
            'stock' => ['required', 'integer', 'min:0'],
            'image_url' => ['nullable', 'url', 'max:500'],
            'imageData' => ['nullable', 'string'],
            'imageName' => ['nullable', 'string', 'max:180'],
            'active' => ['boolean'],
        ]);

        if (!empty($data['imageData']) && $cloudflare) {
            $data['image_url'] = $cloudflare->uploadDataUrl($data['imageData'], $data['imageName'] ?? 'product.png')['url'];
        }

        unset($data['imageData'], $data['imageName']);
        $data['discount_type'] = $data['discount_type'] ?? 'none';
        $data['discount_value'] = $data['discount_type'] === 'percentage'
            ? min((float) ($data['discount_value'] ?? 0), 100)
            : (float) ($data['discount_value'] ?? 0);

        return $data;
    }
}
