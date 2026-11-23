<?php

use App\Helpers\Uuid;
use App\Jam\Http\Controllers\AuthorizeJamChannelController;
use App\Jam\Http\Controllers\ControlJamPlaybackController;
use App\Jam\Http\Controllers\FetchAllStaticJamsController;
use App\Jam\Http\Controllers\FetchAnonymousGuestProfileController;
use App\Jam\Http\Controllers\FetchCurrentJamSessionController;
use App\Jam\Http\Controllers\FetchJamServerTimeController;
use App\Jam\Http\Controllers\FetchJamSongPlayUrlController;
use App\Jam\Http\Controllers\FetchJamSyncController;
use App\Jam\Http\Controllers\FetchStaticJamPreviewController;
use App\Jam\Http\Controllers\JamAlbumController;
use App\Jam\Http\Controllers\JamArtistController;
use App\Jam\Http\Controllers\JamQueueController;
use App\Jam\Http\Controllers\JamRadioStationController;
use App\Jam\Http\Controllers\JamSessionController;
use App\Jam\Http\Controllers\JoinJamAsAnonymousGuestController;
use App\Jam\Http\Controllers\JoinJamSessionController;
use App\Jam\Http\Controllers\LeaveJamSessionController;
use App\Jam\Http\Controllers\RemoveJamAnonymousGuestController;
use App\Jam\Http\Controllers\RemoveJamParticipantController;
use App\Jam\Http\Controllers\StaticJamController;
use App\Jam\Http\Controllers\StaticJamQuotaController;
use App\Jam\Models\AnonymousGuest;
use Illuminate\Support\Facades\Route;

Route::prefix('jam')->group(static function (): void {
    Route::post('guests', JoinJamAsAnonymousGuestController::class)->middleware('throttle:10,1');
    Route::get('static/{staticJam}/preview', FetchStaticJamPreviewController::class)->middleware('throttle:60,1');

    Route::middleware('auth')->group(static function (): void {
        Route::post('join', JoinJamSessionController::class);
        Route::post('/', [JamSessionController::class, 'store']);

        Route::apiResource('static', StaticJamController::class)
            ->parameter('static', 'staticJam')
            ->names('jam.static-jams');

        Route::prefix('admin')->group(static function (): void {
            Route::get('static', FetchAllStaticJamsController::class);
            Route::get('users/{user}/static-quota', [StaticJamQuotaController::class, 'show']);
            Route::patch('users/{user}/static-quota', [StaticJamQuotaController::class, 'update']);
        });

        Route::prefix('{session}')
            ->where(['session' => Uuid::REGEX])
            ->group(static function (): void {
                Route::patch('/', [JamSessionController::class, 'update']);
                Route::delete('/', [JamSessionController::class, 'destroy']);
                Route::post('playback', ControlJamPlaybackController::class);
                Route::put('queue', [JamQueueController::class, 'update']);
                Route::delete('participants/{participant:public_id}', RemoveJamParticipantController::class);
                Route::delete(
                    'anonymous-guests/{anonymousGuest:public_id}',
                    RemoveJamAnonymousGuestController::class,
                )->scopeBindings();
            });
    });

    Route::middleware('jam.listener')->group(static function (): void {
        Route::get('current', FetchCurrentJamSessionController::class);
        Route::get('clock', FetchJamServerTimeController::class);
        Route::post('broadcasting/auth', AuthorizeJamChannelController::class);

        Route::prefix('{session}')
            ->where(['session' => Uuid::REGEX])
            ->group(static function (): void {
                Route::get('sync', FetchJamSyncController::class);
                Route::post('leave', LeaveJamSessionController::class);
                Route::get('queue', [JamQueueController::class, 'show']);
            });
    });

    // These mirror Koel's own endpoints, scoped to what the Jam plays, for the guest frontend to swap in.
    Route::middleware('jam.listener:' . AnonymousGuest::GUARD)->group(static function (): void {
        Route::get('guests/me', FetchAnonymousGuestProfileController::class);

        Route::prefix('{session}')
            ->where(['session' => Uuid::REGEX])
            ->group(static function (): void {
                Route::get('songs/{song}/play-url', FetchJamSongPlayUrlController::class)->where([
                    'song' => Uuid::REGEX,
                ]);

                Route::get('artists/{artist}', [JamArtistController::class, 'show']);
                Route::get('artists/{artist}/information', [JamArtistController::class, 'information']);
                Route::get('artists/{artist}/songs', [JamArtistController::class, 'songs']);
                Route::get('albums/{album}', [JamAlbumController::class, 'show']);
                Route::get('albums/{album}/information', [JamAlbumController::class, 'information']);
                Route::get('albums/{album}/songs', [JamAlbumController::class, 'songs']);

                Route::prefix('radio/stations')
                    ->middleware('radio.enabled')
                    ->group(static function (): void {
                        Route::get('/', [JamRadioStationController::class, 'index']);
                        Route::get('{radioStation}/stream-url', [JamRadioStationController::class, 'streamUrl']);
                        Route::get('{radioStation}/now-playing', [JamRadioStationController::class, 'nowPlaying']);
                    });
            });
    });
});
