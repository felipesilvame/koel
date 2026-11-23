<?php

use App\Helpers\Uuid;
use App\Jam\Http\Controllers\ShowJamInviteController;
use App\Jam\Http\Controllers\ShowJamInviteImageController;
use App\Jam\Http\Controllers\StreamJamRadioController;
use App\Jam\Http\Controllers\StreamJamSongController;
use Illuminate\Support\Facades\Route;

// Audio for anonymous guests, through the signed URLs that `JamStreamUrlSigner` hands out.
Route::prefix('jam/stream/{session}')
    ->where(['session' => Uuid::REGEX])
    ->middleware('jam.stream')
    ->group(static function (): void {
        Route::get('songs/{song}', StreamJamSongController::class)->where(['song' => Uuid::REGEX])->name(
            'jam.stream.song',
        );

        Route::get('radio/{radioStation}', StreamJamRadioController::class)->middleware('radio.enabled')->name(
            'jam.stream.radio',
        );
    });

Route::get('jam/join/{code}', ShowJamInviteController::class)
    ->where(['code' => '[A-Za-z2-9]{6}'])
    ->middleware('throttle:60,1')
    ->name('jam.join');

Route::get('jam/join/{code}/preview.png', ShowJamInviteImageController::class)
    ->where(['code' => '[A-Za-z2-9]{6}'])
    ->middleware('throttle:60,1')
    ->name('jam.preview-image');

Route::prefix('jam/s/{code}')
    ->where(['code' => '[A-Za-z0-9-]{1,64}'])
    ->middleware('throttle:60,1')
    ->group(static function (): void {
        Route::get('/', ShowJamInviteController::class)->defaults('isStatic', true)->name('jam.static');

        Route::get('preview.png', ShowJamInviteImageController::class)->defaults('isStatic', true)->name(
            'jam.static-preview-image',
        );
    });
