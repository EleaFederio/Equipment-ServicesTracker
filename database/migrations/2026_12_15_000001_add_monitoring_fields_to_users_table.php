<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('client')->after('email')->index();
            $table->boolean('is_active')->default(true)->after('role')->index();
            $table->string('unit')->nullable()->after('is_active');
            $table->string('rank')->nullable()->after('unit');
            $table->string('phone')->nullable()->after('rank');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'is_active', 'unit', 'rank', 'phone']);
        });
    }
};
