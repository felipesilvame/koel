<?php

declare(strict_types=1);

namespace App\Jam\Events;

use App\Jam\Models\JamSession;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

/**
 * Jam events skip the queue: participants must see a change within half a second, and a busy worker
 * (a library scan, say) would hold them back.
 */
abstract class JamEvent implements ShouldBroadcastNow
{
    public function __construct(
        public readonly JamSession $session,
    ) {}

    public function broadcastOn(): PresenceChannel
    {
        return new PresenceChannel("jam.{$this->session->uuid}");
    }

    abstract public function broadcastAs(): string;
}
