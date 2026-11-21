<?php

namespace Tests\Unit\Jam\Values;

use App\Jam\Values\JamPlaybackState;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class JamPlaybackStateTest extends TestCase
{
    #[Test]
    public function aPlayingSongMovesOnWithTheServerClock(): void
    {
        $state = JamPlaybackState::make('song', isPlaying: true, positionMs: 1_000, updatedAtServerMs: 10_000);

        self::assertSame(3_500, $state->positionAt(12_500));
    }

    #[Test]
    public function aPausedSongStaysPut(): void
    {
        $state = JamPlaybackState::make('song', isPlaying: false, positionMs: 1_000, updatedAtServerMs: 10_000);

        self::assertSame(1_000, $state->positionAt(12_500));
    }

    #[Test]
    public function nothingPlaysWithoutASong(): void
    {
        self::assertFalse(JamPlaybackState::make(null, isPlaying: true)->isPlaying);
    }

    #[Test]
    public function survivesARoundTripThroughTheCache(): void
    {
        $state = JamPlaybackState::make('song', true, 1_000, 10_000, version: 7);

        self::assertEquals($state, JamPlaybackState::fromArray($state->toArray()));
    }
}
