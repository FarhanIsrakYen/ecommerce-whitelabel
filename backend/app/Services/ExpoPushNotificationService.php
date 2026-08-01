<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ExpoPushNotificationService
{
    public function sendOrderCreated(User $seller, Order $order): void
    {
        $this->send($seller, [
            'title' => 'New order received',
            'body' => "Order {$order->order_number} is waiting for confirmation.",
            'data' => [
                'type' => 'order.created',
                'orderId' => $order->id,
                'orderNumber' => $order->order_number,
            ],
        ]);
    }

    private function send(User $seller, array $message): void
    {
        $tokens = $seller->deviceTokens()
            ->whereNull('disabled_at')
            ->pluck('token')
            ->values();

        if ($tokens->isEmpty()) {
            return;
        }

        $payload = $tokens->map(fn (string $token) => [
            'to' => $token,
            'sound' => 'default',
            'priority' => 'high',
            'title' => $message['title'],
            'body' => $message['body'],
            'data' => $message['data'] ?? [],
        ])->all();

        try {
            $response = Http::timeout(5)
                ->acceptJson()
                ->post('https://exp.host/--/api/v2/push/send', $payload);

            if (!$response->successful()) {
                Log::warning('Expo push notification request failed.', [
                    'seller_id' => $seller->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
            }
        } catch (\Throwable $exception) {
            Log::warning('Expo push notification request threw an exception.', [
                'seller_id' => $seller->id,
                'message' => $exception->getMessage(),
            ]);
        }
    }
}
