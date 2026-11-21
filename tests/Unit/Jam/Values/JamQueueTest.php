<?php

namespace Tests\Unit\Jam\Values;

use App\Jam\Values\JamQueue;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class JamQueueTest extends TestCase
{
    #[Test]
    public function insertAfterPutsTheSongRightAfterTheAnchor(): void
    {
        $queue = JamQueue::make(['a', 'b', 'c'])->insertAfter('a', 'c');

        self::assertSame(['a', 'c', 'b'], $queue->songIds);
        self::assertSame(1, $queue->version);
    }

    #[Test]
    public function insertAfterAppendsWhenThereIsNoAnchor(): void
    {
        self::assertSame(['a', 'b', 'x'], JamQueue::make(['a', 'b'])->insertAfter(null, 'x')->songIds);
        self::assertSame(['a', 'b', 'x'], JamQueue::make(['a', 'b'])->insertAfter('missing', 'x')->songIds);
    }

    #[Test]
    public function replacingWithTheSameSongsKeepsTheVersion(): void
    {
        $queue = JamQueue::make(['a', 'b'], version: 4);

        self::assertSame($queue, $queue->replaceWith(['a', 'b', 'a']));
        self::assertSame(5, $queue->replaceWith(['b', 'a'])->version);
    }

    #[Test]
    public function navigatesAroundASong(): void
    {
        $queue = JamQueue::make(['a', 'b', 'c']);

        self::assertSame('a', $queue->songAfter(null));
        self::assertSame('c', $queue->songAfter('b'));
        self::assertNull($queue->songAfter('c'));
        self::assertSame('a', $queue->songBefore('b'));
        self::assertNull($queue->songBefore('a'));
    }

    #[Test]
    public function findsTheFirstRemainingSongAfterARemovedOne(): void
    {
        $queue = JamQueue::make(['a', 'b', 'c', 'd']);

        self::assertSame('d', $queue->firstRemainingAfter('b', JamQueue::make(['a', 'd'])));
        self::assertNull($queue->firstRemainingAfter('b', JamQueue::make(['a'])));
    }

    #[Test]
    public function tellsWhetherAChangeOnlyAddsSongs(): void
    {
        $queue = JamQueue::make(['a', 'b']);

        self::assertTrue($queue->isOnlyExtendedBy(JamQueue::make(['a', 'x', 'b', 'y'])));
        self::assertFalse($queue->isOnlyExtendedBy(JamQueue::make(['a'])));
        self::assertFalse($queue->isOnlyExtendedBy(JamQueue::make(['b', 'a'])));
    }
}
