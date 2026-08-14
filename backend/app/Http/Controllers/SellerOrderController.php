<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Services\ExpoPushNotificationService;
use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SellerOrderController extends Controller
{
    public function index(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $includeDelivered = filter_var($request->query('include_delivered', false), FILTER_VALIDATE_BOOLEAN);

        return response()->json($seller->orders()
            ->with(['customer', 'items'])
            ->when(!$includeDelivered, fn ($query) => $query->where('status', '!=', 'delivered'))
            ->when($request->query('source'), fn ($query, $source) => $query->where('source', $source))
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->get());
    }

    public function show(Request $request, Order $order, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($order->seller_id === $seller->id, 404);

        return response()->json($order->load(['customer', 'items']));
    }

    public function update(Request $request, Order $order, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($order->seller_id === $seller->id, 404);

        $data = $request->validate([
            'status' => ['required', Rule::in(['pending_confirmation', 'confirmed_in_progress', 'ready_for_delivery', 'delivered', 'cancelled'])],
            'payment_status' => ['required', Rule::in(['unpaid', 'paid', 'refunded'])],
            'notes' => ['nullable', 'string'],
        ]);

        $order->update($data);

        return response()->json($order->fresh(['customer', 'items']));
    }

    public function createPosOrder(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json($this->createOrderForSeller($request, $seller, 'pos'), 201);
    }

    public function createStorefrontOrder(Request $request, string $domain, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerByDomain($domain);

        return response()->json($this->createOrderForSeller($request, $seller, 'storefront'), 201);
    }

    public function showStorefrontOrder(string $domain, string $orderNumber, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerByDomain($domain);
        $order = $seller->orders()
            ->with(['customer', 'items'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        return response()->json($order);
    }

    private function createOrderForSeller(Request $request, $seller, string $source): Order
    {
        $data = $request->validate([
            'customer.name' => ['required', 'string', 'max:160'],
            'customer.email' => ['nullable', 'email', 'max:190'],
            'customer.phone' => ['nullable', 'string', 'max:80'],
            'customer.address' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0'],
            'payment_status' => ['nullable', Rule::in(['unpaid', 'paid'])],
            'notes' => ['nullable', 'string'],
            'shipping_address' => ['nullable', 'array'],
        ]);

        $order = DB::transaction(function () use ($seller, $source, $data) {
            $customerData = $data['customer'];
            $customer = $this->resolveCustomer($seller->id, $customerData);
            $subtotal = 0;
            $items = [];

            $storeSettings = $seller->store_settings ?: [];
            $globalDiscount = $storeSettings['product_discount'] ?? null;

            foreach ($data['items'] as $item) {
                $product = Product::query()
                    ->where('seller_id', $seller->id)
                    ->where('active', true)
                    ->lockForUpdate()
                    ->findOrFail($item['product_id']);

                if ($product->stock < $item['quantity']) {
                    abort(422, "{$product->name} does not have enough stock.");
                }

                $unitPrice = $product->effectivePrice($globalDiscount);
                $lineTotal = $unitPrice * $item['quantity'];
                $subtotal += $lineTotal;
                $product->decrement('stock', $item['quantity']);

                $items[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'quantity' => $item['quantity'],
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $discount = (float) ($data['discount'] ?? 0);
            $tax = (float) ($data['tax'] ?? 0);
            $order = Order::query()->create([
                'seller_id' => $seller->id,
                'customer_id' => $customer->id,
                'order_number' => 'ORD-'.now()->format('Ymd').'-'.Str::upper(Str::random(8)),
                'source' => $source,
                'status' => 'pending_confirmation',
                'payment_status' => $data['payment_status'] ?? 'unpaid',
                'subtotal' => $subtotal,
                'discount' => $discount,
                'tax' => $tax,
                'total' => max(0, $subtotal - $discount + $tax),
                'notes' => $data['notes'] ?? null,
                'shipping_address' => $data['shipping_address'] ?? null,
            ]);

            $order->items()->createMany($items);
            $order->notifications()->create([
                'seller_id' => $seller->id,
                'type' => 'order.created',
                'title' => 'New order received',
                'body' => "Order {$order->order_number} was placed from {$source}.",
                'data' => ['orderId' => $order->id, 'orderNumber' => $order->order_number, 'source' => $source],
            ]);

            return $order->load(['customer', 'items']);
        });

        app(ExpoPushNotificationService::class)->sendOrderCreated($seller, $order);

        return $order;
    }

    private function resolveCustomer(int $sellerId, array $data): Customer
    {
        if (!empty($data['email'])) {
            return Customer::query()->updateOrCreate(
                ['seller_id' => $sellerId, 'email' => $data['email']],
                [
                    'name' => $data['name'],
                    'phone' => $data['phone'] ?? null,
                    'address' => $data['address'] ?? null,
                ]
            );
        }

        return Customer::query()->create([
            'seller_id' => $sellerId,
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
        ]);
    }
}
