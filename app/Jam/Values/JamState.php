<?php

declare(strict_types=1);

namespace App\Jam\Values;

/**
 * A Jam's playback and queue together. Each transition takes the server time in ms and returns the new
 * state, or the same instance when nothing changes, so no version moves and nothing is broadcast.
 */
final readonly class JamState
{
    /** Like Koel's own player, "previous" restarts the current song once it has played this long. */
    private const int RESTART_INSTEAD_OF_PREVIOUS_AFTER_MS = 5_000;

    private function __construct(
        public JamPlaybackState $playback,
        public JamQueue $queue,
    ) {}

    public static function make(?JamPlaybackState $playback = null, ?JamQueue $queue = null): self
    {
        return new self(playback: $playback ?? JamPlaybackState::make(), queue: $queue ?? JamQueue::make());
    }

    public function withPlayback(JamPlaybackState $playback): self
    {
        return self::make(playback: $playback, queue: $this->queue);
    }

    public function withQueue(JamQueue $queue): self
    {
        return self::make(playback: $this->playback, queue: $queue);
    }

    public function play(string $songId, int $positionMs, int $now): self
    {
        $queue = $this->queue->contains($songId)
            ? $this->queue
            : $this->queue->insertAfter($this->playback->currentSongId, $songId);

        return self::make($this->playback->moveTo($songId, true, $positionMs, $now), $queue);
    }

    public function pause(?int $positionMs, int $now): self
    {
        return $this->withPlayback($this->playback->pause($positionMs, $now));
    }

    public function resume(?int $positionMs, int $now): self
    {
        if ($this->playback->currentSongId) {
            return $this->withPlayback($this->playback->resume($positionMs, $now));
        }

        $firstSongId = $this->queue->first();

        return $firstSongId ? $this->withPlayback($this->playback->moveTo($firstSongId, true, 0, $now)) : $this;
    }

    public function seek(int $positionMs, int $now): self
    {
        return $this->withPlayback($this->playback->seek($positionMs, $now));
    }

    public function next(int $now): self
    {
        $nextSongId = $this->queue->songAfter($this->playback->currentSongId);

        if ($nextSongId) {
            return $this->withPlayback($this->playback->moveTo($nextSongId, true, 0, $now));
        }

        return $this->playback->currentSongId ? $this->withPlayback($this->playback->stop($now)) : $this;
    }

    public function previous(int $now): self
    {
        $currentSongId = $this->playback->currentSongId;
        $restartsCurrentSong = $this->playback->positionAt($now) > self::RESTART_INSTEAD_OF_PREVIOUS_AFTER_MS;
        $previousSongId = $currentSongId && !$restartsCurrentSong ? $this->queue->songBefore($currentSongId) : null;

        if ($previousSongId) {
            return $this->withPlayback($this->playback->moveTo($previousSongId, true, 0, $now));
        }

        return $this->seek(0, $now);
    }

    /**
     * Every player reports the end of a song, so only the first report for the playing song moves on.
     */
    public function end(string $songId, int $now): self
    {
        $endsThePlayingSong = $this->playback->isPlaying && $this->playback->currentSongId === $songId;

        return $endsThePlayingSong ? $this->next($now) : $this;
    }

    /**
     * When the current song is taken out of the queue, move on to the song that followed it.
     */
    public function replaceQueue(JamQueue $newQueue, int $now): self
    {
        $currentSongId = $this->playback->currentSongId;

        if (!$currentSongId || $newQueue->contains($currentSongId)) {
            return $this->withQueue($newQueue);
        }

        $nextSongId = $this->queue->firstRemainingAfter($currentSongId, $newQueue);

        $playback = $nextSongId ? $this->playback->moveTo($nextSongId, true, 0, $now) : $this->playback->stop($now);

        return self::make($playback, $newQueue);
    }
}
