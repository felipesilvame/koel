<?php

declare(strict_types=1);

namespace App\AudioFeatures\Events;

use App\AudioFeatures\Http\Resources\SongAudioFeaturesResource;
use App\Models\Song;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Queue\SerializesModels;

/**
 * The local worker is done with a song, whether it could analyze it or not.
 */
class SongAudioFeaturesAnalyzed implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use SerializesModels;

    public function __construct(
        public readonly Song $song,
    ) {}

    public function broadcastOn(): PrivateChannel
    {
        return new PrivateChannel('audio-features');
    }

    public function broadcastAs(): string
    {
        return 'song.audio-features-analyzed';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return SongAudioFeaturesResource::make($this->song)->resolve();
    }
}
