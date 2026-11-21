<?php

declare(strict_types=1);

namespace App\Jam\Values;

use App\Jam\Models\JamSession;
use App\Models\Song;
use App\Models\User;
use Illuminate\Support\Collection;

final readonly class JamSnapshot
{
    /**
     * @param Collection<array-key, Song> $songs The queued songs, in queue order
     * @param User $songViewer Whose favorites and play counts the songs carry
     */
    private function __construct(
        public JamSession $session,
        public JamPlaybackState $playbackState,
        public JamQueue $queue,
        public Collection $songs,
        public User $songViewer,
    ) {}

    /** @param Collection<array-key, Song> $songs */
    public static function make(
        JamSession $session,
        JamPlaybackState $playbackState,
        JamQueue $queue,
        Collection $songs,
        User $songViewer,
    ): self {
        return new self(
            session: $session,
            playbackState: $playbackState,
            queue: $queue,
            songs: $songs,
            songViewer: $songViewer,
        );
    }
}
