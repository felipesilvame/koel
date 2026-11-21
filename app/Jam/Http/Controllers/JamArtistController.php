<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Jam\Http\Resources\JamArtistResource;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamQueueInspector;
use App\Models\Artist;
use App\Repositories\ArtistRepository;
use App\Services\Integrations\EncyclopediaService;

/**
 * The artists of the songs in a Jam's queue, for the guests' side sheet.
 */
class JamArtistController extends Controller
{
    public function show(JamSession $session, Artist $artist, ArtistRepository $repository)
    {
        $this->authorize('viewArtist', [$session, $artist]);

        return JamArtistResource::make($repository->getOne($artist->id, $session->host));
    }

    /**
     * Only the artist's songs that the Jam queued, so playing the artist doesn't open up the library.
     */
    public function songs(JamSession $session, Artist $artist, JamQueueInspector $queueInspector)
    {
        $this->authorize('viewArtist', [$session, $artist]);

        return SongResource::collection($queueInspector->getQueuedSongsOfArtist(
            $session,
            $artist,
        ))->for($session->host);
    }

    public function information(JamSession $session, Artist $artist, EncyclopediaService $encyclopediaService)
    {
        $this->authorize('viewArtist', [$session, $artist]);

        return response()->json($encyclopediaService->getArtistInformation($artist));
    }
}
