<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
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
                'pendingOrders' => $seller->orders()->where('status', 'pending')->count(),
                'customers' => $seller->customers()->count(),
                'unreadNotifications' => $seller->notifications()->whereNull('read_at')->count(),
            ],
            'recentOrders' => $seller->orders()->with(['customer', 'items'])->latest()->limit(10)->get(),
            'payments' => Payment::query()->where('email', $seller->email)->latest()->get(),
        ]);
    }

    public function updateSettings(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $data = $request->validate([
            'domain' => ['required', 'string', 'max:80', 'alpha_dash', Rule::unique('users', 'domain')->ignore($seller->id)],
            'template' => ['required', Rule::in(['classic', 'modern'])],
        ]);

        $seller->update([
            'domain' => $context->normalizeDomain($data['domain']),
            'template' => $data['template'],
        ]);

        return response()->json($seller->fresh());
    }

    public function products(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json($seller->products()
            ->when($request->query('active') !== null, fn ($query) => $query->where('active', filter_var($request->query('active'), FILTER_VALIDATE_BOOLEAN)))
            ->latest()
            ->get());
    }

    public function createProduct(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $limit = $context->productLimit($seller);

        if ($limit !== null && $seller->products()->count() >= $limit) {
            return response()->json(['message' => "Your current plan allows up to {$limit} products."], 422);
        }

        $data = $this->validateProduct($request, $seller->id);
        $product = $seller->products()->create($data);

        return response()->json($product, 201);
    }

    public function updateProduct(Request $request, Product $product, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($product->seller_id === $seller->id, 404);

        $product->update($this->validateProduct($request, $seller->id, $product->id));

        return response()->json($product->fresh());
    }

    public function deleteProduct(Request $request, Product $product, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($product->seller_id === $seller->id, 404);

        $product->delete();

        return response()->json(['message' => 'Product deleted.']);
    }

    private function validateProduct(Request $request, int $sellerId, ?int $productId = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:180', 'alpha_dash', Rule::unique('products', 'slug')->where('seller_id', $sellerId)->ignore($productId)],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'sku' => ['nullable', 'string', 'max:120'],
            'stock' => ['required', 'integer', 'min:0'],
            'image_url' => ['nullable', 'url', 'max:500'],
            'active' => ['boolean'],
        ]);
    }
}
