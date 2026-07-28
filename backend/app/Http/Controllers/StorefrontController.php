<?php

namespace App\Http\Controllers;

use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StorefrontController extends Controller
{
    public function show(string $domain, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerByDomain($domain);

        return response()->json([
            'store' => [
                'name' => $seller->name,
                'domain' => $seller->domain,
                'template' => $seller->template,
            ],
            'products' => $seller->products()->where('active', true)->latest()->get(),
        ]);
    }
}
