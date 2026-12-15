<?php

use App\Http\Controllers\Settings\IntegrationController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\Settings\UserManagementController;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
});

Route::middleware(['auth'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/security', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::inertia('settings/appearance', 'settings/appearance')->name('appearance.edit');

    Route::middleware(['admin'])->group(function () {
        Route::get('settings/users', [UserManagementController::class, 'index'])->name('users.index');
        Route::post('settings/users', [UserManagementController::class, 'store'])->name('users.store');
        Route::patch('settings/users/{user}', [UserManagementController::class, 'update'])->name('users.update');
        Route::delete('settings/users/{user}', [UserManagementController::class, 'destroy'])->name('users.destroy');

        Route::get('settings/integrations', [IntegrationController::class, 'index'])->name('integrations.index');
        Route::post('settings/integrations', [IntegrationController::class, 'store'])->name('integrations.store');
        Route::patch('settings/integrations/{integration}/toggle', [IntegrationController::class, 'toggle'])->name('integrations.toggle');
        Route::post('settings/integrations/{integration}/sync', [IntegrationController::class, 'sync'])->name('integrations.sync');
        Route::delete('settings/integrations/{integration}', [IntegrationController::class, 'destroy'])->name('integrations.destroy');
    });
});

