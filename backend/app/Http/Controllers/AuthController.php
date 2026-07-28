<?php

namespace App\Http\Controllers;

use App\Models\ApiToken;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid login credentials.'], 401);
        }

        $subscription = null;
        if ($user->role === 'seller') {
            $subscription = Payment::query()
                ->where('email', $user->email)
                ->where('status', 'approved')
                ->latest()
                ->first();

            if (!$subscription) {
                return response()->json(['message' => 'Your subscription is not active yet.'], 403);
            }
        }

        return response()->json([
            'token' => $this->issueToken($user->email, $user->role),
            'role' => $user->role,
            'redirectTo' => $user->role === 'admin' ? '/admin/dashboard' : 'seller-dashboard',
            'user' => $user,
            'subscription' => $subscription,
        ]);
    }

    public function adminLogin(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->where('role', 'admin')->first();
        $isEnvAdmin = $data['email'] === env('ADMIN_EMAIL', 'admin@powerhouse.local') && $data['password'] === env('ADMIN_PASSWORD', 'admin12345');

        if ((!$user || !Hash::check($data['password'], $user->password)) && !$isEnvAdmin) {
            return response()->json(['message' => 'Invalid admin credentials.'], 401);
        }

        return response()->json([
            'token' => $this->issueToken($data['email'], 'admin'),
            'role' => 'admin',
            'redirectTo' => '/admin/dashboard',
        ]);
    }

    private function issueToken(string $email, string $role): string
    {
        $plainToken = Str::random(64);
        ApiToken::query()->create([
            'email' => $email,
            'role' => $role,
            'token_hash' => hash('sha256', $plainToken),
        ]);

        return $plainToken;
    }
}
