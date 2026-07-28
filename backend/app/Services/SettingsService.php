<?php

namespace App\Services;

use App\Models\PaymentSetting;
use App\Models\Plan;
use Illuminate\Support\Facades\Cache;

class SettingsService
{
    private const CACHE_KEY = 'public_payment_config';

    public function publicConfig(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, fn () => $this->adminConfig());
    }

    public function adminConfig(): array
    {
        $bankDetails = PaymentSetting::query()->where('key', 'bank_details')->first()?->value ?? [];
        $mfsAccounts = PaymentSetting::query()->where('key', 'mfs_accounts')->first()?->value ?? [];
        $support = PaymentSetting::query()->where('key', 'support_message')->first()?->value ?? [];

        return [
            'plans' => Plan::query()->orderBy('id')->get()->map(fn (Plan $plan) => [
                'id' => $plan->slug,
                'name' => $plan->name,
                'bdt' => (float) $plan->bdt,
                'usd' => (float) $plan->usd,
                'description' => $plan->description,
                'features' => $plan->features ?? [],
                'featured' => (bool) $plan->featured,
                'productLimit' => $plan->product_limit,
            ])->values(),
            'bankDetails' => $bankDetails,
            'mfsAccounts' => $mfsAccounts,
            'supportMessage' => $support['message'] ?? 'Retry again or contact support.',
        ];
    }

    public function save(array $data): array
    {
        $incomingSlugs = collect($data['plans'])->pluck('id')->filter()->values();

        Plan::query()
            ->whereNotIn('slug', $incomingSlugs)
            ->delete();

        foreach ($data['plans'] as $plan) {
            $existingPlan = Plan::query()->where('slug', $plan['id'])->first();
            Plan::query()->updateOrCreate(
                ['slug' => $plan['id']],
                [
                    'name' => $plan['name'],
                    'bdt' => $plan['bdt'],
                    'usd' => $plan['usd'],
                    'description' => $plan['description'] ?? '',
                    'features' => $plan['features'] ?? [],
                    'featured' => (bool) ($plan['featured'] ?? false),
                    'product_limit' => $plan['productLimit'] ?? $existingPlan?->product_limit,
                ]
            );
        }

        PaymentSetting::query()->updateOrCreate(['key' => 'bank_details'], ['value' => $data['bankDetails']]);
        PaymentSetting::query()->updateOrCreate(['key' => 'mfs_accounts'], ['value' => $data['mfsAccounts']]);
        PaymentSetting::query()->updateOrCreate(['key' => 'support_message'], ['value' => ['message' => $data['supportMessage']]]);

        Cache::forget(self::CACHE_KEY);

        return $this->publicConfig();
    }
}
