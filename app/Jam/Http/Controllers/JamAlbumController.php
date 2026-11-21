<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Jam\Http\Resources\JamAlbumResource;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamQueueInspector;
use App\Models\Album;
use App\Repositories\AlbumRepository;
use App\Services\Integrations\EncyclopediaService;

/**
 * The albums of the songs in a Jam's queue, for the guests' side sheet.
 */
class JamAlbumController extends Controller
{
    public function show(JamSession $session, Album $album, AlbumRepository $repository)
    {
        $this->authorize('viewAlbum', [$session, $album]);

        return JamAlbumResource::make($repository->getOne($album->id, $session->host));
    }

    /**
     * Only the album's songs that the Jam queued, so the album's track list doesn't open up the library.
     */
    public function songs(JamSession $session, Album $album, JamQueueInspector $queueInspector)
    {
        $this->authorize('viewAlbum', [$session, $album]);

        return SongResource::collection($queueInspector->getQueuedSongsOfAlbum($session, $album))->for($session->host);
    }

    public function information(JamSession $session, Album $album, EncyclopediaService $encyclopediaService)
    {
        $this->authorize('viewAlbum', [$session, $album]);

        return response()->json($encyclopediaService->getAlbumInformation($album));
    }
}
