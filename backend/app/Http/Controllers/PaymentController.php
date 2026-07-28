<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\User;
use App\Services\CloudflareImagesService;
use App\Services\SettingsService;
use App\Services\TelegramService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PaymentController extends Controller
{
    public function store(Request $request, CloudflareImagesService $cloudflare, TelegramService $telegram, SettingsService $settings)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190'],
            'password' => ['required', 'string', 'min:8'],
            'planId' => ['required', 'string'],
            'method' => ['required', 'in:bank,bkash,nagad'],
            'transactionId' => ['nullable', 'string', 'max:190'],
            'proofImageData' => ['nullable', 'string'],
            'proofImageName' => ['nullable', 'string', 'max:190'],
            'domain' => ['nullable', 'string', 'max:80', 'alpha_dash', 'unique:users,domain'],
            'template' => ['nullable', 'string', 'in:classic,modern'],
        ]);

        $plan = collect($settings->publicConfig()['plans'])->firstWhere('id', $data['planId']);
        if (!$plan) {
            return response()->json(['message' => 'Plan not found.'], 404);
        }

        if ($data['method'] === 'bank' && empty($data['proofImageData'])) {
            return response()->json(['message' => 'Bank transfer requires a payment screenshot.'], 422);
        }

        if (in_array($data['method'], ['bkash', 'nagad'], true) && empty($data['transactionId']) && empty($data['proofImageData'])) {
            return response()->json(['message' => 'Transaction ID or screenshot is required.'], 422);
        }

        $proof = null;
        if (!empty($data['proofImageData'])) {
            $proof = $cloudflare->uploadDataUrl($data['proofImageData'], $data['proofImageName'] ?: 'payment-proof.png');
        }

        User::query()->firstOrCreate(
            ['email' => $data['email']],
            [
                'name' => $data['name'],
                'password' => Hash::make($data['password']),
                'role' => 'seller',
                'domain' => isset($data['domain']) ? strtolower($data['domain']) : null,
                'template' => $data['template'] ?? 'classic',
            ]
        );

        $payment = Payment::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'plan_id' => $data['planId'],
            'method' => $data['method'],
            'transaction_id' => $data['transactionId'] ?? null,
            'proof_cloudflare_id' => $proof['id'] ?? null,
            'proof_url' => $proof['url'] ?? null,
            'status' => 'pending',
        ]);

        $telegram->sendPaymentNotification($payment, $plan);

        return response()->json(['paymentId' => $payment->id, 'status' => $payment->status], 201);
    }

    public function status(Request $request, SettingsService $settings)
    {
        $payment = Payment::query()
            ->when($request->query('paymentId'), fn ($query, $id) => $query->where('id', $id))
            ->when($request->query('email'), fn ($query, $email) => $query->orWhere('email', $email))
            ->latest()
            ->first();

        if (!$payment) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }

        return response()->json([
            'status' => $payment->status,
            'adminMessage' => $payment->admin_message,
            'supportMessage' => $settings->publicConfig()['supportMessage'],
            'payment' => $payment,
        ]);
    }

    public function approve(Payment $payment)
    {
        return $this->mark($payment, 'approved', 'Payment approved. Your subscription is active.');
    }

    public function reject(Request $request, Payment $payment, SettingsService $settings)
    {
        return $this->mark($payment, 'rejected', $request->input('message') ?: $settings->publicConfig()['supportMessage']);
    }

    public function approveFromTelegram(Request $request, Payment $payment)
    {
        abort_unless(hash_equals(config('services.admin_action_token'), (string) $request->query('token')), 403);
        $this->mark($payment, 'approved', 'Payment approved. Your subscription is active.');
        return response('Payment approved. You can close this tab.');
    }

    public function rejectFromTelegram(Request $request, Payment $payment, SettingsService $settings)
    {
        abort_unless(hash_equals(config('services.admin_action_token'), (string) $request->query('token')), 403);
        $this->mark($payment, 'rejected', $settings->publicConfig()['supportMessage']);
        return response('Payment rejected. You can close this tab.');
    }

    private function mark(Payment $payment, string $status, string $message)
    {
        $payment->update(['status' => $status, 'admin_message' => $message]);

        return response()->json($payment->fresh());
    }
}
