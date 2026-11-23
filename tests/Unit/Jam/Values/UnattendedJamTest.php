<?php

namespace Tests\Unit\Jam\Values;

use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Jam\Values\UnattendedJam;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class UnattendedJamTest extends TestCase
{
    #[Test]
    public function standingByWhenNothingPlaysChangesNothing(): void
    {
        $state = JamState::make(playback: JamPlaybackState::make(currentSongId: 'a', version: 3));
        $playback = UnattendedJam::make($state)->standBy(1_000)->playback;

        self::assertSame(3, $playback->version);
        self::assertFalse($playback->isOnStandby);
    }

    #[Test]
    public function standbySurvivesBeingStored(): void
    {
        $playback = UnattendedJam::make(self::playing('a', ['a']))->standBy(1_000)->playback;

        self::assertTrue(JamPlaybackState::fromArray($playback->toArray())->isOnStandby);
    }

    #[Test]
    public function pickingUpStaysOnTheSongThatIsStillPlaying(): void
    {
        $state = self::playing('a', ['a', 'b']);

        self::assertSame($state, UnattendedJam::make($state)->pickUp(['a' => 60_000, 'b' => 60_000], 59_999));
    }

    #[Test]
    public function pickingUpSkipsSongsThatAreGone(): void
    {
        $state = self::playing('a', ['a', 'b', 'c']);
        $playback = UnattendedJam::make($state)->pickUp(['a' => 60_000, 'c' => 60_000], 70_000)->playback;

        self::assertSame('c', $playback->currentSongId);
        self::assertSame(10_000, $playback->positionAt(70_000));
    }

    #[Test]
    public function pickingUpAfterTheQueueRanOutFindsNothingPlaying(): void
    {
        $state = self::playing('a', ['a', 'b']);
        $playback = UnattendedJam::make($state)->pickUp(['a' => 60_000, 'b' => 60_000], 120_000)->playback;

        self::assertNull($playback->currentSongId);
        self::assertFalse($playback->isPlaying);
    }

    /** @param array<string> $songIds */
    private static function playing(string $songId, array $songIds): JamState
    {
        return JamState::make(
            playback: JamPlaybackState::make(currentSongId: $songId, isPlaying: true),
            queue: JamQueue::make($songIds),
        );
    }
}
