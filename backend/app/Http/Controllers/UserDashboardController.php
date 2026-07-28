<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Http\Request;

class UserDashboardController extends Controller
{
    public function show(Request $request, SettingsService $settings)
    {
        $email = $request->attributes->get('auth_email');

        return response()->json([
            'user' => User::query()->where('email', $email)->first(),
            'payments' => Payment::query()->where('email', $email)->latest()->get(),
            'plans' => $settings->publicConfig()['plans'],
        ]);
    }
}
