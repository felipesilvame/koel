<?php

use App\Helpers\Uuid;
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
