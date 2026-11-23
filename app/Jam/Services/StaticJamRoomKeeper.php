<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Models\Song;
use App\Models\User;
use App\Repositories\SongRepository;
use Carbon\CarbonInterface;

/**
 * Keeps a static Jam's room in order as listeners come and go. Rooms of ordinary Jams need none of this: they
 * close when their host leaves.
 */
class StaticJamRoomKeeper
{
    public function __construct(
        private readonly JamPlaybackService $playbackService,
        private readonly JamStateStore $stateStore,
        private readonly SongRepository $songRepository,
    ) {}

    /**
     * The owner takes hosting back on arrival, and whoever comes into an empty room gets playback going again.
     */
    public function welcome(JamSession $session, User|AnonymousGuest $listener): void
    {
        if (!$session->isStatic()) {
            return;
        }

        if ($listener instanceof User && $session->isOwnedBy($listener)) {
            $session->update(['host_id' => $listener->id]);
        }

        if ($session->countListeners() === 1) {
            $this->playbackService->pickUp($session, $this->getQueuedSongDurations($session));
        }
    }

    public function standByIfEmpty(JamSession $session): void
    {
        if ($session->isStatic() && $session->countListeners() === 0) {
            $this->standBy($session, now());
        }
    }

    /**
     * @param CarbonInterface $since When the last listener left, which is where playback is held
     */
    public function standBy(JamSession $session, CarbonInterface $since): void
    {
        if ($session->staticJam?->settings->autoPauseWhenEmpty) {
            $this->playbackService->standBy($session, $since);
        }
    }

    /** @return array<string, int> Milliseconds by song id */
    private function getQueuedSongDurations(JamSession $session): array
    {
        $state = $this->stateStore->getState($session);

        if (!$state->playback->isPlaying) {
            return [];
        }

        return $this->songRepository
            ->getMany($state->queue->songIds, scopedUser: $session->host)
            ->mapWithKeys(static fn (Song $song): array => [$song->id => (int) round($song->length * 1_000)])
            ->all();
    }
}
