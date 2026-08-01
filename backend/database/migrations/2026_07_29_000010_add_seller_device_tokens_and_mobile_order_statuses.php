<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seller_device_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seller_id')->constrained('users')->cascadeOnDelete();
            $table->string('token')->unique();
            $table->string('platform')->nullable();
            $table->string('device_name')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('disabled_at')->nullable();
            $table->timestamps();
            $table->index(['seller_id', 'disabled_at']);
        });

        DB::table('orders')->where('status', 'pending')->update(['status' => 'pending_confirmation']);
        DB::table('orders')->whereIn('status', ['confirmed', 'processing'])->update(['status' => 'confirmed_in_progress']);
        DB::table('orders')->where('status', 'completed')->update(['status' => 'delivered']);
    }

    public function down(): void
    {
        DB::table('orders')->where('status', 'pending_confirmation')->update(['status' => 'pending']);
        DB::table('orders')->where('status', 'confirmed_in_progress')->update(['status' => 'processing']);
        DB::table('orders')->where('status', 'ready_for_delivery')->update(['status' => 'completed']);
        DB::table('orders')->where('status', 'delivered')->update(['status' => 'completed']);

        Schema::dropIfExists('seller_device_tokens');
    }
};
