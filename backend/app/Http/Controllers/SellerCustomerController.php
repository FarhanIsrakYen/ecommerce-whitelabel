<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SellerCustomerController extends Controller
{
    public function index(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json($seller->customers()->withCount('orders')->latest()->get());
    }

    public function show(Request $request, Customer $customer, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($customer->seller_id === $seller->id, 404);

        return response()->json($customer->load('orders.items'));
    }

    public function store(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $customer = $seller->customers()->create($this->validateCustomer($request, $seller->id));

        return response()->json($customer, 201);
    }

    public function update(Request $request, Customer $customer, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($customer->seller_id === $seller->id, 404);

        $customer->update($this->validateCustomer($request, $seller->id, $customer->id));

        return response()->json($customer->fresh());
    }

    public function delete(Request $request, Customer $customer, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($customer->seller_id === $seller->id, 404);

        $customer->delete();

        return response()->json(['message' => 'Customer deleted.']);
    }

    private function validateCustomer(Request $request, int $sellerId, ?int $customerId = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:190', Rule::unique('customers', 'email')->where('seller_id', $sellerId)->ignore($customerId)],
            'phone' => ['nullable', 'string', 'max:80'],
            'address' => ['nullable', 'string'],
        ]);
    }
}
