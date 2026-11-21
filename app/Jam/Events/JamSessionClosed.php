<?php

declare(strict_types=1);

namespace App\Jam\Events;

class JamSessionClosed extends JamEvent
{
    public function broadcastAs(): string
    {
        return 'jam.closed';
    }

    /** @return array{id: string} */
    public function broadcastWith(): array
    {
        return ['id' => $this->session->uuid];
    }
}
