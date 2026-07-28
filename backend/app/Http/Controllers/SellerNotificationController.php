<?php

namespace App\Http\Controllers;

use App\Models\SellerNotification;
use App\Services\SellerContextService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SellerNotificationController extends Controller
{
    public function index(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);

        return response()->json([
            'unreadCount' => $seller->notifications()->whereNull('read_at')->count(),
            'notifications' => $seller->notifications()
                ->with('order.items')
                ->when($request->query('unread') !== null, fn ($query) => $query->whereNull('read_at'))
                ->latest()
                ->limit((int) $request->query('limit', 50))
                ->get(),
        ]);
    }

    public function markRead(Request $request, SellerNotification $notification, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        abort_unless($notification->seller_id === $seller->id, 404);

        $notification->update(['read_at' => now()]);

        return response()->json($notification->fresh());
    }

    public function markAllRead(Request $request, SellerContextService $context): JsonResponse
    {
        $seller = $context->sellerFromRequest($request);
        $seller->notifications()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['message' => 'Notifications marked as read.']);
    }
}
