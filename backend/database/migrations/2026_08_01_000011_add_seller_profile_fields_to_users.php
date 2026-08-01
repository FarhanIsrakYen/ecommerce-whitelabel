<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('store_name')->nullable()->after('template');
            $table->text('store_description')->nullable()->after('store_name');
            $table->mediumText('logo_url')->nullable()->after('store_description');
            $table->mediumText('banner_url')->nullable()->after('logo_url');
            $table->json('categories')->nullable()->after('banner_url');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['store_name', 'store_description', 'logo_url', 'banner_url', 'categories']);
        });
    }
};
