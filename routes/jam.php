<?php

use App\Helpers\Uuid;
use App\Jam\Http\Controllers\ControlJamPlaybackController;
use App\Jam\Http\Controllers\FetchCurrentJamSessionController;
use App\Jam\Http\Controllers\FetchJamServerTimeController;
use App\Jam\Http\Controllers\FetchJamSyncController;
use App\Jam\Http\Controllers\JamQueueController;
use App\Jam\Http\Controllers\JamSessionController;
use App\Jam\Http\Controllers\JoinJamSessionController;
use App\Jam\Http\Controllers\LeaveJamSessionController;
use App\Jam\Http\Controllers\RemoveJamParticipantController;
use Illuminate\Support\Facades\Route;

Route::prefix('jam')->group(static function (): void {
    Route::get('current', FetchCurrentJamSessionController::class);
    Route::get('clock', FetchJamServerTimeController::class);
    Route::post('join', JoinJamSessionController::class);
    Route::post('/', [JamSessionController::class, 'store']);

    Route::prefix('{session}')
        ->where(['session' => Uuid::REGEX])
        ->group(static function (): void {
            Route::patch('/', [JamSessionController::class, 'update']);
            Route::delete('/', [JamSessionController::class, 'destroy']);
            Route::get('sync', FetchJamSyncController::class);
            Route::post('leave', LeaveJamSessionController::class);
            Route::post('playback', ControlJamPlaybackController::class);
            Route::get('queue', [JamQueueController::class, 'show']);
            Route::put('queue', [JamQueueController::class, 'update']);
            Route::delete('participants/{participant:public_id}', RemoveJamParticipantController::class);
        });
});
