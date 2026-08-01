<?php

namespace App\Http\Controllers;

use App\Models\SellerDeviceToken;
use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SellerDeviceTokenController extends Controller
{
    public function store(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $data = $request->validate([
            'token' => ['required', 'string', 'max:500'],
            'platform' => ['nullable', Rule::in(['ios', 'android', 'web'])],
            'device_name' => ['nullable', 'string', 'max:160'],
        ]);

        $deviceToken = SellerDeviceToken::query()->updateOrCreate(
            ['token' => $data['token']],
            [
                'seller_id' => $seller->id,
                'platform' => $data['platform'] ?? null,
                'device_name' => $data['device_name'] ?? null,
                'last_used_at' => now(),
                'disabled_at' => null,
            ]
        );

        return response()->json($deviceToken, 201);
    }

    public function destroy(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $data = $request->validate([
            'token' => ['required', 'string', 'max:500'],
        ]);

        $seller->deviceTokens()->where('token', $data['token'])->delete();

        return response()->json(['message' => 'Device token removed.']);
    }
}
