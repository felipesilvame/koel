<?php

declare(strict_types=1);

namespace App\Jam\Events;

use App\Jam\Http\Resources\JamPlaybackStateResource;
use App\Jam\Models\JamSession;
use App\Jam\Values\JamPlaybackState;

class JamPlaybackSynced extends JamEvent
{
    public function __construct(
        JamSession $session,
        public readonly JamPlaybackState $state,
    ) {
        parent::__construct($session);
    }

    public function broadcastAs(): string
    {
        return 'jam.playback';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return JamPlaybackStateResource::make($this->state)->resolve();
    }
}
