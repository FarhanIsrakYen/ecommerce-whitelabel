<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class CloudflareImagesService
{
    public function uploadDataUrl(string $dataUrl, string $filename): array
    {
        $accountId = config('services.cloudflare_images.account_id');
        $apiToken = config('services.cloudflare_images.api_token');

        if (!$accountId || !$apiToken) {
            throw new RuntimeException('Cloudflare Images is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_IMAGES_API_TOKEN.');
        }

        if (!preg_match('/^data:([^;]+);base64,(.+)$/', $dataUrl, $matches)) {
            throw new RuntimeException('Invalid image payload.');
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false) {
            throw new RuntimeException('Invalid image encoding.');
        }

        $response = Http::withToken($apiToken)
            ->attach('file', $binary, $filename ?: 'payment-'.Str::uuid().'.png')
            ->post("https://api.cloudflare.com/client/v4/accounts/{$accountId}/images/v1");

        if (!$response->ok() || !$response->json('success')) {
            throw new RuntimeException($response->json('errors.0.message') ?: 'Cloudflare upload failed.');
        }

        $id = $response->json('result.id');
        $variant = $response->json('result.variants.0');

        return [
            'id' => $id,
            'url' => $variant ?: rtrim((string) config('services.cloudflare_images.delivery_base'), '/')."/{$id}/public",
        ];
    }
}
