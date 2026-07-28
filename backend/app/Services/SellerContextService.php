<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Http\Request;
class SellerContextService
{
    public function sellerFromRequest(Request $request): User
    {
        $seller = User::query()
            ->where('email', $request->attributes->get('auth_email'))
            ->where('role', 'seller')
            ->first();

        if (!$seller) {
            abort(404, 'Seller account not found.');
        }

        return $seller;
    }

    public function sellerByDomain(string $domain): User
    {
        $seller = User::query()
            ->where('domain', $this->normalizeDomain($domain))
            ->where('role', 'seller')
            ->first();

        if (!$seller) {
            abort(404, 'Storefront not found.');
        }

        return $seller;
    }

    public function activePlan(User $seller): ?Plan
    {
        $payment = Payment::query()
            ->where('email', $seller->email)
            ->where('status', 'approved')
            ->latest()
            ->first();

        return $payment ? Plan::query()->where('slug', $payment->plan_id)->first() : null;
    }

    public function productLimit(User $seller): ?int
    {
        return $this->activePlan($seller)?->product_limit;
    }

    public function normalizeDomain(string $domain): string
    {
        return strtolower(trim($domain));
    }
}
