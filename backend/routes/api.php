<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ConfigController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\SellerCustomerController;
use App\Http\Controllers\SellerDeviceTokenController;
use App\Http\Controllers\SellerNotificationController;
use App\Http\Controllers\SellerOrderController;
use App\Http\Controllers\SellerStoreController;
use App\Http\Controllers\StorefrontController;
use App\Http\Controllers\SupportMessageController;
use App\Http\Controllers\UserDashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/config', [ConfigController::class, 'show']);
Route::post('/payments', [PaymentController::class, 'store']);
Route::get('/payment-status', [PaymentController::class, 'status']);
Route::post('/support-messages', [SupportMessageController::class, 'store']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/admin/login', [AuthController::class, 'adminLogin']);
Route::get('/storefront/{domain}', [StorefrontController::class, 'show']);
Route::post('/storefront/{domain}/orders', [SellerOrderController::class, 'createStorefrontOrder']);
Route::get('/storefront/{domain}/orders/{orderNumber}', [SellerOrderController::class, 'showStorefrontOrder']);

Route::get('/admin/payments/{payment}/approve', [PaymentController::class, 'approveFromTelegram']);
Route::get('/admin/payments/{payment}/reject', [PaymentController::class, 'rejectFromTelegram']);

Route::middleware('api.token:seller')->group(function () {
    Route::get('/seller/dashboard', [SellerStoreController::class, 'dashboard']);
    Route::get('/user/dashboard', [SellerStoreController::class, 'dashboard']);
    Route::put('/seller/store', [SellerStoreController::class, 'updateSettings']);
    Route::get('/seller/store/content-settings', [SellerStoreController::class, 'contentSettings']);
    Route::put('/seller/store/content-settings', [SellerStoreController::class, 'updateContentSettings']);
    Route::get('/seller/products', [SellerStoreController::class, 'products']);
    Route::post('/seller/products', [SellerStoreController::class, 'createProduct']);
    Route::put('/seller/products/{product}', [SellerStoreController::class, 'updateProduct']);
    Route::delete('/seller/products/{product}', [SellerStoreController::class, 'deleteProduct']);
    Route::get('/seller/customers', [SellerCustomerController::class, 'index']);
    Route::post('/seller/customers', [SellerCustomerController::class, 'store']);
    Route::get('/seller/customers/{customer}', [SellerCustomerController::class, 'show']);
    Route::put('/seller/customers/{customer}', [SellerCustomerController::class, 'update']);
    Route::delete('/seller/customers/{customer}', [SellerCustomerController::class, 'delete']);
    Route::get('/seller/orders', [SellerOrderController::class, 'index']);
    Route::get('/seller/orders/{order}', [SellerOrderController::class, 'show']);
    Route::put('/seller/orders/{order}', [SellerOrderController::class, 'update']);
    Route::post('/seller/pos/orders', [SellerOrderController::class, 'createPosOrder']);
    Route::post('/seller/device-tokens', [SellerDeviceTokenController::class, 'store']);
    Route::delete('/seller/device-tokens', [SellerDeviceTokenController::class, 'destroy']);
    Route::get('/seller/notifications', [SellerNotificationController::class, 'index']);
    Route::patch('/seller/notifications/read-all', [SellerNotificationController::class, 'markAllRead']);
    Route::patch('/seller/notifications/{notification}/read', [SellerNotificationController::class, 'markRead']);
});

Route::middleware('api.token:admin')->group(function () {
    Route::get('/admin/settings', [AdminController::class, 'settings']);
    Route::put('/admin/settings', [AdminController::class, 'updateSettings']);
    Route::get('/admin/users', [AdminController::class, 'users']);
    Route::get('/admin/users/{user}', [AdminController::class, 'user']);
    Route::put('/admin/users/{user}', [AdminController::class, 'updateUser']);
    Route::delete('/admin/users/{user}', [AdminController::class, 'deleteUser']);
    Route::get('/admin/payments', [AdminController::class, 'payments']);
    Route::post('/admin/payments/{payment}/approve', [PaymentController::class, 'approve']);
    Route::post('/admin/payments/{payment}/reject', [PaymentController::class, 'reject']);
    Route::get('/admin/support-messages', [AdminController::class, 'supportMessages']);
    Route::delete('/admin/support-messages/{supportMessage}', [AdminController::class, 'resolveSupportMessage']);
});
