<?php

use App\Http\Controllers\Api\MilitaryIntegrationApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('services', [MilitaryIntegrationApiController::class, 'services']);
    Route::post('services/{code}/status', [MilitaryIntegrationApiController::class, 'updateStatus']);
});
