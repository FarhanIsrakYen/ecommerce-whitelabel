<?php

namespace App\Services;

use App\Models\Payment;
use Illuminate\Support\Facades\Http;

class TelegramService
{
    public function sendPaymentNotification(Payment $payment, array $plan): void
    {
        $botToken = config('services.telegram.bot_token');
        $chatId = config('services.telegram.admin_chat_id');

        if (!$botToken || !$chatId) {
            return;
        }

        $baseUrl = rtrim(config('app.url'), '/');
        $token = config('services.admin_action_token');
        $text = implode("\n", array_filter([
            'New payment confirmation',
            "Name: {$payment->name}",
            "Email: {$payment->email}",
            'Plan: '.($plan['name'] ?? $payment->plan_id),
            "Method: {$payment->method}",
            $payment->transaction_id ? "Transaction ID: {$payment->transaction_id}" : null,
            $payment->proof_url ? "Proof: {$payment->proof_url}" : null,
        ]));

        Http::post("https://api.telegram.org/bot{$botToken}/sendMessage", [
            'chat_id' => $chatId,
            'text' => $text,
            'reply_markup' => [
                'inline_keyboard' => [[
                    ['text' => 'Approve', 'url' => "{$baseUrl}/api/admin/payments/{$payment->id}/approve?token={$token}"],
                    ['text' => 'Reject', 'url' => "{$baseUrl}/api/admin/payments/{$payment->id}/reject?token={$token}"],
                ]],
            ],
        ]);
    }
}
