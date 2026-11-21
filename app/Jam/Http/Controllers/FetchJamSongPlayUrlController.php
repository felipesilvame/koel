<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Enums\NativelyPlayableLosslessFormat;
use App\Http\Controllers\Controller;
use App\Http\Requests\API\FetchSongPlayUrlRequest;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStreamUrlSigner;
use App\Models\Song;
use Illuminate\Contracts\Auth\Authenticatable;

class FetchJamSongPlayUrlController extends Controller
{
    /** @param AnonymousGuest $guest */
    public function __construct(
        private readonly JamStreamUrlSigner $signer,
        private readonly Authenticatable $guest,
    ) {}

    public function __invoke(JamSession $session, Song $song, FetchSongPlayUrlRequest $request)
    {
        $this->authorize('listenToSong', [$session, $song]);

        return response()->json([
            'url' => $this->signer->signSongStreamUrl(
                $session,
                $song,
                $this->guest,
                $request->boolean('transcode'),
                $request->enums('lossless', NativelyPlayableLosslessFormat::class),
            ),
        ]);
    }
}
