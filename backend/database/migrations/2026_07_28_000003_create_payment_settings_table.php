<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->json('value');
            $table->timestamps();
        });

        DB::table('payment_settings')->insert([
            [
                'key' => 'bank_details',
                'value' => json_encode([
                    ['label' => 'Account Name', 'value' => 'Powerhouse E-commerce Ltd.'],
                    ['label' => 'Bank Name', 'value' => 'City Bank PLC'],
                    ['label' => 'Account Number', 'value' => '12098745632101'],
                    ['label' => 'Branch', 'value' => 'Gulshan-1'],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'mfs_accounts',
                'value' => json_encode([
                    'bkash' => ['label' => 'Bkash', 'number' => '+880 1700-000000'],
                    'nagad' => ['label' => 'Nagad', 'number' => '+880 1800-000000'],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'support_message',
                'value' => json_encode(['message' => 'Your payment was rejected. Retry with a valid transaction ID or contact support.']),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_settings');
    }
};
