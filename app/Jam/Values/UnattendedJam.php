<?php

declare(strict_types=1);

namespace App\Jam\Values;

/**
 * How a static Jam carries on with no host to run it, or with no one there at all. Like the transitions of
 * `JamState`, each one returns the same state when nothing changes.
 */
final readonly class UnattendedJam
{
    private function __construct(
        private JamState $state,
    ) {}

    public static function make(JamState $state): self
    {
        return new self($state);
    }

    public function standBy(int $now): JamState
    {
        return $this->state->withPlayback($this->state->playback->standBy($now));
    }

    /**
     * Get going again for whoever comes into an empty room: from where it stood by, or from where it would be
     * by now had someone been there to report the end of each song.
     *
     * @param array<string, int> $durationsMs By song id; a song that isn't there can't be played and is skipped
     */
    public function pickUp(array $durationsMs, int $now): JamState
    {
        return $this->state->playback->isOnStandby
            ? $this->state->resume(null, $now)
            : $this->playOnUntil($now, $durationsMs);
    }

    /**
     * With nothing playing and no host around to press play, the first song added starts by itself.
     */
    public function playFirstAdditionTo(JamQueue $previousQueue, int $now): JamState
    {
        $addedSongId = $this->state->queue->firstSongNotIn($previousQueue);

        return $addedSongId && !$this->state->playback->currentSongId
            ? $this->state->play($addedSongId, 0, $now)
            : $this->state;
    }

    /** @param array<string, int> $durationsMs */
    private function playOnUntil(int $now, array $durationsMs): JamState
    {
        $state = $this->state;

        while ($state->playback->isPlaying) {
            $endsAt = $state->playback->endsAt($durationsMs[$state->playback->currentSongId] ?? 0);

            if ($endsAt > $now) {
                break;
            }

            $state = $state->next($endsAt);
        }

        return $state;
    }
}
