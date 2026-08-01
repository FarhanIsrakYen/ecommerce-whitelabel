<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Model;

class User extends Model
{
    protected $fillable = ['name', 'email', 'password', 'role', 'domain', 'template', 'store_name', 'store_description', 'logo_url', 'banner_url', 'categories', 'store_settings'];
    protected $hidden = ['password'];
    protected $casts = [
        'categories' => 'array',
        'store_settings' => 'array',
    ];

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'email', 'email');
    }

    public function supportMessages(): HasMany
    {
        return $this->hasMany(SupportMessage::class, 'email', 'email');
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'seller_id');
    }

    public function customers(): HasMany
    {
        return $this->hasMany(Customer::class, 'seller_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'seller_id');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(SellerNotification::class, 'seller_id');
    }

    public function deviceTokens(): HasMany
    {
        return $this->hasMany(SellerDeviceToken::class, 'seller_id');
    }
}
