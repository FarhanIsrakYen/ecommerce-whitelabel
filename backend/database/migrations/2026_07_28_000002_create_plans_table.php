<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->decimal('bdt', 12, 2);
            $table->decimal('usd', 12, 2);
            $table->text('description')->nullable();
            $table->json('features');
            $table->boolean('featured')->default(false);
            $table->timestamps();
        });

        DB::table('plans')->insert([
            [
                'slug' => 'basic',
                'name' => 'Basic',
                'bdt' => 500,
                'usd' => 5,
                'description' => 'Essential tools for small shops and new creators.',
                'features' => json_encode(['Up to 100 products', 'Standard templates', 'Email support']),
                'featured' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'slug' => 'professional',
                'name' => 'Professional',
                'bdt' => 2000,
                'usd' => 20,
                'description' => 'Advanced features for growing businesses.',
                'features' => json_encode(['Unlimited products', 'Premium templates', 'Priority live chat', 'Custom domain connect']),
                'featured' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'slug' => 'enterprise',
                'name' => 'Enterprise',
                'bdt' => 10000,
                'usd' => 100,
                'description' => 'Maximum power for high-volume retailers.',
                'features' => json_encode(['Custom UI development', 'Dedicated account manager', '24/7 phone support', 'SLA guarantees']),
                'featured' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};
