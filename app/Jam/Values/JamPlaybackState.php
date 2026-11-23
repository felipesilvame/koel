<?php

declare(strict_types=1);

namespace App\Jam\Values;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Support\Arr;

/**
 * What a Jam is playing, anchored to the server clock: a player works out the live position from
 * `positionMs`, plus the time elapsed since `updatedAtServerMs` while `isPlaying`.
 *
 * @implements Arrayable<string, mixed>
 */
final readonly class JamPlaybackState implements Arrayable
{
    private function __construct(
        public ?string $currentSongId,
        public bool $isPlaying,
        public int $positionMs,
        public int $updatedAtServerMs,
        public int $version,
        public bool $isOnStandby,
    ) {}

    public static function make(
        ?string $currentSongId = null,
        bool $isPlaying = false,
        int $positionMs = 0,
        int $updatedAtServerMs = 0,
        int $version = 0,
        bool $isOnStandby = false,
    ): self {
        return new self(
            currentSongId: $currentSongId,
            isPlaying: $isPlaying && $currentSongId !== null,
            positionMs: max(0, $positionMs),
            updatedAtServerMs: $updatedAtServerMs,
            version: $version,
            isOnStandby: $isOnStandby,
        );
    }

    /** @param array<string, mixed> $attributes */
    public static function fromArray(array $attributes): self
    {
        return self::make(
            currentSongId: Arr::get($attributes, 'current_song_id'),
            isPlaying: (bool) Arr::get($attributes, 'is_playing', false),
            positionMs: (int) Arr::get($attributes, 'position_ms', 0),
            updatedAtServerMs: (int) Arr::get($attributes, 'updated_at_server_ms', 0),
            version: (int) Arr::get($attributes, 'version', 0),
            isOnStandby: (bool) Arr::get($attributes, 'is_on_standby', false),
        );
    }

    public function positionAt(int $serverTimeMs): int
    {
        if (!$this->isPlaying) {
            return $this->positionMs;
        }

        return $this->positionMs + max(0, $serverTimeMs - $this->updatedAtServerMs);
    }

    /**
     * When the playing song comes to its end, in server time.
     */
    public function endsAt(int $durationMs): int
    {
        return $this->updatedAtServerMs + $durationMs - $this->positionMs;
    }

    public function moveTo(?string $songId, bool $isPlaying, int $positionMs, int $serverTimeMs): self
    {
        return self::make(
            currentSongId: $songId,
            isPlaying: $isPlaying,
            positionMs: $positionMs,
            updatedAtServerMs: $serverTimeMs,
            version: $this->version + 1,
        );
    }

    public function stop(int $serverTimeMs): self
    {
        return $this->moveTo(songId: null, isPlaying: false, positionMs: 0, serverTimeMs: $serverTimeMs);
    }

    /**
     * @param ?int $positionMs Where the player that paused had got to, if it said
     */
    public function pause(?int $positionMs, int $serverTimeMs): self
    {
        return $this->updateCurrentSong(false, $positionMs ?? $this->positionAt($serverTimeMs), $serverTimeMs);
    }

    /**
     * Hold the playing song where it is until someone is there to listen. Unlike a pause, which someone asked
     * for, this one ends as soon as a listener arrives.
     */
    public function standBy(int $serverTimeMs): self
    {
        if (!$this->isPlaying) {
            return $this;
        }

        return self::make(
            currentSongId: $this->currentSongId,
            positionMs: $this->positionAt($serverTimeMs),
            updatedAtServerMs: $serverTimeMs,
            version: $this->version + 1,
            isOnStandby: true,
        );
    }

    public function resume(?int $positionMs, int $serverTimeMs): self
    {
        return $this->updateCurrentSong(true, $positionMs ?? $this->positionMs, $serverTimeMs);
    }

    public function seek(int $positionMs, int $serverTimeMs): self
    {
        return $this->updateCurrentSong($this->isPlaying, $positionMs, $serverTimeMs);
    }

    private function updateCurrentSong(bool $isPlaying, int $positionMs, int $serverTimeMs): self
    {
        if (!$this->currentSongId) {
            return $this;
        }

        return $this->moveTo($this->currentSongId, $isPlaying, $positionMs, $serverTimeMs);
    }

    /** @inheritdoc */
    public function toArray(): array
    {
        return [
            'current_song_id' => $this->currentSongId,
            'is_playing' => $this->isPlaying,
            'position_ms' => $this->positionMs,
            'updated_at_server_ms' => $this->updatedAtServerMs,
            'version' => $this->version,
            'is_on_standby' => $this->isOnStandby,
        ];
    }
}
