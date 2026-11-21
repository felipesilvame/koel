<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\JamSession;
use App\Models\Album;
use App\Models\Artist;
use App\Models\Song;
use App\Repositories\SongRepository;
use Illuminate\Support\Collection;

/**
 * What a Jam's queue holds. Anonymous guests can reach a song, artist or album only through it, so they
 * can't browse the rest of the library.
 */
class JamQueueInspector
{
    public function __construct(
        private readonly JamStateStore $stateStore,
        private readonly SongRepository $songRepository,
    ) {}

    public function hasSong(JamSession $session, Song $song): bool
    {
        return $this->stateStore->getState($session)->queue->contains($song->id);
    }

    public function hasSongsOfArtist(JamSession $session, Artist $artist): bool
    {
        return $this->getQueuedSongsOfArtist($session, $artist)->isNotEmpty();
    }

    /** @return Collection<array-key, Song> */
    public function getQueuedSongsOfArtist(JamSession $session, Artist $artist): Collection
    {
        return $this
            ->queuedSongs($session)
            ->filter(
                static fn (Song $song): bool => (
                    $song->artist_id === $artist->id
                    || $song->album_artist?->id === $artist->id
                ),
            )
            ->values();
    }

    public function hasSongsOfAlbum(JamSession $session, Album $album): bool
    {
        return $this->getQueuedSongsOfAlbum($session, $album)->isNotEmpty();
    }

    /** @return Collection<array-key, Song> */
    public function getQueuedSongsOfAlbum(JamSession $session, Album $album): Collection
    {
        return $this
            ->queuedSongs($session)
            ->filter(static fn (Song $song): bool => $song->album_id === $album->id)
            ->values();
    }

    /** @return Collection<array-key, Song> */
    private function queuedSongs(JamSession $session): Collection
    {
        $songIds = $this->stateStore->getState($session)->queue->songIds;

        return $this->songRepository->getMany($songIds, scopedUser: $session->host);
    }
}
