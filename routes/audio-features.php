<?php

use App\AudioFeatures\Http\Controllers\AnalyzeSongAudioFeaturesController;
use App\AudioFeatures\Http\Controllers\FetchSongAudioFeaturesController;
use App\Helpers\Uuid;
use Illuminate\Support\Facades\Route;

Route::middleware(['audio-features.enabled', 'auth'])->where(['song' => Uuid::REGEX])->group(static function (): void {
    Route::get('songs/{song}/audio-features', FetchSongAudioFeaturesController::class);
    Route::post('songs/{song}/analyze-features', AnalyzeSongAudioFeaturesController::class);
});
