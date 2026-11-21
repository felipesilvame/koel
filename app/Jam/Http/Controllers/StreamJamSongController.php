<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Enums\NativelyPlayableLosslessFormat;
use App\Http\Controllers\Controller;
use App\Http\Requests\SongPlayRequest;
use App\Jam\Models\JamSession;
use App\Repositories\SongRepository;
use App\Services\Streamer\Streamer;
use App\Values\RequestedStreamingConfig;

/**
 * Guests have no transcoding preference of their own, so a transcoded stream uses the install's bit rate.
 */
class StreamJamSongController extends Controller
{
    public function __construct(
        private readonly SongRepository $songRepository,
    ) {}

    public function __invoke(JamSession $session, string $song, SongPlayRequest $request)
    {
        $playable = $this->songRepository->getOneWithoutRelations($song);

        if ($playable->isEpisode()) {
            $playable->load('podcast');
        }

        $this->authorize('listenToSong', [$session, $playable]);

        return (new Streamer(song: $playable, config: RequestedStreamingConfig::make(
            transcode: $request->boolean('transcode'),
            bitRate: null,
            startTime: (float) $request->time,
            clientLosslessFormats: $request->enums('lossless', NativelyPlayableLosslessFormat::class),
        )))->stream();
    }
}
