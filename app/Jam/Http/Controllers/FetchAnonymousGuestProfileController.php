<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\AnonymousGuestResource;
use App\Jam\Models\AnonymousGuest;
use App\Services\Integrations\LastfmService;
use App\Services\Integrations\MusicBrainzService;
use App\Services\Integrations\SpotifyService;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Who the guest is, and the few install-wide switches their limited interface depends on.
 */
class FetchAnonymousGuestProfileController extends Controller
{
    /** @param AnonymousGuest $guest */
    public function __construct(
        private readonly Authenticatable $guest,
    ) {}

    public function __invoke()
    {
        $ffmpegPath = config('koel.streaming.ffmpeg_path');

        return response()->json([
            'guest' => AnonymousGuestResource::make($this->guest),
            'uses_radio' => (bool) config('koel.radio.enabled'),
            'uses_musicbrainz' => MusicBrainzService::enabled(),
            'uses_last_fm' => LastfmService::used(),
            'uses_spotify' => SpotifyService::enabled(),
            'supports_transcoding' => $ffmpegPath && is_executable($ffmpegPath),
        ]);
    }
}
