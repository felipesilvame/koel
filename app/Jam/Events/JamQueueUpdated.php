<?php

declare(strict_types=1);

namespace App\Jam\Events;

use App\Jam\Models\JamSession;
use App\Jam\Values\JamQueue;

/**
 * Carries only the queue's version: a long queue would not fit in a broadcast, so players fetch it.
 */
class JamQueueUpdated extends JamEvent
{
    public function __construct(
        JamSession $session,
        public readonly JamQueue $queue,
    ) {
        parent::__construct($session);
    }

    public function broadcastAs(): string
    {
        return 'jam.queue';
    }

    /** @return array{version: int} */
    public function broadcastWith(): array
    {
        return ['version' => $this->queue->version];
    }
}
