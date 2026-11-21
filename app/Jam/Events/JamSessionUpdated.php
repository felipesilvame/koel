<?php

declare(strict_types=1);

namespace App\Jam\Events;

use App\Jam\Http\Resources\JamSessionResource;

class JamSessionUpdated extends JamEvent
{
    public function broadcastAs(): string
    {
        return 'jam.session';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return JamSessionResource::make($this->session)->resolve();
    }
}
