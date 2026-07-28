<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->index();
            $table->string('plan_id');
            $table->string('method');
            $table->string('transaction_id')->nullable();
            $table->string('proof_cloudflare_id')->nullable();
            $table->text('proof_url')->nullable();
            $table->string('status')->default('pending')->index();
            $table->text('admin_message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
