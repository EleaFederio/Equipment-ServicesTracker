<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\ServiceFeedbackController;
use App\Http\Controllers\ServiceRequestController;
use App\Http\Controllers\ServiceScheduleController;
use App\Http\Middleware\EnsureAdminPortalLogin;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Http\Controllers\AuthenticatedSessionController;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/admin_login', [AuthenticatedSessionController::class, 'create'])
        ->name('admin.login');

    Route::post('/admin_login', [AuthenticatedSessionController::class, 'store'])
        ->middleware(['throttle:login', EnsureAdminPortalLogin::class])
        ->name('admin.login.store');
});

Route::get('/media/{path}', [MediaController::class, 'show'])
    ->where('path', '.*')
    ->name('media.show');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Notifications
    Route::post('notifications/{id}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');

    // Military Services & Equipment
    Route::get('services', [ServiceController::class, 'index'])->name('services.index');
    Route::post('services', [ServiceController::class, 'store'])->middleware('admin')->name('services.store');
    Route::get('services/{service}', [ServiceController::class, 'show'])->name('services.show');
    Route::patch('services/{service}', [ServiceController::class, 'update'])->middleware('admin')->name('services.update');
    Route::patch('services/{service}/status', [ServiceController::class, 'updateStatus'])->middleware('admin')->name('services.status');
    Route::delete('services/{service}', [ServiceController::class, 'destroy'])->middleware('admin')->name('services.destroy');

    // Service Requests & Borrow/Return Tracking
    Route::get('service-requests', [ServiceRequestController::class, 'index'])->name('requests.index');
    Route::post('service-requests', [ServiceRequestController::class, 'store'])->name('requests.store');
    Route::patch('service-requests/{serviceRequest}/status', [ServiceRequestController::class, 'updateStatus'])->middleware('admin')->name('requests.status');

    // Feedback & Issue Reports
    Route::get('feedback', [ServiceFeedbackController::class, 'index'])->middleware('admin')->name('feedback.index');
    Route::post('feedback', [ServiceFeedbackController::class, 'store'])->middleware('admin')->name('feedback.store');
    Route::patch('feedback/{feedback}/resolve', [ServiceFeedbackController::class, 'resolve'])->middleware('admin')->name('feedback.resolve');

    // Calendar & Dispatch/Maintenance Scheduling
    Route::get('calendar', [ServiceScheduleController::class, 'index'])->name('calendar.index');
    Route::post('schedules', [ServiceScheduleController::class, 'store'])->middleware('admin')->name('schedules.store');
    Route::patch('schedules/{schedule}', [ServiceScheduleController::class, 'update'])->middleware('admin')->name('schedules.update');
    Route::delete('schedules/{schedule}', [ServiceScheduleController::class, 'destroy'])->middleware('admin')->name('schedules.destroy');

    // Reports & CSV/PDF Exports
    Route::get('reports', [ReportController::class, 'index'])->middleware('admin')->name('reports.index');
    Route::get('reports/export/csv', [ReportController::class, 'exportCsv'])->middleware('admin')->name('reports.export.csv');
    Route::get('reports/export/pdf', [ReportController::class, 'exportPdf'])->middleware('admin')->name('reports.export.pdf');
});

require __DIR__.'/settings.php';
