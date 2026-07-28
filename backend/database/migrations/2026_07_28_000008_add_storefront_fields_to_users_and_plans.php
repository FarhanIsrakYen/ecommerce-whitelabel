<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('domain')->nullable()->unique()->after('role');
            $table->string('template')->default('classic')->after('domain');
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->unsignedInteger('product_limit')->nullable()->after('featured');
        });

        DB::table('plans')->where('slug', 'basic')->update(['product_limit' => 100]);
        DB::table('plans')->where('slug', 'professional')->update(['product_limit' => null]);
        DB::table('plans')->where('slug', 'enterprise')->update(['product_limit' => null]);
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn('product_limit');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['domain']);
            $table->dropColumn(['domain', 'template']);
        });
    }
};
