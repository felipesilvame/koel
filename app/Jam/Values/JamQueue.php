<?php

declare(strict_types=1);

namespace App\Jam\Values;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Support\Arr;

/**
 * The shared queue: song ids in play order, the current song among them.
 *
 * @implements Arrayable<string, mixed>
 */
final readonly class JamQueue implements Arrayable
{
    /** @param list<string> $songIds */
    private function __construct(
        public array $songIds,
        public int $version,
    ) {}

    /** @param array<string> $songIds */
    public static function make(array $songIds = [], int $version = 0): self
    {
        return new self(songIds: array_values(array_unique($songIds)), version: $version);
    }

    /** @param array<string, mixed> $attributes */
    public static function fromArray(array $attributes): self
    {
        return self::make(
            songIds: Arr::get($attributes, 'song_ids', []),
            version: (int) Arr::get($attributes, 'version', 0),
        );
    }

    public function contains(string $songId): bool
    {
        return in_array($songId, $this->songIds, true);
    }

    public function first(): ?string
    {
        return Arr::first($this->songIds);
    }

    public function songAfter(?string $songId): ?string
    {
        if ($songId === null) {
            return $this->first();
        }

        return $this->songAtOffsetFrom($songId, 1);
    }

    public function songBefore(string $songId): ?string
    {
        return $this->songAtOffsetFrom($songId, -1);
    }

    public function insertAfter(?string $anchorSongId, string $songId): self
    {
        $remaining = array_values(array_diff($this->songIds, [$songId]));
        $anchorIndex = $anchorSongId === null ? false : array_search($anchorSongId, $remaining, true);

        if ($anchorIndex === false) {
            return $this->replaceWith([...$remaining, $songId]);
        }

        array_splice($remaining, $anchorIndex + 1, 0, [$songId]);

        return $this->replaceWith($remaining);
    }

    /** @param array<string> $songIds */
    public function replaceWith(array $songIds): self
    {
        $replacement = self::make(songIds: $songIds, version: $this->version + 1);

        return $replacement->songIds === $this->songIds ? $this : $replacement;
    }

    /**
     * The first song that followed `$songId` in this queue and is still in `$newQueue`, for when the current
     * song is taken out of the queue and playback moves on.
     */
    public function firstRemainingAfter(string $songId, self $newQueue): ?string
    {
        $index = array_search($songId, $this->songIds, true);

        if ($index === false) {
            return null;
        }

        return Arr::first(array_slice($this->songIds, $index + 1), $newQueue->contains(...));
    }

    public function firstSongNotIn(self $otherQueue): ?string
    {
        return Arr::first($this->songIds, static fn (string $songId): bool => !$otherQueue->contains($songId));
    }

    /**
     * Whether `$newQueue` only adds songs: every song already queued is kept, in the same order.
     */
    public function isOnlyExtendedBy(self $newQueue): bool
    {
        $keptSongIds = array_values(array_intersect($newQueue->songIds, $this->songIds));

        return $keptSongIds === $this->songIds;
    }

    private function songAtOffsetFrom(string $songId, int $offset): ?string
    {
        $index = array_search($songId, $this->songIds, true);

        if ($index === false) {
            return null;
        }

        return $this->songIds[$index + $offset] ?? null;
    }

    /** @inheritdoc */
    public function toArray(): array
    {
        return [
            'song_ids' => $this->songIds,
            'version' => $this->version,
        ];
    }
}
