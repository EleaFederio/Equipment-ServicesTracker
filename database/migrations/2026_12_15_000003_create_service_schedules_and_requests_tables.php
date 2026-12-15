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
        Schema::create('service_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_to_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('assigned_to_name')->nullable();
            $table->string('schedule_type')->index(); // dispatch, maintenance
            $table->string('title');
            $table->string('status')->default('scheduled')->index(); // scheduled, in_progress, completed, cancelled
            $table->dateTime('start_at')->index();
            $table->dateTime('end_at')->index();
            $table->dateTime('returned_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('service_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_number')->unique();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('purpose');
            $table->string('priority')->default('normal')->index(); // low, normal, high, urgent
            $table->string('status')->default('pending')->index(); // pending, approved, dispatched, in_use, returned, completed, rejected, cancelled
            $table->dateTime('requested_start_at');
            $table->dateTime('requested_end_at');
            $table->dateTime('dispatched_at')->nullable();
            $table->dateTime('returned_at')->nullable();
            $table->string('return_condition')->nullable();
            $table->text('documentation_notes')->nullable();
            $table->string('attachment_path')->nullable();
            $table->text('admin_notes')->nullable();
            $table->timestamps();
        });

        Schema::create('service_feedbacks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_request_id')->nullable()->constrained('service_requests')->nullOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind')->default('feedback')->index(); // feedback, issue
            $table->string('severity')->default('low'); // low, medium, high, critical
            $table->unsignedTinyInteger('rating')->nullable();
            $table->string('subject');
            $table->text('message');
            $table->string('status')->default('open')->index(); // open, in_review, resolved
            $table->text('resolution_notes')->nullable();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('resolved_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_feedbacks');
        Schema::dropIfExists('service_requests');
        Schema::dropIfExists('service_schedules');
    }
};
