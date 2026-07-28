<?php

namespace App\Http\Controllers;

use App\Models\SupportMessage;
use Illuminate\Http\Request;

class SupportMessageController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'paymentId' => ['nullable'],
            'message' => ['required', 'string', 'max:2000'],
        ]);

        $message = SupportMessage::query()->create([
            'email' => $data['email'],
            'payment_id' => $data['paymentId'] ?? null,
            'message' => $data['message'],
        ]);

        return response()->json($message, 201);
    }
}
