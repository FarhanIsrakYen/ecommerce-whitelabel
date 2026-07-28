<?php

namespace App\Http\Controllers;

use App\Models\ApiToken;
use App\Models\Payment;
use App\Models\SupportMessage;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function settings(SettingsService $settings)
    {
        return response()->json($settings->adminConfig());
    }

    public function updateSettings(Request $request, SettingsService $settings)
    {
        $data = $request->validate([
            'plans' => ['required', 'array', 'min:1'],
            'plans.*.id' => ['required', 'string', 'max:80'],
            'plans.*.name' => ['required', 'string', 'max:120'],
            'plans.*.bdt' => ['required', 'numeric', 'min:0'],
            'plans.*.usd' => ['required', 'numeric', 'min:0'],
            'plans.*.description' => ['nullable', 'string'],
            'plans.*.features' => ['nullable', 'array'],
            'plans.*.featured' => ['boolean'],
            'plans.*.productLimit' => ['nullable', 'integer', 'min:0'],
            'bankDetails' => ['required', 'array'],
            'mfsAccounts' => ['required', 'array'],
            'supportMessage' => ['required', 'string'],
        ]);

        return response()->json($settings->save($data));
    }

    public function payments()
    {
        return response()->json(Payment::query()->latest()->get());
    }

    public function supportMessages()
    {
        return response()->json(SupportMessage::query()->latest()->get());
    }

    public function resolveSupportMessage(SupportMessage $supportMessage): JsonResponse
    {
        $supportMessage->delete();

        return response()->json(['message' => 'Support message resolved.']);
    }

    public function users()
    {
        return response()->json(User::query()
            ->select(['id', 'name', 'email', 'role', 'domain', 'template', 'created_at', 'updated_at'])
            ->withCount(['payments', 'supportMessages'])
            ->orderByDesc('id')
            ->get());
    }

    public function user(User $user)
    {
        return response()->json([
            'user' => $user,
            'payments' => Payment::query()->where('email', $user->email)->latest()->get(),
            'supportMessages' => SupportMessage::query()->where('email', $user->email)->latest()->get(),
        ]);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(['admin', 'seller'])],
            'domain' => ['nullable', 'string', 'max:80', 'alpha_dash', Rule::unique('users', 'domain')->ignore($user->id)],
            'template' => ['nullable', Rule::in(['classic', 'modern'])],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        if ($user->email === $request->attributes->get('auth_email') && $user->role === 'admin' && $data['role'] !== 'admin') {
            return response()->json(['message' => 'You cannot remove your own admin role.'], 422);
        }

        $originalEmail = $user->email;

        DB::transaction(function () use ($user, $data, $originalEmail) {
            $updates = [
                'name' => $data['name'],
                'email' => $data['email'],
                'role' => $data['role'],
            ];

            if (array_key_exists('domain', $data)) {
                $updates['domain'] = $data['domain'] ? strtolower($data['domain']) : null;
            }

            if (array_key_exists('template', $data)) {
                $updates['template'] = $data['template'] ?? 'classic';
            }

            $user->fill($updates);

            if (!empty($data['password'])) {
                $user->password = Hash::make($data['password']);
            }

            $user->save();

            if ($originalEmail !== $user->email) {
                Payment::query()->where('email', $originalEmail)->update(['email' => $user->email]);
                SupportMessage::query()->where('email', $originalEmail)->update(['email' => $user->email]);
                ApiToken::query()->where('email', $originalEmail)->update(['email' => $user->email, 'role' => $user->role]);
            } else {
                ApiToken::query()->where('email', $user->email)->update(['role' => $user->role]);
            }
        });

        return response()->json($user->fresh());
    }

    public function deleteUser(Request $request, User $user): JsonResponse
    {
        if ($user->email === $request->attributes->get('auth_email')) {
            return response()->json(['message' => 'You cannot delete your own admin account.'], 422);
        }

        if ($user->role === 'admin' && User::query()->where('role', 'admin')->count() <= 1) {
            return response()->json(['message' => 'At least one admin account must remain.'], 422);
        }

        DB::transaction(function () use ($user) {
            ApiToken::query()->where('email', $user->email)->delete();
            SupportMessage::query()->where('email', $user->email)->delete();
            Payment::query()->where('email', $user->email)->delete();
            $user->delete();
        });

        return response()->json(['message' => 'User deleted.']);
    }
}
